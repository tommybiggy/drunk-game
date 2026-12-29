import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Play,
  Eye,
  EyeOff,
  Target,
  ArrowRight,
  Trophy,
  GlassWater,
  Bot,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import wavelengthData from '../../data/lunghezzaonda.json';
import { drawUnique } from '../../utils/deckManager';
import { setGameState, patchGameState } from '../../firebase/roomService';
import { playTick, playReveal, playBuzzer } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';
import WavelengthDial, { scoreWavelength } from './WavelengthDial';

function randomTargetAngle() {
  // Tra 18° e 162° (sempre dentro 12°..168° così tutte le fasce restano interamente visibili)
  return Math.round((18 + Math.random() * 144) * 2) / 2;
}

export default function LunghezzaOndaHost({
  room,
  roomCode,
  teams = [],
  phase = 1,
  isSandbox = false,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const [roundsTotal, setRoundsTotal] = useState(2);
  const [stage, setStage] = useState('setup'); // 'setup' | 'medium_peek' | 'dialing' | 'revealed' | 'review'
  const [roundNum, setRoundNum] = useState(1);
  const [teamIdx, setTeamIdx] = useState(0);

  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [playerCursor, setPlayerCursor] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const [turnId, setTurnId] = useState('');
  const [medium, setMedium] = useState({ id: null, nickname: '' });
  const [extremes, setExtremes] = useState({ left: 'Sopravvalutato', right: 'Sottovalutato' });
  const [targetAngle, setTargetAngle] = useState(90);
  const [needleAngle, setNeedleAngle] = useState(90);
  const [clueText, setClueText] = useState('');
  const [pcPeeking, setPcPeeking] = useState(false);
  const [lastOutcome, setLastOutcome] = useState(null);

  const lastPhoneNeedleSeqRef = useRef(0);
  const handledReadyTurnRef = useRef('');
  const handledLockTurnRef = useRef('');
  const lastTickBucketRef = useRef(15);
  const hostPatchTimerRef = useRef(null);
  const latestNeedleRef = useRef(90);

  const currentTeam = teams[teamIdx] || teams[0];
  const needsDummyControl = Boolean(
    currentTeam?.isDummy || (currentTeam?.deviceCount ?? 0) === 0
  );
  const actions = room?.gameActions || {};

  useEffect(() => {
    return () => {
      if (hostPatchTimerRef.current) clearTimeout(hostPatchTimerRef.current);
    };
  }, []);

  const buildScoreboard = (scoreMap = scores) =>
    teams
      .map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        points: scoreMap[t.id] || 0,
      }))
      .sort((a, b) => b.points - a.points);

  const pickMediumForTeam = (team, cursorVal) => {
    const pool = team?.players || [];
    if (pool.length === 0) {
      return { id: null, nickname: team?.name || 'Medium' };
    }
    const chosen = pool[cursorVal % pool.length];
    return { id: chosen.id, nickname: chosen.nickname };
  };

  const drawExtremesPair = () => {
    const phaseKey = `phase${Math.min(3, Math.max(1, Number(phase) || 1))}`;
    const pool = wavelengthData[phaseKey] || wavelengthData.phase1;
    return (
      drawUnique(`lunghezzaonda_${phaseKey}`, pool) || {
        left: 'Sopravvalutato',
        right: 'Sottovalutato',
      }
    );
  };

  // Avvia un nuovo turno (Step 1: Il Medium guarda in segreto il bersaglio)
  const beginTurn = async ({
    rNum,
    tIdx,
    nextScores = scores,
    nextCursor = playerCursor,
  }) => {
    const team = teams[tIdx];
    const pickedMedium = pickMediumForTeam(team, nextCursor[team.id] || 0);
    const updatedCursor = {
      ...nextCursor,
      [team.id]: (nextCursor[team.id] || 0) + 1,
    };
    const pair = drawExtremesPair();
    const target = randomTargetAngle();
    const nextTurnId = `wl_${rNum}_${tIdx}_${Date.now().toString(36)}`;

    lastPhoneNeedleSeqRef.current = 0;
    handledReadyTurnRef.current = '';
    handledLockTurnRef.current = '';
    latestNeedleRef.current = 90;

    setRoundNum(rNum);
    setTeamIdx(tIdx);
    setPlayerCursor(updatedCursor);
    setMedium(pickedMedium);
    setExtremes(pair);
    setTargetAngle(target);
    setNeedleAngle(90);
    setClueText('');
    setPcPeeking(false);
    setLastOutcome(null);
    setTurnId(nextTurnId);
    setStage('medium_peek');

    await setGameState(roomCode, {
      gameId: 'lunghezza-onda',
      stage: 'medium_peek',
      turnId: nextTurnId,
      roundNum: rNum,
      roundsTotal,
      activeTeamId: team.id,
      activeTeamName: team.name,
      activeTeamColor: team.color,
      activePlayerId: pickedMedium.id,
      activePlayerName: pickedMedium.nickname,
      leftLabel: pair.left,
      rightLabel: pair.right,
      targetAngle: target,
      needleAngle: 90,
      clueText: '',
      lastOutcome: null,
      scoreboard: buildScoreboard(nextScores),
    });
  };

  // Step 2: Nasconde il bersaglio e sblocca la lancetta per la squadra
  const enterDialingStage = async (optionalClue = '') => {
    if (stage !== 'medium_peek' || !turnId) return;
    if (handledReadyTurnRef.current === turnId) return;
    handledReadyTurnRef.current = turnId;

    const cleanClue = String(optionalClue || clueText || '').trim();
    setPcPeeking(false);
    setClueText(cleanClue);
    setStage('dialing');

    await patchGameState(roomCode, {
      stage: 'dialing',
      clueText: cleanClue,
      needleAngle: latestNeedleRef.current,
    });
  };

  // Aggiornamento lancetta (da drag Host o da sync telefono)
  const applyNeedleMove = (nextAngle, syncToFirebase = false) => {
    const safe = Math.max(0, Math.min(180, Number(nextAngle) || 0));
    latestNeedleRef.current = safe;
    setNeedleAngle(safe);

    // Tick discreto ogni 6 gradi
    const bucket = Math.floor(safe / 6);
    if (bucket !== lastTickBucketRef.current) {
      lastTickBucketRef.current = bucket;
      playTick();
    }

    if (syncToFirebase && stage === 'dialing') {
      if (!hostPatchTimerRef.current) {
        hostPatchTimerRef.current = setTimeout(() => {
          hostPatchTimerRef.current = null;
          patchGameState(roomCode, { needleAngle: latestNeedleRef.current });
        }, 85);
      }
    }
  };

  const commitHostNeedle = (finalAngle) => {
    const safe = Math.max(0, Math.min(180, Number(finalAngle) || 0));
    latestNeedleRef.current = safe;
    setNeedleAngle(safe);
    if (hostPatchTimerRef.current) {
      clearTimeout(hostPatchTimerRef.current);
      hostPatchTimerRef.current = null;
    }
    patchGameState(roomCode, { needleAngle: safe });
  };

  // Step 3: Blocca la lancetta, apre la saracinesca e assegna i punti!
  const lockAndReveal = async (overrideAngle = null) => {
    if (stage !== 'dialing' || !turnId) return;
    if (handledLockTurnRef.current === turnId) return;
    handledLockTurnRef.current = turnId;

    if (hostPatchTimerRef.current) {
      clearTimeout(hostPatchTimerRef.current);
      hostPatchTimerRef.current = null;
    }

    const finalAngle =
      overrideAngle !== null && overrideAngle !== undefined
        ? Math.max(0, Math.min(180, Number(overrideAngle)))
        : latestNeedleRef.current;

    const evalRes = scoreWavelength(finalAngle, targetAngle);
    const nextScores = {
      ...scores,
      [currentTeam.id]: (scores[currentTeam.id] || 0) + evalRes.points,
    };

    const outcomeObj = {
      ...evalRes,
      teamId: currentTeam.id,
      teamName: currentTeam.name,
      teamColor: currentTeam.color,
      mediumName: medium.nickname,
      needleAngle: finalAngle,
      targetAngle,
      clueText,
    };

    setNeedleAngle(finalAngle);
    setScores(nextScores);
    setLastOutcome(outcomeObj);
    setStage('revealed');

    if (evalRes.points > 0) {
      playReveal();
    } else {
      playBuzzer();
    }

    await setGameState(roomCode, {
      gameId: 'lunghezza-onda',
      stage: 'revealed',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: medium.id,
      activePlayerName: medium.nickname,
      leftLabel: extremes.left,
      rightLabel: extremes.right,
      targetAngle,
      needleAngle: finalAngle,
      clueText,
      lastOutcome: outcomeObj,
      scoreboard: buildScoreboard(nextScores),
    });
  };

  // Ascolta "NASCONDI BERSAGLIO & DAI L'INDIZIO" dal telefono (`wl_ready_${turnId}`)
  useEffect(() => {
    if (stage !== 'medium_peek' || !turnId) return;
    const readyAct = actions[`wl_ready_${turnId}`];
    if (!readyAct) return;
    enterDialingStage(readyAct.clue || '');
  }, [room?.gameActions, stage, turnId]);

  // Ascolta movimento live della lancetta dal telefono (`wl_needle_${turnId}`)
  useEffect(() => {
    if (stage !== 'dialing' || !turnId) return;
    const needleAct = actions[`wl_needle_${turnId}`];
    if (!needleAct) return;
    const seq = Number(needleAct.seq || 0);
    if (seq > lastPhoneNeedleSeqRef.current) {
      lastPhoneNeedleSeqRef.current = seq;
      applyNeedleMove(needleAct.angle, true);
    }
  }, [room?.gameActions, stage, turnId]);

  // Ascolta conferma blocco lancetta dal telefono (`wl_lock_${turnId}`)
  useEffect(() => {
    if (stage !== 'dialing' || !turnId) return;
    const lockAct = actions[`wl_lock_${turnId}`];
    if (!lockAct) return;
    lockAndReveal(lockAct.angle);
  }, [room?.gameActions, stage, turnId]);

  // Simulazione lancetta per Squadra Manichino
  const handleSimulateDummyGuess = () => {
    if (stage !== 'dialing') return;
    // Simula un tentativo realistico attorno al bersaglio (±26°)
    const offset = (Math.random() - 0.5) * 52;
    const guess = Math.max(2, Math.min(178, Math.round((targetAngle + offset) * 2) / 2));
    commitHostNeedle(guess);
    setTimeout(() => lockAndReveal(guess), 320);
  };

  const handleNextTurn = async () => {
    if (teamIdx + 1 < teams.length) {
      await beginTurn({ rNum: roundNum, tIdx: teamIdx + 1 });
    } else if (roundNum < roundsTotal) {
      await beginTurn({ rNum: roundNum + 1, tIdx: 0 });
    } else {
      await setGameState(roomCode, {
        gameId: 'lunghezza-onda',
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
        title="Podio — Lunghezza d'Onda"
        subtitle={`Classifica finale dopo ${roundsTotal} ${roundsTotal === 1 ? 'giro' : 'giri'} sulla stessa frequenza!`}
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
      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <Radio className="w-3.5 h-3.5" />
              CON TELEFONO &bull; LUNGHEZZA D&apos;ONDA
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-tight mb-3">
            Lunghezza d&apos;Onda
          </h1>

          <p className="text-sm sm:text-base text-[#1a1714]/80 max-w-2xl mx-auto mb-5">
            Il <strong>Medium</strong> di turno guarda in segreto dove si trova il bersaglio sul
            quadrante tra due estremi opposti e dà <strong>1 solo indizio</strong> alla propria
            squadra. I compagni regolano la lancetta dal telefono (o sul proiettore) per centrare il
            bersaglio!
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto mb-5 font-pub-mono text-xs font-bold">
            <div className="rounded-xl bg-[#d97706] text-[#1a1714] border-2 border-[#1a1714] p-2.5">
              CENTRO (±4°)
              <div className="text-lg">+4 PT</div>
            </div>
            <div className="rounded-xl bg-[#c85a2b] text-[#f3e9d2] border-2 border-[#1a1714] p-2.5">
              QUASI (±11°)
              <div className="text-lg">+3 PT</div>
            </div>
            <div className="rounded-xl bg-[#4b7a5b] text-[#f3e9d2] border-2 border-[#1a1714] p-2.5">
              PRESO (±19°)
              <div className="text-lg">+2 PT</div>
            </div>
            <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] border-2 border-[#1a1714] p-2.5">
              FUORI ONDA
              <div className="text-lg text-[#c83e2b]">0 PT</div>
            </div>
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
              onClick={() => beginTurn({ rNum: 1, tIdx: 0 })}
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-7 h-7 fill-current" />
              SINTONIZZA IL QUADRANTE ({roundsTotal} {roundsTotal === 1 ? 'GIRO' : 'GIRI'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA LIVE PROIETTORE (STEP 1, STEP 2, STEP 3)
  // =========================================================================
  const scoreboard = buildScoreboard(scores);
  const isLastTurn = roundNum >= roundsTotal && teamIdx + 1 >= teams.length;
  const shutterOpenOnHost = stage === 'revealed' || (stage === 'medium_peek' && pcPeeking);

  return (
    <div className="max-w-[1480px] mx-auto px-4 py-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* COLONNA PRINCIPALE: QUADRANTE RADIO VINTAGE (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-4 sm:p-6 text-center">
          {/* Header Turno */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Radio className="w-3.5 h-3.5" />
              GIRO {roundNum}/{roundsTotal} &bull; FASE {phase}
            </span>

            <div className="flex items-center gap-2">
              <span
                className="px-3 py-0.5 rounded-lg border-2 border-[#1a1714] font-pub-label font-bold text-sm uppercase text-[#f3e9d2]"
                style={{ backgroundColor: currentTeam?.color }}
              >
                {currentTeam?.name}
              </span>
              <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#fbbf24] px-2.5 py-1 rounded">
                Medium: {medium.nickname}
              </span>
            </div>
          </div>

          {/* Avviso Step Corrente */}
          {stage === 'medium_peek' && (
            <div
              className={`mb-3 rounded-xl border-2 border-[#1a1714] px-4 py-2.5 text-sm font-bold ${
                pcPeeking
                  ? 'bg-[#d97706] text-[#1a1714]'
                  : 'bg-[#ebe0c5] text-[#1a1714]'
              }`}
            >
              {pcPeeking ? (
                <span>
                  👁️ BERSAGLIO VISIBILE SUL PC! Solo <strong>{medium.nickname}</strong> deve guardare
                  lo schermo!
                </span>
              ) : (
                <span>
                  📡 <strong>{medium.nickname}</strong> ({currentTeam?.name}) guarda il bersaglio
                  sul telefono (oppure fatevi girare e clicca &ldquo;Sbircia sul PC&rdquo;)
                </span>
              )}
            </div>
          )}

          {stage === 'dialing' && (
            <div className="mb-3 rounded-xl bg-[#1b2420] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-bold">
                <MessageSquare className="w-4 h-4 text-[#d97706] shrink-0" />
                {clueText ? (
                  <span>
                    Indizio di {medium.nickname}:{' '}
                    <span className="text-[#fbbf24] font-pub-title text-lg">
                      &ldquo;{clueText}&rdquo;
                    </span>
                  </span>
                ) : (
                  <span>
                    {medium.nickname} ha dato l&apos;indizio a voce &mdash;{' '}
                    <strong className="text-[#fbbf24]">Regolate la lancetta!</strong>
                  </span>
                )}
              </div>

              <input
                type="text"
                maxLength={40}
                value={clueText}
                onChange={(e) => {
                  const val = e.target.value;
                  setClueText(val);
                  patchGameState(roomCode, { clueText: val });
                }}
                placeholder="Scrivi indizio (opz.)..."
                className="bg-[#111915] border border-[#d4c5a3]/50 rounded-lg px-2.5 py-1 font-pub-mono text-xs text-[#f3e9d2] placeholder:text-[#d4c5a3]/50 focus:outline-none focus:border-[#d97706] w-48"
              />
            </div>
          )}

          {stage === 'revealed' && lastOutcome && (
            <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
              <span
                className={`vintage-stamp px-5 py-1.5 text-xl sm:text-2xl bg-[#f3e9d2] ${
                  lastOutcome.points === 4
                    ? 'text-[#d97706]'
                    : lastOutcome.points === 3
                      ? 'text-[#c85a2b]'
                      : lastOutcome.points === 2
                        ? 'text-[#2f6f46]'
                        : 'text-[#c83e2b]'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                {lastOutcome.points > 0
                  ? `+${lastOutcome.points} PT — ${lastOutcome.label}`
                  : `0 PT — ${lastOutcome.label}`}
              </span>

              {lastOutcome.points === 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-3.5 py-1.5 font-pub-mono text-xs font-bold">
                  <GlassWater className="w-4 h-4 text-[#fbbf24]" />
                  Fuori onda! ½ shot / 1 sorso al Medium ({lastOutcome.mediumName})!
                </span>
              )}
            </div>
          )}

          {/* QUADRANTE INTERATTIVO VINTAGE */}
          <WavelengthDial
            leftLabel={extremes.left}
            rightLabel={extremes.right}
            targetAngle={targetAngle}
            needleAngle={needleAngle}
            shutterOpen={shutterOpenOnHost}
            showNeedle={stage !== 'medium_peek'}
            interactive={stage === 'dialing'}
            onChangeAngle={(a) => applyNeedleMove(a, true)}
            onCommitAngle={commitHostNeedle}
          />

          {/* PULSANTI AZIONE PRINCIPALI SOTTO AL QUADRANTE */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {stage === 'medium_peek' && (
              <>
                <button
                  type="button"
                  onClick={() => setPcPeeking((v) => !v)}
                  className="btn-print px-5 py-3 rounded-xl bg-[#ebe0c5] hover:bg-[#e1d2b0] text-[#1a1714] text-base font-bold inline-flex items-center gap-2"
                >
                  {pcPeeking ? <EyeOff className="w-5 h-5 text-[#c83e2b]" /> : <Eye className="w-5 h-5 text-[#d97706]" />}
                  {pcPeeking ? 'Nascondi Anteprima PC' : '👁️ Sbircia Bersaglio sul PC'}
                </button>

                <button
                  type="button"
                  onClick={() => enterDialingStage(clueText)}
                  className="btn-print px-7 py-3 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-lg sm:text-xl font-bold inline-flex items-center gap-2"
                >
                  <EyeOff className="w-5 h-5" />
                  NASCONDI BERSAGLIO &amp; DAI L&apos;INDIZIO
                </button>
              </>
            )}

            {stage === 'dialing' && (
              <>
                {needsDummyControl && (
                  <button
                    type="button"
                    onClick={handleSimulateDummyGuess}
                    className="btn-print px-5 py-3.5 rounded-xl bg-[#ebe0c5] hover:bg-[#e1d2b0] text-[#1a1714] text-base font-bold inline-flex items-center gap-2"
                  >
                    <Bot className="w-5 h-5 text-[#c83e2b]" />
                    Simula Lancetta Manichino
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => lockAndReveal()}
                  className="btn-print px-9 py-4 rounded-xl bg-[#c83e2b] hover:bg-[#ad3221] text-[#f3e9d2] text-xl sm:text-2xl font-bold inline-flex items-center gap-2.5"
                >
                  <Target className="w-6 h-6 text-[#fbbf24]" />
                  🎯 BLOCCA LANCETTA E SVELA!
                </button>
              </>
            )}

            {stage === 'revealed' && (
              <button
                type="button"
                onClick={handleNextTurn}
                className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-3"
              >
                {isLastTurn ? 'VAI AL PODIO FINALE' : 'PROSSIMO TURNO'}
                <ArrowRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>

        {/* COLONNA DESTRA: STATO TURNO + CLASSIFICA PARZIALE (4 col) */}
        <aside className="lg:col-span-4 space-y-4">
          <div
            className="paper-card rounded-2xl p-4"
            style={{ borderTopWidth: '8px', borderTopColor: currentTeam?.color }}
          >
            <div className="font-pub-mono text-[11px] font-bold uppercase text-[#7c5a37]">
              Medium di Turno
            </div>
            <div className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight">
              {medium.nickname}
            </div>
            <div
              className="font-pub-label font-bold text-lg uppercase"
              style={{ color: currentTeam?.color }}
            >
              Squadra {currentTeam?.name}
            </div>
            <p className="font-pub-mono text-[11px] text-[#7c5a37] mt-2 pt-2 border-t border-dashed border-[#1a1714]/25">
              {stage === 'medium_peek'
                ? 'Step 1/3: Il Medium guarda il bersaglio sul telefono (o sbirciando sul PC) e prepara 1 indizio.'
                : stage === 'dialing'
                  ? 'Step 2/3: La squadra trascina la lancetta dal telefono o dal PC e blocca la risposta!'
                  : 'Step 3/3: Saracinesca aperta e punti assegnati!'}
            </p>
          </div>

          <div className="board-panel rounded-2xl p-4">
            <div className="flex items-center gap-2 font-pub-title font-bold text-xl text-[#f3e9d2] mb-3">
              <Trophy className="w-5 h-5 text-[#d97706]" />
              Classifica Parziale
            </div>
            <div className="space-y-2">
              {scoreboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`rounded-xl px-3.5 py-2.5 border-2 flex items-center justify-between ${
                    row.id === currentTeam?.id
                      ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                      : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-pub-mono text-xs font-bold opacity-70">{idx + 1}°</span>
                    <span className="font-pub-title font-bold text-base truncate">{row.name}</span>
                  </div>
                  <span className="font-pub-mono font-bold text-lg text-[#d97706] shrink-0">
                    {row.points} pt
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
