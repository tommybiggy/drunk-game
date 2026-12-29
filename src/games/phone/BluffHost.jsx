import React, { useState, useEffect, useRef } from 'react';
import {
  EyeOff,
  Play,
  Clock,
  Vote,
  ArrowRight,
  Bot,
  Trophy,
  CheckCircle2,
  XCircle,
  Sparkles,
  GlassWater,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react';
import {
  getUploadedMemeCards,
  getBluffDeck,
  getBluffCardById,
  BLUFF_STARTER_CARDS,
  CUSTOM_ONLY_THRESHOLD,
} from '../../data/bluffStarterCards';
import { drawUnique } from '../../utils/deckManager';
import { setGameState, submitGameAction } from '../../firebase/roomService';
import { playUrgentTick, playBuzzer, playReveal } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const DESCRIBE_SECONDS = 30;
const VOTE_SECONDS = 15;

export default function BluffHost({
  room,
  roomCode,
  teams = [],
  phase = 1,
  isSandbox = false,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const uploadedCards = getUploadedMemeCards();
  const hasEnoughCustom = uploadedCards.length >= CUSTOM_ONLY_THRESHOLD;

  const [roundsTotal, setRoundsTotal] = useState(2);
  const [mixStartersWithUploads, setMixStartersWithUploads] = useState(false);

  const [stage, setStage] = useState('setup');
  // 'setup' | 'secret_choice' | 'describing' | 'voting' | 'votes_locked' | 'reveal' | 'review'

  const [roundNum, setRoundNum] = useState(1);
  const [teamIdx, setTeamIdx] = useState(0);
  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [playerCursor, setPlayerCursor] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const [turnId, setTurnId] = useState('');
  const [narrator, setNarrator] = useState({ id: null, nickname: '' });
  const [activeCardId, setActiveCardId] = useState('');
  const [narratorChoice, setNarratorChoice] = useState(null); // 'truth' | 'bluff'
  const [timerEndsAt, setTimerEndsAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [lockedVotes, setLockedVotes] = useState({});
  const [revealSummary, setRevealSummary] = useState(null);

  const stageTransitionedRef = useRef('');
  const lastUrgentSecRef = useRef(-1);

  const currentTeam = teams[teamIdx] || teams[0];
  const opponentTeams = teams.filter((t) => t.id !== currentTeam?.id);
  const actions = room?.gameActions || {};

  const currentRealPlayers = (currentTeam?.players || []).filter((p) => !p.isDummy);
  const narratorNeedsDummyControl = Boolean(
    currentTeam?.isDummy || currentRealPlayers.length === 0
  );

  // Voti ricevuti per il turno corrente
  const currentVotes = {};
  opponentTeams.forEach((t) => {
    const v = actions[`bluff_vote_${turnId}_${t.id}`];
    if (v) currentVotes[t.id] = v;
  });

  const votedCount = Object.keys(currentVotes).length;
  const allOpponentsVoted =
    opponentTeams.length > 0 && votedCount >= opponentTeams.length;

  const dummyOpponentsPendingVote = opponentTeams.filter((t) => {
    const hasReal = (t.players || []).some((p) => !p.isDummy);
    return (t.isDummy || !hasReal) && !currentVotes[t.id];
  });

  const buildScoreboard = (scoreMap = scores) =>
    teams
      .map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        points: scoreMap[t.id] || 0,
      }))
      .sort((a, b) => b.points - a.points);

  const pickNarratorForTeam = (team, cursorVal) => {
    const reals = (team?.players || []).filter((p) => !p.isDummy);
    const pool = reals.length > 0 ? reals : team?.players || [];
    if (pool.length === 0) {
      return { id: null, nickname: team?.name || 'Narratore' };
    }
    const chosen = pool[cursorVal % pool.length];
    return { id: chosen.id, nickname: chosen.nickname };
  };

  // Avvia un nuovo turno (Step 1: scelta segreta sul telefono del narratore)
  const beginTurn = async ({
    rNum,
    tIdx,
    nextScores = scores,
    nextCursor = playerCursor,
  }) => {
    const team = teams[tIdx];
    const pickedNarrator = pickNarratorForTeam(team, nextCursor[team.id] || 0);
    const updatedCursor = {
      ...nextCursor,
      [team.id]: (nextCursor[team.id] || 0) + 1,
    };

    const activeDeck = getBluffDeck({
      includeStartersWithUploads: mixStartersWithUploads,
    });
    const drawnCard = drawUnique('bluff_bancone_deck', activeDeck) || BLUFF_STARTER_CARDS[0];
    const nextTurnId = `bl_${rNum}_${tIdx}_${Date.now().toString(36)}`;

    stageTransitionedRef.current = '';
    setRoundNum(rNum);
    setTeamIdx(tIdx);
    setPlayerCursor(updatedCursor);
    setNarrator(pickedNarrator);
    setActiveCardId(drawnCard.id);
    setNarratorChoice(null);
    setLockedVotes({});
    setRevealSummary(null);
    setTurnId(nextTurnId);
    setTimerEndsAt(0);
    setSecondsLeft(0);
    setStage('secret_choice');

    await setGameState(roomCode, {
      gameId: 'bluff-bancone',
      stage: 'secret_choice',
      turnId: nextTurnId,
      roundNum: rNum,
      roundsTotal,
      activeTeamId: team.id,
      activeTeamName: team.name,
      activeTeamColor: team.color,
      activePlayerId: pickedNarrator.id,
      activePlayerName: pickedNarrator.nickname,
      cardId: drawnCard.id,
      narratorMode: null,
      timerEndsAt: 0,
      scoreboard: buildScoreboard(nextScores),
      revealSummary: null,
    });
  };

  // Step 2: Narratore ha scelto Vero o Bluff -> parte timer racconto 30s
  const startDescribingStage = async (chosenMode) => {
    const guardKey = `desc_${turnId}`;
    if (stageTransitionedRef.current === guardKey) return;
    stageTransitionedRef.current = guardKey;

    const endsAt = Date.now() + DESCRIBE_SECONDS * 1000;
    setNarratorChoice(chosenMode);
    setTimerEndsAt(endsAt);
    setSecondsLeft(DESCRIBE_SECONDS);
    setStage('describing');

    await setGameState(roomCode, {
      gameId: 'bluff-bancone',
      stage: 'describing',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: narrator.id,
      activePlayerName: narrator.nickname,
      cardId: activeCardId,
      narratorMode: chosenMode,
      timerEndsAt: endsAt,
      scoreboard: buildScoreboard(scores),
      revealSummary: null,
    });
  };

  // Step 3: Voto delle altre squadre (15s)
  const startVotingStage = async () => {
    const guardKey = `vote_${turnId}`;
    if (stageTransitionedRef.current === guardKey) return;
    stageTransitionedRef.current = guardKey;

    const endsAt = Date.now() + VOTE_SECONDS * 1000;
    setTimerEndsAt(endsAt);
    setSecondsLeft(VOTE_SECONDS);
    setStage('voting');

    await setGameState(roomCode, {
      gameId: 'bluff-bancone',
      stage: 'voting',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: narrator.id,
      activePlayerName: narrator.nickname,
      cardId: activeCardId,
      narratorMode: narratorChoice,
      timerEndsAt: endsAt,
      scoreboard: buildScoreboard(scores),
      revealSummary: null,
    });
  };

  // Step 4A: Blocca voti e mostra i voti di tutte le squadre PRIMA del reveal
  const lockVotesAndShowChoices = async () => {
    const guardKey = `lock_${turnId}`;
    if (stageTransitionedRef.current === guardKey) return;
    stageTransitionedRef.current = guardKey;

    const snapshotVotes = {};
    opponentTeams.forEach((t) => {
      const v = actions[`bluff_vote_${turnId}_${t.id}`];
      snapshotVotes[t.id] = v || null;
    });

    setLockedVotes(snapshotVotes);
    setTimerEndsAt(0);
    setSecondsLeft(0);
    setStage('votes_locked');

    await setGameState(roomCode, {
      gameId: 'bluff-bancone',
      stage: 'votes_locked',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: narrator.id,
      activePlayerName: narrator.nickname,
      cardId: activeCardId,
      narratorMode: narratorChoice,
      lockedVotes: snapshotVotes,
      timerEndsAt: 0,
      scoreboard: buildScoreboard(scores),
      revealSummary: null,
    });
  };

  // Step 4B: SVELA LA VERITÀ + assegna punti (+2 per ogni squadra che indovina / +2 al narratore per ogni fregata)
  const revealTruthAndScore = async () => {
    if (stage !== 'votes_locked') return;

    const nextScores = { ...scores };
    let fooledCount = 0;
    let caughtCount = 0;
    const teamBreakdowns = [];

    opponentTeams.forEach((t) => {
      const vObj = lockedVotes[t.id];
      const voted = vObj?.vote || null;
      const guessedRight = Boolean(voted && voted === narratorChoice);
      const wasFooled = Boolean(voted && voted !== narratorChoice);

      if (guessedRight) {
        nextScores[t.id] = (nextScores[t.id] || 0) + 2;
        caughtCount += 1;
      } else if (wasFooled) {
        fooledCount += 1;
      }

      teamBreakdowns.push({
        teamId: t.id,
        teamName: t.name,
        teamColor: t.color,
        vote: voted,
        votedBy: vObj?.by || null,
        guessedRight,
        gained: guessedRight ? 2 : 0,
      });
    });

    const narratorGained = fooledCount * 2;
    nextScores[currentTeam.id] = (nextScores[currentTeam.id] || 0) + narratorGained;

    const caughtByEveryone =
      opponentTeams.length > 0 && caughtCount === opponentTeams.length;

    const summaryObj = {
      narratorChoice,
      narratorName: narrator.nickname,
      narratorTeamId: currentTeam.id,
      narratorTeamName: currentTeam.name,
      narratorTeamColor: currentTeam.color,
      narratorGained,
      fooledCount,
      caughtCount,
      caughtByEveryone,
      teamBreakdowns,
      cardId: activeCardId,
    };

    setScores(nextScores);
    setRevealSummary(summaryObj);
    setStage('reveal');
    if (caughtByEveryone) {
      playBuzzer();
    } else {
      playReveal();
    }

    await setGameState(roomCode, {
      gameId: 'bluff-bancone',
      stage: 'reveal',
      turnId,
      roundNum,
      roundsTotal,
      activeTeamId: currentTeam.id,
      activeTeamName: currentTeam.name,
      activeTeamColor: currentTeam.color,
      activePlayerId: narrator.id,
      activePlayerName: narrator.nickname,
      cardId: activeCardId,
      narratorMode: narratorChoice,
      lockedVotes,
      timerEndsAt: 0,
      scoreboard: buildScoreboard(nextScores),
      revealSummary: summaryObj,
    });
  };

  // Ascolta scelta segreta del narratore su Firebase (`bluff_choice_${turnId}`)
  useEffect(() => {
    if (stage !== 'secret_choice' || !turnId) return;
    const choiceAction = actions[`bluff_choice_${turnId}`];
    if (!choiceAction) return;
    if (choiceAction.mode === 'truth' || choiceAction.mode === 'bluff') {
      startDescribingStage(choiceAction.mode);
    }
  }, [room?.gameActions, stage, turnId]);

  // Countdown per 'describing' (30s) e 'voting' (15s)
  useEffect(() => {
    if ((stage !== 'describing' && stage !== 'voting') || !timerEndsAt) {
      return undefined;
    }
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem > 0 && rem <= 5 && rem !== lastUrgentSecRef.current) {
        lastUrgentSecRef.current = rem;
        playUrgentTick();
      }
      if (rem <= 0) {
        clearInterval(id);
        playBuzzer();
        if (stage === 'describing') {
          startVotingStage();
        } else if (stage === 'voting') {
          lockVotesAndShowChoices();
        }
      }
    }, 150);
    return () => clearInterval(id);
  }, [stage, timerEndsAt, turnId, narratorChoice]);

  // Auto-chiusura voti quando tutte le squadre avversarie hanno votato
  useEffect(() => {
    if (stage !== 'voting') return;
    if (allOpponentsVoted) {
      lockVotesAndShowChoices();
    }
  }, [stage, allOpponentsVoted, turnId]);

  // Simula scelta del Narratore Manichino (Step 1)
  const handleSimulateDummyNarrator = async () => {
    if (stage !== 'secret_choice' || !turnId) return;
    const randomMode = Math.random() < 0.5 ? 'truth' : 'bluff';
    await submitGameAction(roomCode, `bluff_choice_${turnId}`, {
      mode: randomMode,
      by: narrator.nickname || 'Bot Narratore',
      timestamp: Date.now(),
    });
  };

  // Simula voti di tutte le Squadre Manichino avversarie (Step 3)
  const handleSimulateDummyVotes = async () => {
    if (stage !== 'voting' || !turnId) return;
    await Promise.all(
      dummyOpponentsPendingVote.map((t) =>
        submitGameAction(roomCode, `bluff_vote_${turnId}_${t.id}`, {
          vote: Math.random() < 0.5 ? 'truth' : 'bluff',
          by: `${t.name} (Bot)`,
          teamId: t.id,
          timestamp: Date.now(),
        })
      )
    );
  };

  // Avanza al turno successivo o al podio finale
  const handleNextTurn = async () => {
    if (teamIdx + 1 < teams.length) {
      await beginTurn({ rNum: roundNum, tIdx: teamIdx + 1 });
    } else if (roundNum < roundsTotal) {
      await beginTurn({ rNum: roundNum + 1, tIdx: 0 });
    } else {
      await setGameState(roomCode, {
        gameId: 'bluff-bancone',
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
        title="Podio — Bluff da Bancone (Meme 18+)"
        subtitle={`Classifica finale dopo ${roundsTotal} ${roundsTotal === 1 ? 'giro' : 'giri'} di bugie, meme assurdi e facce di bronzo!`}
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SETUP PRE-AVVIO (Archivio Meme Automatico + 1/2 giri Sandbox)
  // =========================================================================
  if (stage === 'setup') {
    const activeDeck = getBluffDeck({
      includeStartersWithUploads: mixStartersWithUploads,
    });

    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-9 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <EyeOff className="w-3.5 h-3.5" />
              CON TELEFONO &bull; BLUFF DA BANCONE (MEME 18+)
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-3">
            Bluff da Bancone
          </h1>

          <p className="text-base text-[#1a1714]/80 max-w-2xl mx-auto mb-6">
            Il narratore di turno riceve sul telefono un&apos;immagine meme assurda (nascosta al
            proiettore) e decide in segreto se <strong>descriverla davvero (VERO)</strong> oppure{' '}
            <strong>scartarla e inventarsene una (BLUFF)</strong> con faccia seria!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-left">
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#2f6f46] mb-1">
                1. Scelta Segreta
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/75">
                Il narratore guarda il meme sul telefono e sceglie: <strong>USO QUESTA</strong> o{' '}
                <strong>LA SCARTO E BLUFFO</strong>.
              </p>
            </div>
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#d97706] mb-1">
                2. Racconto &amp; Voto
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/75">
                30s per descriverla e rispondere a 1 domanda; poi le altre squadre votano{' '}
                <strong>VERO</strong> o <strong>BLUFF</strong> in 15s.
              </p>
            </div>
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#c83e2b] mb-1">
                3. Gran Reveal &amp; Punti
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/75">
                <strong>+2 pt</strong> a chi indovina, <strong>+2 pt</strong> al narratore per ogni
                squadra fregata. Sgamato da tutti? ½ shot / 1 sorso!
              </p>
            </div>
          </div>

          {/* Info Archivio Immagini Automatico */}
          <div className="mb-6 rounded-xl bg-[#1b2420] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-3 inline-flex flex-wrap items-center justify-center gap-3 font-pub-mono text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#d97706] font-bold">
              <ImageIcon className="w-4 h-4" />
              Mazzo attuale: {uploadedCards.length} immagini custom in src/assets/memes/ +{' '}
              {hasEnoughCustom && !mixStartersWithUploads ? 0 : BLUFF_STARTER_CARDS.length} card
              starter ({activeDeck.length} totali)
            </span>
            {hasEnoughCustom && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer bg-[#111915] px-2.5 py-1 rounded border border-[#d4c5a3]/40">
                <input
                  type="checkbox"
                  checked={mixStartersWithUploads}
                  onChange={(e) => setMixStartersWithUploads(e.target.checked)}
                />
                <span>Mescola anche le {BLUFF_STARTER_CARDS.length} card starter</span>
              </label>
            )}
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
              INIZIA I BLUFF ({roundsTotal} {roundsTotal === 1 ? 'GIRO' : 'GIRI'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 1: SEGRETO SUL TELEFONO DEL NARRATORE
  // =========================================================================
  if (stage === 'secret_choice') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-10 text-center">
          <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-3">
            GIRO {roundNum}/{roundsTotal} &bull; STEP 1 DI 4 &bull; SEGRETO SUL TELEFONO
          </div>

          <div
            className="inline-block px-4 py-1 rounded-lg border-2 border-[#1a1714] font-pub-label font-bold text-lg uppercase text-[#f3e9d2] mb-3"
            style={{ backgroundColor: currentTeam?.color }}
          >
            {currentTeam?.name}
          </div>

          <h2 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-none mb-4">
            Tocca a {narrator.nickname}!
          </h2>

          {/* Busta sigillata vintage */}
          <div className="max-w-lg mx-auto rounded-2xl bg-[#1b2420] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print p-6 mb-6">
            <EyeOff className="w-14 h-14 text-[#d97706] mx-auto mb-3" />
            <div className="font-pub-label font-bold text-2xl uppercase tracking-wider mb-1">
              IMMAGINE TOP SECRET INVIATA!
            </div>
            <p className="text-sm text-[#d4c5a3]">
              <strong>{narrator.nickname}</strong> sta guardando il meme sul proprio smartphone e
              sta decidendo se dire la <strong>VERITÀ</strong> oppure{' '}
              <strong>SCARTARLA E BLUFFARE</strong>...
            </p>
          </div>

          {narratorNeedsDummyControl && (
            <button
              type="button"
              onClick={handleSimulateDummyNarrator}
              className="btn-print px-7 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2.5"
            >
              <Bot className="w-6 h-6" />
              SIMULA SCELTA MANICHINO (VERO / BLUFF)
            </button>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: RACCONTO DAL VIVO (30 SECONDI)
  // =========================================================================
  if (stage === 'describing') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-10 text-center">
          <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-3">
            GIRO {roundNum}/{roundsTotal} &bull; STEP 2 DI 4 &bull; RACCONTO AL BANCONE
          </div>

          <div
            className={`inline-flex items-center gap-3 px-7 py-3 rounded-2xl border-[3px] border-[#1a1714] shadow-print font-pub-mono font-bold text-5xl sm:text-6xl mb-5 ${
              secondsLeft <= 8
                ? 'bg-[#c83e2b] text-[#f3e9d2]'
                : 'bg-[#1a1714] text-[#fbbf24]'
            }`}
          >
            <Clock className="w-10 h-10" />
            <span>{String(secondsLeft).padStart(2, '0')}s</span>
          </div>

          <h2 className="font-pub-title font-black text-3xl sm:text-5xl text-[#1a1714] leading-tight mb-3">
            {narrator.nickname} sta descrivendo la sua immagine...
          </h2>

          <div className="inline-flex items-center gap-2 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] px-5 py-3 text-base sm:text-lg font-bold text-[#1a1714] mb-7">
            <MessageSquare className="w-5 h-5 text-[#c83e2b] shrink-0" />
            Ascoltate con attenzione e fate <strong>1 domanda</strong> per metterlo in difficoltà!
          </div>

          <div>
            <button
              type="button"
              onClick={startVotingStage}
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Vote className="w-7 h-7" />
              VAI AL VOTO
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 3: VOTO DELLE ALTRE SQUADRE (15 SECONDI)
  // =========================================================================
  if (stage === 'voting') {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-9 text-center">
          <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-3">
            GIRO {roundNum}/{roundsTotal} &bull; STEP 3 DI 4 &bull; VOTATE DAI TELEFONI!
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 mb-5">
            <div
              className={`inline-flex items-center gap-2.5 px-6 py-2.5 rounded-xl border-[3px] border-[#1a1714] shadow-print-sm font-pub-mono font-bold text-4xl ${
                secondsLeft <= 5
                  ? 'bg-[#c83e2b] text-[#f3e9d2]'
                  : 'bg-[#1a1714] text-[#fbbf24]'
              }`}
            >
              <Clock className="w-8 h-8" />
              {String(secondsLeft).padStart(2, '0')}s
            </div>
            <div className="text-left">
              <h2 className="font-pub-title font-black text-3xl sm:text-4xl text-[#1a1714] leading-tight">
                {narrator.nickname} dice il VERO o sta BLUFFANDO?
              </h2>
              <p className="font-pub-mono text-xs text-[#7c5a37]">
                1 voto per squadra avversaria: il primo membro che tocca blocca il voto!
              </p>
            </div>
          </div>

          {/* Stato voti delle squadre avversarie */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-3xl mx-auto mb-6">
            {opponentTeams.map((t) => {
              const hasVoted = Boolean(currentVotes[t.id]);
              return (
                <div
                  key={t.id}
                  className={`rounded-xl border-[3px] border-[#1a1714] p-4 transition ${
                    hasVoted
                      ? 'bg-[#2f6f46] text-[#f3e9d2]'
                      : 'bg-[#ebe0c5] text-[#1a1714]'
                  }`}
                >
                  <div className="font-pub-title font-black text-xl truncate">{t.name}</div>
                  <div className="font-pub-mono text-xs font-bold uppercase mt-1.5 inline-flex items-center gap-1.5">
                    {hasVoted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        VOTO BLOCCATO!
                      </>
                    ) : (
                      'IN ATTESA DI VOTO...'
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {dummyOpponentsPendingVote.length > 0 && (
              <button
                type="button"
                onClick={handleSimulateDummyVotes}
                className="btn-print px-6 py-3.5 rounded-xl bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-lg font-bold inline-flex items-center gap-2"
              >
                <Bot className="w-5 h-5 text-[#c83e2b]" />
                Simula Voti Manichini ({dummyOpponentsPendingVote.length})
              </button>
            )}

            <button
              type="button"
              onClick={lockVotesAndShowChoices}
              className="btn-print px-8 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2"
            >
              CHIUDI VOTAZIONI ({votedCount}/{opponentTeams.length})
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 4A: MOSTRA TUTTI I VOTI PRIMA DI SVELARE LA VERITÀ
  // =========================================================================
  if (stage === 'votes_locked') {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-9 text-center">
          <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-2">
            GIRO {roundNum}/{roundsTotal} &bull; VOTI REGISTRATI AL BANCONE
          </div>

          <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-tight mb-2">
            Ecco cosa hanno votato le squadre!
          </h2>
          <p className="text-sm sm:text-base font-semibold text-[#1a1714]/75 mb-6">
            Su <strong>{narrator.nickname}</strong> ({currentTeam?.name}) il verdetto del tavolo è:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto mb-8">
            {opponentTeams.map((t) => {
              const vObj = lockedVotes[t.id];
              const vote = vObj?.vote;
              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-[#ebe0c5] border-[3px] border-[#1a1714] shadow-print-sm p-5 flex flex-col items-center gap-2.5"
                  style={{ borderTopWidth: '8px', borderTopColor: t.color }}
                >
                  <div className="font-pub-title font-black text-2xl text-[#1a1714]">
                    {t.name}
                  </div>
                  {vote === 'truth' ? (
                    <span className="vintage-stamp bg-[#2f6f46] text-[#f3e9d2] px-4 py-1 text-lg">
                      ✅ VERO
                    </span>
                  ) : vote === 'bluff' ? (
                    <span className="vintage-stamp bg-[#c83e2b] text-[#f3e9d2] px-4 py-1 text-lg">
                      😈 BLUFF
                    </span>
                  ) : (
                    <span className="font-pub-mono text-xs font-bold px-3 py-1 rounded bg-[#1a1714]/15 text-[#1a1714]/70">
                      NESSUN VOTO
                    </span>
                  )}
                  {vObj?.by && (
                    <span className="font-pub-mono text-[11px] text-[#7c5a37]">
                      bloccato da {vObj.by}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={revealTruthAndScore}
            className="btn-print px-10 py-5 rounded-xl bg-[#c83e2b] hover:bg-[#ad3221] text-[#f3e9d2] text-3xl sm:text-4xl font-bold inline-flex items-center gap-3"
          >
            <Sparkles className="w-8 h-8 text-[#fbbf24]" />
            SVELA LA VERITÀ!
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 4B: GRAN REVEAL SUL PROIETTORE + PUNTEGGI ROUND
  // =========================================================================
  if (stage === 'reveal' && revealSummary) {
    const card = getBluffCardById(revealSummary.cardId);
    const wasTruth = revealSummary.narratorChoice === 'truth';
    const isLastTurn = roundNum >= roundsTotal && teamIdx + 1 >= teams.length;
    const scoreboard = buildScoreboard(scores);

    return (
      <div className="max-w-[1440px] mx-auto px-4 py-4">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8">
          {/* Intestazione Timbro Gigante */}
          <div className="text-center mb-6">
            <span
              className={`vintage-stamp px-6 py-2 text-2xl sm:text-4xl bg-[#f3e9d2] ${
                wasTruth ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
              }`}
            >
              {wasTruth ? '✅ ERA TUTTO VERO!' : '😈 ERA UN BLUFF!'}
            </span>

            {revealSummary.caughtByEveryone && (
              <div className="mt-4 inline-flex items-center gap-2.5 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print-sm px-5 py-2.5 font-pub-mono text-sm sm:text-base font-bold">
                <GlassWater className="w-5 h-5 text-[#fbbf24] shrink-0" />
                {revealSummary.narratorName} sgamato da tutti: ½ shot / 1 sorso!
              </div>
            )}
          </div>

          {/* Layout Immagine: Full-Screen se VERO, oppure Timbro + Riquadro Scartata se BLUFF */}
          {wasTruth ? (
            <div className="max-w-3xl mx-auto mb-6">
              <div className="rounded-2xl border-[4px] border-[#1a1714] shadow-print-lg overflow-hidden bg-[#1a1714]">
                {card && (
                  <img
                    src={card.src}
                    alt={card.title}
                    className="w-full max-h-[500px] object-contain mx-auto bg-[#111915]"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center max-w-5xl mx-auto mb-6">
              <div className="lg:col-span-6 rounded-2xl bg-[#1b2420] text-[#f3e9d2] border-[4px] border-[#c83e2b] shadow-print p-6 text-center">
                <div className="font-pub-title font-black text-4xl sm:text-5xl text-[#fbbf24] leading-tight mb-2">
                  Se l&apos;è inventata tutta!
                </div>
                <p className="text-base text-[#d4c5a3]">
                  <strong>{revealSummary.narratorName}</strong> ha scartato l&apos;immagine e ha
                  bluffato con faccia di bronzo — fregando{' '}
                  <strong className="text-[#fbbf24]">
                    {revealSummary.fooledCount} su {opponentTeams.length}
                  </strong>{' '}
                  squadre!
                </p>
              </div>

              <div className="lg:col-span-6 rounded-2xl bg-[#ebe0c5] border-[3px] border-[#1a1714] shadow-print p-4">
                <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-2 text-center">
                  L&apos;immagine che aveva davvero scartato era questa:
                </div>
                <div className="rounded-xl border-2 border-[#1a1714] overflow-hidden bg-[#111915]">
                  {card && (
                    <img
                      src={card.src}
                      alt={card.title}
                      className="w-full max-h-[300px] object-contain mx-auto"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Riepilogo Punti del Round + Classifica */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start mb-6">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                Punti assegnati in questo turno:
              </div>

              {/* Narratore */}
              <div
                className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] px-4 py-3 flex items-center justify-between gap-3"
                style={{ borderLeftWidth: '8px', borderLeftColor: revealSummary.narratorTeamColor }}
              >
                <div>
                  <div className="font-pub-title font-black text-xl text-[#1a1714]">
                    {revealSummary.narratorTeamName} (Narratore: {revealSummary.narratorName})
                  </div>
                  <div className="font-pub-mono text-xs text-[#7c5a37]">
                    {revealSummary.fooledCount > 0
                      ? `Ha fregato ${revealSummary.fooledCount} ${revealSummary.fooledCount === 1 ? 'squadra' : 'squadre'}!`
                      : 'Nessuna squadra fregata in questo turno.'}
                  </div>
                </div>
                <span
                  className={`font-pub-mono font-bold text-xl ${
                    revealSummary.narratorGained > 0 ? 'text-[#2f6f46]' : 'text-[#1a1714]/50'
                  }`}
                >
                  +{revealSummary.narratorGained} pt
                </span>
              </div>

              {/* Avversarie */}
              {revealSummary.teamBreakdowns.map((b) => (
                <div
                  key={b.teamId}
                  className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] px-4 py-2.5 flex items-center justify-between gap-3"
                  style={{ borderLeftWidth: '8px', borderLeftColor: b.teamColor }}
                >
                  <div className="flex items-center gap-2.5">
                    {b.guessedRight ? (
                      <CheckCircle2 className="w-5 h-5 text-[#2f6f46] shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#c83e2b] shrink-0" />
                    )}
                    <div>
                      <div className="font-pub-title font-bold text-lg text-[#1a1714]">
                        {b.teamName}
                      </div>
                      <div className="font-pub-mono text-xs text-[#7c5a37]">
                        Votato:{' '}
                        <strong>
                          {b.vote === 'truth'
                            ? 'VERO'
                            : b.vote === 'bluff'
                              ? 'BLUFF'
                              : 'NON VOTATO'}
                        </strong>
                        {b.guessedRight ? ' — INDOVINATO!' : ' — FREGATI!'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-pub-mono font-bold text-lg ${
                      b.gained > 0 ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
                    }`}
                  >
                    +{b.gained} pt
                  </span>
                </div>
              ))}
            </div>

            {/* Classifica Live */}
            <div className="lg:col-span-5 board-panel rounded-xl p-4">
              <div className="flex items-center gap-2 font-pub-title font-bold text-xl text-[#f3e9d2] mb-3">
                <Trophy className="w-5 h-5 text-[#d97706]" />
                Classifica Bluff
              </div>
              <div className="space-y-2">
                {scoreboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-lg bg-[#111915] border-2 px-3.5 py-2.5 flex items-center justify-between"
                    style={{ borderColor: row.color }}
                  >
                    <span className="font-pub-title font-bold text-lg text-[#f3e9d2]">
                      {idx + 1}° {row.name}
                    </span>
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
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-3"
            >
              {isLastTurn ? 'VAI AL PODIO FINALE' : 'PROSSIMO TURNO'}
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
