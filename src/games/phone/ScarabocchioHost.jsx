import React, { useState, useEffect, useRef } from 'react';
import {
  PenTool,
  Play,
  CheckCircle2,
  SkipForward,
  Clock,
  ArrowRight,
  Zap,
  Bot,
  Trophy,
  AlertTriangle,
  EyeOff,
  RotateCw,
  FlaskConical,
} from 'lucide-react';
import scarabocchioData from '../../data/scarabocchio.json';
import { drawUnique } from '../../utils/deckManager';
import { setGameState, patchGameState, submitGameAction } from '../../firebase/roomService';
import { playUrgentTick, playBuzzer, playReveal, playSabotage } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';
import {
  TURN_SECONDS,
  SABOTAGE_COOLDOWN_BUFFER_MS,
  SABOTAGES,
  SABOTAGE_LIST,
  normalizeStrokes,
  renderStrokesToCanvas,
  buildDummyDoodleStrokes,
} from './scarabocchioShared';

const CANVAS_W = 880;
const CANVAS_H = 660;

export default function ScarabocchioHost({
  room,
  roomCode,
  teams = [],
  phase = 1,
  isSandbox = false,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const [roundsTotal, setRoundsTotal] = useState(2);
  const [stage, setStage] = useState('setup'); // 'setup' | 'ready_turn' | 'drawing' | 'turn_result' | 'review'
  const [roundNum, setRoundNum] = useState(1);
  const [teamIdx, setTeamIdx] = useState(0);

  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [playerCursor, setPlayerCursor] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const [turnId, setTurnId] = useState('');
  const [activeDrawer, setActiveDrawer] = useState({ id: null, nickname: '' });
  const [secretWord, setSecretWord] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(TURN_SECONDS);
  const [timerEndsAt, setTimerEndsAt] = useState(0);

  // Sabotaggi live
  const [activeSabotage, setActiveSabotage] = useState(null);
  const [sabotageCooldownUntil, setSabotageCooldownUntil] = useState(0);
  const [usedSabotageTeams, setUsedSabotageTeams] = useState([]);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Risultato turno
  const [lastTurnResult, setLastTurnResult] = useState(null);

  // Canvas & Refs
  const mainCanvasRef = useRef(null);
  const ghostCanvasRef = useRef(null);
  const resultCanvasRef = useRef(null);
  const frozenStrokesRef = useRef(null);
  const latestStrokesRef = useRef([]);
  const processedSabKeysRef = useRef(new Set());
  const turnFinishedRef = useRef(false);
  const dummyTimersRef = useRef([]);
  const lastUrgentSecRef = useRef(-1);

  const currentTeam = teams[teamIdx] || teams[0];
  const currentRealPlayers = (currentTeam?.players || []).filter((p) => !p.isDummy);
  const needsDummyControl = Boolean(currentTeam?.isDummy || currentRealPlayers.length === 0);

  // Strokes live da Firebase per questo turno
  const drawAction = turnId ? room?.gameActions?.[`draw_${turnId}`] : null;
  const liveStrokes = normalizeStrokes(drawAction?.strokes);

  useEffect(() => {
    latestStrokesRef.current = liveStrokes;
  }, [drawAction]);

  // Pulisce timer dummy al cambio stage o unmount
  useEffect(() => {
    return () => {
      dummyTimersRef.current.forEach((id) => clearTimeout(id));
      dummyTimersRef.current = [];
    };
  }, [turnId]);

  const buildScoreboard = (scoreMap = scores) =>
    teams
      .map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        points: scoreMap[t.id] || 0,
      }))
      .sort((a, b) => b.points - a.points);

  const pickDrawerForTeam = (team, cursorVal) => {
    const reals = (team?.players || []).filter((p) => !p.isDummy);
    const pool = reals.length > 0 ? reals : team?.players || [];
    if (pool.length === 0) {
      return { id: null, nickname: team?.name || 'Disegnatore' };
    }
    const chosen = pool[cursorVal % pool.length];
    return { id: chosen.id, nickname: chosen.nickname };
  };

  const drawSecretPrompt = () => {
    const phaseKey = `phase${Math.min(3, Math.max(1, Number(phase) || 1))}`;
    const pool = scarabocchioData[phaseKey] || scarabocchioData.phase1;
    return drawUnique(`scarabocchio_${phaseKey}`, pool) || 'Un boccale di birra gigante';
  };

  // Prepara un nuovo turno ('ready_turn')
  const prepareTurn = async ({
    rNum,
    tIdx,
    nextScores = scores,
    nextCursor = playerCursor,
  }) => {
    const team = teams[tIdx];
    const drawer = pickDrawerForTeam(team, nextCursor[team.id] || 0);
    const updatedCursor = {
      ...nextCursor,
      [team.id]: (nextCursor[team.id] || 0) + 1,
    };
    const word = drawSecretPrompt();
    const nextTurnId = `sc_${rNum}_${tIdx}_${Date.now().toString(36)}`;

    processedSabKeysRef.current = new Set();
    frozenStrokesRef.current = null;
    latestStrokesRef.current = [];
    turnFinishedRef.current = false;

    setRoundNum(rNum);
    setTeamIdx(tIdx);
    setPlayerCursor(updatedCursor);
    setActiveDrawer(drawer);
    setSecretWord(word);
    setTurnId(nextTurnId);
    setSecondsLeft(TURN_SECONDS);
    setTimerEndsAt(0);
    setActiveSabotage(null);
    setSabotageCooldownUntil(0);
    setUsedSabotageTeams([]);
    setLastTurnResult(null);
    setStage('ready_turn');

    await setGameState(roomCode, {
      gameId: 'scarabocchio-tovagliolo',
      stage: 'ready_turn',
      turnId: nextTurnId,
      roundNum: rNum,
      roundsTotal,
      activeTeamId: team.id,
      activeTeamName: team.name,
      activeTeamColor: team.color,
      activePlayerId: drawer.id,
      activePlayerName: drawer.nickname,
      secretWord: word,
      timerEndsAt: 0,
      activeSabotage: null,
      sabotageCooldownUntil: 0,
      usedSabotageTeams: [],
      scoreboard: buildScoreboard(nextScores),
      lastTurnResult: null,
    });
  };

  // Avvia i 60 secondi di disegno live
  const startDrawingPhase = async () => {
    if (stage !== 'ready_turn') return;
    const endsAt = Date.now() + TURN_SECONDS * 1000;
    turnFinishedRef.current = false;
    setTimerEndsAt(endsAt);
    setSecondsLeft(TURN_SECONDS);
    setStage('drawing');

    await patchGameState(roomCode, {
      stage: 'drawing',
      timerEndsAt: endsAt,
    });
  };

  // Conclude il turno (Indovinato / Salta / Tempo scaduto)
  const finishTurn = async (guessed) => {
    if (stage !== 'drawing' || turnFinishedRef.current) return;
    turnFinishedRef.current = true;

    dummyTimersRef.current.forEach((id) => clearTimeout(id));
    dummyTimersRef.current = [];

    const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
    const gained = guessed ? 100 + remaining : 0;

    const nextScores = {
      ...scores,
      [currentTeam.id]: (scores[currentTeam.id] || 0) + gained,
    };

    const resultObj = {
      guessed,
      gained,
      remainingSec: remaining,
      secretWord,
      teamId: currentTeam.id,
      teamName: currentTeam.name,
      teamColor: currentTeam.color,
      drawerName: activeDrawer.nickname,
    };

    setScores(nextScores);
    setActiveSabotage(null);
    frozenStrokesRef.current = null;
    setLastTurnResult(resultObj);
    setStage('turn_result');
    if (guessed) {
      playReveal();
    } else {
      playBuzzer();
    }

    await setGameState(roomCode, {
      gameId: 'scarabocchio-tovagliolo',
      stage: 'turn_result',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: activeDrawer.id,
      activePlayerName: activeDrawer.nickname,
      secretWord,
      timerEndsAt: 0,
      activeSabotage: null,
      sabotageCooldownUntil: 0,
      usedSabotageTeams,
      scoreboard: buildScoreboard(nextScores),
      lastTurnResult: resultObj,
    });
  };

  // Tick timer 60s + scadenza sabotaggi
  useEffect(() => {
    if (stage !== 'drawing' || !timerEndsAt) return undefined;
    const id = setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      const rem = Math.max(0, Math.ceil((timerEndsAt - now) / 1000));
      setSecondsLeft(rem);
      if (rem > 0 && rem <= 5 && rem !== lastUrgentSecRef.current) {
        lastUrgentSecRef.current = rem;
        playUrgentTick();
      }
      if (rem <= 0 && !turnFinishedRef.current) {
        finishTurn(false);
      }
    }, 150);
    return () => clearInterval(id);
  }, [stage, timerEndsAt]);

  // Attiva un sabotaggio (da smartphone avversario o dal cassetto Sandbox)
  const triggerSabotage = async ({ type, byTeamId, byTeamName, isTest = false }) => {
    if (stage !== 'drawing') return;
    const def = SABOTAGES[type];
    if (!def) return;

    const now = Date.now();
    if (!isTest && now < sabotageCooldownUntil) return;
    if (!isTest && usedSabotageTeams.includes(byTeamId)) return;

    const endsAt = now + def.durationMs;
    const cooldownUntil = endsAt + SABOTAGE_COOLDOWN_BUFFER_MS;

    // Se è INCHIOSTRO INVISIBILE, congela i tratti attualmente visibili sul proiettore!
    if (type === 'invisible') {
      frozenStrokesRef.current = [...latestStrokesRef.current];
    } else {
      frozenStrokesRef.current = null;
    }

    const sabObj = {
      id: `sab_${now}`,
      type: def.id,
      emoji: def.emoji,
      name: def.name,
      byTeamId,
      byTeamName,
      startedAt: now,
      endsAt,
    };

    const nextUsed = isTest
      ? usedSabotageTeams
      : [...usedSabotageTeams, byTeamId];

    setActiveSabotage(sabObj);
    setSabotageCooldownUntil(cooldownUntil);
    setUsedSabotageTeams(nextUsed);
    setNowTick(now);
    playSabotage();

    await patchGameState(roomCode, {
      activeSabotage: sabObj,
      sabotageCooldownUntil: cooldownUntil,
      usedSabotageTeams: nextUsed,
    });
  };

  // Ascolta sabotaggi inviati dai telefoni avversari (`gameActions/sab_${turnId}_${teamId}`)
  useEffect(() => {
    if (stage !== 'drawing' || !turnId || !room?.gameActions) return;
    const actions = room.gameActions;
    const prefix = `sab_${turnId}_`;

    Object.entries(actions).forEach(([key, payload]) => {
      if (!key.startsWith(prefix) || !payload) return;
      if (processedSabKeysRef.current.has(key)) return;
      if (payload.teamId === currentTeam?.id) return;

      processedSabKeysRef.current.add(key);
      triggerSabotage({
        type: payload.type,
        byTeamId: payload.teamId,
        byTeamName: payload.teamName || 'Squadra Avversaria',
        isTest: false,
      });
    });
  }, [room?.gameActions, stage, turnId, sabotageCooldownUntil, usedSabotageTeams]);

  // Stato sabotaggio attualmente attivo
  const isSabotageLive = Boolean(activeSabotage && nowTick < activeSabotage.endsAt);
  const isDrunkActive = isSabotageLive && activeSabotage.type === 'drunk';
  const isInvisibleActive = isSabotageLive && activeSabotage.type === 'invisible';
  const isFlipActive = isSabotageLive && activeSabotage.type === 'flip';
  const sabotageRemSec = isSabotageLive
    ? Math.max(1, Math.ceil((activeSabotage.endsAt - nowTick) / 1000))
    : 0;

  // Rilascia lo snapshot congelato appena scade l'inchiostro invisibile
  useEffect(() => {
    if (!isInvisibleActive && frozenStrokesRef.current !== null) {
      frozenStrokesRef.current = null;
    }
  }, [isInvisibleActive]);

  // Disegna sul Canvas del Proiettore (durante 'drawing')
  useEffect(() => {
    if (stage !== 'drawing') return;
    const strokesToRender =
      isInvisibleActive && frozenStrokesRef.current !== null
        ? frozenStrokesRef.current
        : liveStrokes;

    renderStrokesToCanvas(mainCanvasRef.current, strokesToRender);
    if (isDrunkActive && ghostCanvasRef.current) {
      renderStrokesToCanvas(ghostCanvasRef.current, strokesToRender, { ghostAlpha: 0.45 });
    } else if (ghostCanvasRef.current) {
      const ctx = ghostCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }, [stage, drawAction, isInvisibleActive, isDrunkActive]);

  // Disegna lo scarabocchio finale nel riepilogo turno ('turn_result')
  useEffect(() => {
    if (stage !== 'turn_result') return;
    renderStrokesToCanvas(resultCanvasRef.current, liveStrokes);
  }, [stage, drawAction]);

  // Simulazione disegno per Squadra Manichino
  const handleSimulateDummyDrawing = () => {
    if (stage !== 'drawing' || !turnId) return;
    dummyTimersRef.current.forEach((id) => clearTimeout(id));
    dummyTimersRef.current = [];

    const allStrokes = buildDummyDoodleStrokes();
    allStrokes.forEach((_, idx) => {
      const tId = setTimeout(() => {
        submitGameAction(roomCode, `draw_${turnId}`, {
          turnId,
          seq: Date.now() + idx,
          strokes: allStrokes.slice(0, idx + 1),
        });
      }, idx * 450);
      dummyTimersRef.current.push(tId);
    });
  };

  // Avanza al turno successivo o al podio
  const handleNextTurn = async () => {
    if (teamIdx + 1 < teams.length) {
      await prepareTurn({ rNum: roundNum, tIdx: teamIdx + 1 });
    } else if (roundNum < roundsTotal) {
      await prepareTurn({ rNum: roundNum + 1, tIdx: 0 });
    } else {
      await setGameState(roomCode, {
        gameId: 'scarabocchio-tovagliolo',
        stage: 'review',
        scoreboard: buildScoreboard(scores),
      });
      setStage('review');
    }
  };

  // =========================================================================
  // FINE GIOCO — PODIO CON GESTIONE PAREGGI
  // =========================================================================
  if (stage === 'review') {
    const sorted = [...teams].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scores[t.id] || 0,
      metricLabel: `${scores[t.id] || 0} pt`,
    }));

    return (
      <RankingReview
        title="Podio — Scarabocchio sul Tovagliolo"
        subtitle={`Classifica finale dopo ${roundsTotal} ${roundsTotal === 1 ? 'giro' : 'giri'} di disegni e sabotaggi!`}
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SETUP PRE-AVVIO (con selettore 1 / 2 giri in Sandbox)
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-9 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <PenTool className="w-3.5 h-3.5" />
              CON TELEFONO &bull; SCARABOCCHIO SUL TOVAGLIOLO
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-3">
            Scarabocchio sul Tovagliolo
          </h1>

          <p className="text-base text-[#1a1714]/80 max-w-2xl mx-auto mb-6">
            Un disegnatore per turno riceve in segreto la frase sul telefono e ha{' '}
            <strong>60 secondi</strong> per disegnarla sul tovagliolo del pub. La sua squadra indovina
            a voce guardando il proiettore — mentre gli avversari possono lanciare{' '}
            <strong>sabotaggi live</strong> dai loro telefoni!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-left">
            {SABOTAGE_LIST.map((sab) => (
              <div
                key={sab.id}
                className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5"
              >
                <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714] mb-1">
                  {sab.emoji} {sab.name} ({sab.durationSec}s)
                </div>
                <p className="text-xs font-semibold text-[#1a1714]/75">{sab.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-3 mb-6 inline-block font-pub-mono text-xs">
            Punteggio: <strong>100 pt base + secondi rimasti</strong> per ogni parola indovinata &bull; Fase {phase} attiva
          </div>

          <div className="flex flex-col items-center gap-4">
            {isSandbox && (
              <div className="inline-flex items-center gap-2 bg-[#ebe0c5] p-1.5 rounded-xl border-2 border-[#1a1714]">
                <span className="font-pub-mono text-xs font-bold uppercase px-2 text-[#7c5a37]">
                  Test Sandbox:
                </span>
                {[1, 2].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRoundsTotal(n)}
                    className={`px-4 py-1.5 rounded-lg font-pub-label text-sm font-bold uppercase border-2 ${
                      roundsTotal === n
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                        : 'bg-[#f3e9d2] text-[#1a1714] border-transparent'
                    }`}
                  >
                    {n} {n === 1 ? 'Giro' : 'Giri'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => prepareTurn({ rNum: 1, tIdx: 0 })}
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-7 h-7 fill-current" />
              INIZIA A SCARABOCCHIARE ({roundsTotal} {roundsTotal === 1 ? 'GIRO' : 'GIRI'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PREPARAZIONE TURNO (Il disegnatore legge la parola segreta sul telefono)
  // =========================================================================
  if (stage === 'ready_turn') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-10 text-center">
          <div className="flex items-center justify-center gap-3 mb-4 font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
            <span>GIRO {roundNum}/{roundsTotal}</span>
            <span>&bull;</span>
            <span>FASE {phase}</span>
          </div>

          <div
            className="inline-block px-4 py-1 rounded-lg border-2 border-[#1a1714] font-pub-label font-bold text-lg uppercase text-[#f3e9d2] mb-3"
            style={{ backgroundColor: currentTeam?.color }}
          >
            {currentTeam?.name}
          </div>

          <h2 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-none mb-3">
            Tocca a {activeDrawer.nickname}!
          </h2>

          <p className="text-base sm:text-lg font-semibold text-[#1a1714]/80 max-w-xl mx-auto mb-6">
            La frase segreta è già apparsa sullo smartphone di{' '}
            <strong>{activeDrawer.nickname}</strong>. Non sbirciate! Quando ha letto e preso in
            mano la penna, fai partire i <strong>60 secondi</strong>.
          </p>

          {needsDummyControl && (
            <div className="mb-5 rounded-xl bg-[#d97706]/20 border-2 border-[#1a1714] px-4 py-2.5 inline-flex items-center gap-2 font-pub-mono text-xs font-bold text-[#1a1714]">
              <Bot className="w-4 h-4 text-[#c83e2b]" />
              Squadra Manichino / senza telefono: potrai simulare lo scarabocchio direttamente dall&apos;Host!
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={startDrawingPhase}
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Clock className="w-7 h-7" />
              AVVIA TIMER 60s!
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FINE TURNO — PAROLA SVELATA + CAPOLAVORO SUL TOVAGLIOLO
  // =========================================================================
  if (stage === 'turn_result' && lastTurnResult) {
    const isLastTurn = roundNum >= roundsTotal && teamIdx + 1 >= teams.length;
    const scoreboard = buildScoreboard(scores);

    return (
      <div className="max-w-5xl mx-auto px-4 py-5">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8">
          <div className="text-center mb-5 pb-4 border-b-2 border-dashed border-[#1a1714]/25">
            <span
              className={`vintage-stamp px-4 py-1 text-sm bg-[#f3e9d2] mb-3 ${
                lastTurnResult.guessed ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
              }`}
            >
              {lastTurnResult.guessed
                ? `INDOVINATO! +${lastTurnResult.gained} PT`
                : 'TEMPO SCADUTO / SALTATO (0 PT)'}
            </span>

            <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mt-2">
              La frase segreta di {lastTurnResult.drawerName} ({lastTurnResult.teamName}) era:
            </div>
            <h2 className="font-pub-title font-black text-3xl sm:text-5xl text-[#1a1714] leading-tight mt-1">
              &ldquo;{lastTurnResult.secretWord}&rdquo;
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-6">
            {/* Miniatura capolavoro sul tovagliolo */}
            <div className="lg:col-span-7">
              <div className="pub-napkin rounded-xl border-[3px] border-[#1a1714] shadow-print p-3 relative">
                <div className="border-2 border-dashed border-[#b08968]/60 rounded-lg overflow-hidden">
                  <canvas
                    ref={resultCanvasRef}
                    width={CANVAS_W}
                    height={CANVAS_H}
                    className="w-full h-auto block"
                  />
                </div>
                <span className="absolute bottom-4 right-5 font-pub-mono text-[10px] font-bold uppercase text-[#7c5a37]/70 -rotate-3 pointer-events-none">
                  AL BANCONE &bull; CAPOLAVORO
                </span>
              </div>
            </div>

            {/* Classifica Live */}
            <div className="lg:col-span-5 board-panel rounded-xl p-4">
              <div className="flex items-center gap-2 font-pub-title font-bold text-xl text-[#f3e9d2] mb-3">
                <Trophy className="w-5 h-5 text-[#d97706]" />
                Classifica Parziale
              </div>
              <div className="space-y-2">
                {scoreboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-lg bg-[#111915] border-2 px-3.5 py-2.5 flex items-center justify-between"
                    style={{ borderColor: row.color }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-pub-mono text-xs font-bold text-[#d4c5a3]">
                        {idx + 1}°
                      </span>
                      <span className="font-pub-title font-bold text-lg text-[#f3e9d2]">
                        {row.name}
                      </span>
                    </div>
                    <span className="font-pub-mono font-bold text-lg text-[#d97706]">
                      {row.points} pt
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleNextTurn}
              className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-3"
            >
              {isLastTurn ? 'VAI AL PODIO FINALE' : 'PROSSIMO TURNO'}
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DISEGNO LIVE SUL PROIETTORE (60 SECONDI + SABOTAGGI + ARBITRAGGIO)
  // =========================================================================
  const potentialPoints = 100 + secondsLeft;
  const scoreboard = buildScoreboard(scores);

  return (
    <div className="max-w-[1520px] mx-auto px-4 py-2">
      {/* Barra Turno + Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 board-panel rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="px-3 py-1 rounded-lg border-2 border-[#1a1714] font-pub-label font-bold text-base uppercase text-[#f3e9d2]"
            style={{ backgroundColor: currentTeam?.color }}
          >
            {currentTeam?.name}
          </span>
          <div>
            <div className="font-pub-title font-black text-xl sm:text-2xl text-[#f3e9d2] leading-tight">
              ✏️ {activeDrawer.nickname} sta disegnando...
            </div>
            <div className="font-pub-mono text-xs text-[#d4c5a3]">
              GIRO {roundNum}/{roundsTotal} &bull; Solo la sua squadra deve indovinare!
            </div>
          </div>
        </div>

        {/* Countdown Gigante */}
        <div
          className={`px-5 py-2 rounded-xl border-[3px] border-[#1a1714] shadow-print-sm font-pub-mono font-bold text-3xl sm:text-4xl inline-flex items-center gap-2.5 ${
            secondsLeft <= 10
              ? 'bg-[#c83e2b] text-[#f3e9d2]'
              : 'bg-[#f3e9d2] text-[#1a1714]'
          }`}
        >
          <Clock className="w-7 h-7" />
          <span>{String(secondsLeft).padStart(2, '0')}s</span>
        </div>
      </div>

      {/* Avviso Gigante Sabotaggio Live */}
      {isSabotageLive && activeSabotage && (
        <div className="mb-3 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-7 h-7 text-[#fbbf24] shrink-0" />
            <div>
              <div className="font-pub-label font-bold text-xl sm:text-2xl uppercase tracking-wider leading-tight">
                SABOTAGGIO DA {activeSabotage.byTeamName}! &mdash; {activeSabotage.emoji}{' '}
                {activeSabotage.name}
              </div>
              <div className="font-pub-mono text-xs text-[#f3e9d2]/90">
                {SABOTAGES[activeSabotage.type]?.desc}
              </div>
            </div>
          </div>
          <span className="font-pub-mono font-bold text-2xl px-3.5 py-1 rounded-lg bg-[#1a1714] text-[#fbbf24]">
            {sabotageRemSec}s
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* TELA TOVAGLIOLO DA BAR (sinistra/centro) */}
        <div className="lg:col-span-8">
          <div
            className={`pub-napkin rounded-2xl border-[4px] border-[#1a1714] shadow-print-lg p-3 sm:p-4 relative overflow-hidden transition-transform duration-500 ${
              isFlipActive ? 'rotate-180' : ''
            }`}
          >
            {/* Cornice traforata da tovagliolo da pub */}
            <div className="border-2 border-dashed border-[#b08968]/75 rounded-xl relative overflow-hidden bg-[#fbf5e6]">
              {/* Macchia leggera di birra decorativa nell'angolo */}
              <svg
                viewBox="0 0 120 120"
                className="w-24 h-24 absolute -top-5 -right-5 opacity-20 pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#925e29"
                  strokeWidth="6"
                  strokeDasharray="18 5 40 3"
                />
                <circle cx="60" cy="60" r="39" fill="none" stroke="#b08968" strokeWidth="2" />
              </svg>

              {/* Wrapper per Vista Sbronza */}
              <div className={`relative w-full aspect-[4/3] ${isDrunkActive ? 'drunk-sway-main' : ''}`}>
                <canvas
                  ref={mainCanvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="w-full h-full block"
                />
                {/* Layer sdoppiato per Vista Sbronza */}
                {isDrunkActive && (
                  <canvas
                    ref={ghostCanvasRef}
                    width={CANVAS_W}
                    height={CANVAS_H}
                    className="w-full h-full block absolute inset-0 pointer-events-none drunk-sway-ghost"
                  />
                )}
              </div>

              {/* Timbro del Pub nell'angolo in basso a destra */}
              <div className="absolute bottom-2.5 right-3 pointer-events-none">
                <span className="font-pub-mono text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#7c5a37]/60 border border-[#7c5a37]/40 px-2 py-0.5 rounded -rotate-2 inline-block">
                  AL BANCONE &bull; TOVAGLIOLO
                </span>
              </div>

              {/* Badge Inchiostro Invisibile */}
              {isInvisibleActive && (
                <div className="absolute top-3 left-3 bg-[#6b2152] text-[#f3e9d2] border-2 border-[#1a1714] shadow-print-sm px-3 py-1.5 rounded-lg font-pub-mono text-xs font-bold uppercase inline-flex items-center gap-2">
                  <EyeOff className="w-4 h-4" />
                  INCHIOSTRO INVISIBILE ({sabotageRemSec}s) &mdash; I NUOVI TRATTI ARRIVANO TUTTI INSIEME!
                </div>
              )}

              {/* Badge Capovolto */}
              {isFlipActive && (
                <div className="absolute top-3 left-3 bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] shadow-print-sm px-3 py-1.5 rounded-lg font-pub-mono text-xs font-bold uppercase inline-flex items-center gap-2 rotate-180">
                  <RotateCw className="w-4 h-4" />
                  TAVOLO CAPOVOLTO 180° ({sabotageRemSec}s)
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLONNA DESTRA: ARBITRAGGIO RAPIDO + CLASSIFICA + SANDBOX SABOTAGGI */}
        <div className="lg:col-span-4 space-y-4">
          {/* Pulsanti Arbitraggio Host */}
          <div className="paper-card rounded-2xl p-4 space-y-3">
            <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] text-center">
              Arbitraggio Rapido Host
            </div>

            <button
              type="button"
              onClick={() => finishTurn(true)}
              className="btn-print w-full py-5 px-4 rounded-xl bg-[#2f6f46] hover:bg-[#255938] text-[#f3e9d2] flex flex-col items-center justify-center gap-1"
            >
              <span className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-bold">
                <CheckCircle2 className="w-7 h-7" />
                INDOVINATO!
              </span>
              <span className="font-pub-mono text-xs font-bold px-2.5 py-0.5 rounded bg-[#1a1714] text-[#fbbf24]">
                +{potentialPoints} PT (100 + {secondsLeft}s)
              </span>
            </button>

            <button
              type="button"
              onClick={() => finishTurn(false)}
              className="btn-print w-full py-3.5 px-4 rounded-xl bg-[#c83e2b] hover:bg-[#ad3221] text-[#f3e9d2] text-lg font-bold inline-flex items-center justify-center gap-2"
            >
              <SkipForward className="w-5 h-5" />
              SALTA / TEMPO SCADUTO (0 PT)
            </button>

            {needsDummyControl && (
              <button
                type="button"
                onClick={handleSimulateDummyDrawing}
                className="btn-print w-full py-2.5 px-3 rounded-xl bg-[#ebe0c5] hover:bg-[#d97706]/30 text-[#1a1714] text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Bot className="w-4 h-4 text-[#c83e2b]" />
                Simula Scarabocchio Manichino
              </button>
            )}
          </div>

          {/* Cassetto "Testa Sabotaggi" visibile SOLO in Modalità Prova (Sandbox) */}
          {isSandbox && (
            <div className="board-panel rounded-2xl p-4 border-[#d97706]">
              <div className="flex items-center gap-2 font-pub-mono text-xs font-bold uppercase text-[#d97706] mb-2.5">
                <FlaskConical className="w-4 h-4" />
                Testa Sabotaggi (Sandbox)
              </div>
              <div className="grid grid-cols-1 gap-2">
                {SABOTAGE_LIST.map((sab) => (
                  <button
                    key={sab.id}
                    type="button"
                    onClick={() =>
                      triggerSabotage({
                        type: sab.id,
                        byTeamId: 'sandbox_test',
                        byTeamName: 'BARISTA SANDBOX',
                        isTest: true,
                      })
                    }
                    className="btn-print w-full py-2 px-3 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-xs font-bold flex items-center justify-between"
                  >
                    <span>
                      {sab.emoji} {sab.name}
                    </span>
                    <span className="font-pub-mono text-[10px] px-1.5 py-0.5 rounded bg-[#1a1714] text-[#f3e9d2]">
                      {sab.durationSec}s
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Classifica Live */}
          <div className="board-panel rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2 font-pub-title font-bold text-lg text-[#f3e9d2]">
                <Trophy className="w-4 h-4 text-[#d97706]" />
                Classifica
              </div>
              <span className="font-pub-mono text-[10px] text-[#d4c5a3]">
                <Zap className="w-3 h-3 inline mr-0.5 text-[#c83e2b]" />
                Sabotaggi usati: {usedSabotageTeams.length}/{Math.max(0, teams.length - 1)}
              </span>
            </div>
            <div className="space-y-1.5">
              {scoreboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`rounded-lg px-3 py-2 border-2 flex items-center justify-between ${
                    row.id === currentTeam?.id
                      ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                      : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-pub-mono text-xs font-bold opacity-70">{idx + 1}°</span>
                    <span className="font-bold text-sm truncate">{row.name}</span>
                  </div>
                  <span className="font-pub-mono font-bold text-sm text-[#d97706] shrink-0">
                    {row.points} pt
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
