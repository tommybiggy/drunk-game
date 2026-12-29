import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  Play,
  ArrowRight,
  Clock,
  Zap,
  Snowflake,
  Wine,
  Sparkles,
  AlertTriangle,
  Bot,
  CheckCircle2,
} from 'lucide-react';
import kahootData from '../../data/kahoot.json';
import { drawMultipleUnique } from '../../utils/deckManager';
import { setGameState, submitGameAction } from '../../firebase/roomService';
import { playUrgentTick, playBuzzer, playReveal, playSabotage } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const QUESTION_SECONDS = 20;
const POWER_WINDOW_SECONDS = 10;

export const SUPERPOWERS = {
  freeze: {
    id: 'freeze',
    name: 'FREEZE',
    short: 'Congela 7s un avversario',
    needsTarget: true,
    color: '#1e6f68',
  },
  drunk: {
    id: 'drunk',
    name: 'TASTI UBRIACHI',
    short: 'Rimescola i tasti ogni 1.8s',
    needsTarget: true,
    color: '#8b2942',
  },
  tax: {
    id: 'tax',
    name: 'TASSA AL BANCONE',
    short: 'Avversario beve 1 shot / 2 sorsi',
    needsTarget: true,
    color: '#c83e2b',
  },
  double: {
    id: 'double',
    name: 'RADDOPPIA (x2)',
    short: 'La tua prossima risposta vale x2',
    needsTarget: false,
    color: '#d97706',
  },
};

const POWER_KEYS = Object.keys(SUPERPOWERS);

function pickRandomPower() {
  const key = POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)];
  return SUPERPOWERS[key];
}

/**
 * Motore procedurale "Anomalie Infami":
 * altera al volo una risposta sbagliata con una delle 3 anomalie.
 */
function mutateWrongOption(originalText) {
  const mode = Math.floor(Math.random() * 3); // 0: *, 1: typo, 2: MAIUSCOLO o §

  if (mode === 0) {
    return {
      text: `${originalText}*`,
      hint: 'Asterisco sospetto (*) in coda',
    };
  }

  if (mode === 1) {
    // Raddoppia una lettera al centro di una parola >= 4 lettere
    const words = originalText.split(' ');
    const candidateIdx = words.findIndex((w) => /[a-zA-Zàèéìòù]{4,}/.test(w));
    if (candidateIdx !== -1) {
      const w = words[candidateIdx];
      const mid = Math.floor(w.length / 2);
      words[candidateIdx] = `${w.slice(0, mid)}${w[mid]}${w.slice(mid)}`;
      return {
        text: words.join(' '),
        hint: `Errore di battitura ("${words[candidateIdx]}")`,
      };
    }
    return {
      text: `${originalText}*`,
      hint: 'Asterisco sospetto (*) in coda',
    };
  }

  // Mode 2: trasforma una parola >= 3 lettere in MAIUSCOLO, oppure inserisce §
  const words = originalText.split(' ');
  const capCandidates = words
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => /[a-zàèéìòù]{3,}/.test(w));

  if (capCandidates.length > 0 && Math.random() < 0.65) {
    const picked = capCandidates[Math.floor(Math.random() * capCandidates.length)];
    words[picked.i] = picked.w.toUpperCase();
    return {
      text: words.join(' '),
      hint: `Parola in MAIUSCOLO ("${words[picked.i]}")`,
    };
  }

  return {
    text: `${originalText} §`,
    hint: 'Simbolo sospetto (§)',
  };
}

/**
 * Prepara il pacchetto di domande con Anomalie Infami (~50%) e Domande al Contrario (Fase 2-3).
 */
function buildQuestionDeck(count, phase) {
  const rawQuestions = drawMultipleUnique('kahoot', kahootData, count);

  // In Fase 2 e 3, scegliamo 1–2 domande al contrario (senza anomalie su quelle)
  const invertedIndices = new Set();
  if (phase >= 2 && rawQuestions.length >= 3) {
    const numInverted = rawQuestions.length <= 4 ? 1 : 2;
    const pool = rawQuestions.map((_, i) => i).filter((i) => i > 0); // evita la 1ª domanda
    for (let k = 0; k < numInverted && pool.length > 0; k += 1) {
      const pickPos = Math.floor(Math.random() * pool.length);
      invertedIndices.add(pool[pickPos]);
      pool.splice(pickPos, 1);
    }
  }

  return rawQuestions.map((q, idx) => {
    const isInverted = invertedIndices.has(idx);
    const displayOptions = [...q.options];
    let anomalyIndex = null;
    let anomalyHint = null;

    if (!isInverted && Math.random() < 0.5) {
      const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
      anomalyIndex = wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
      const mutated = mutateWrongOption(displayOptions[anomalyIndex]);
      displayOptions[anomalyIndex] = mutated.text;
      anomalyHint = mutated.hint;
    }

    return {
      ...q,
      displayOptions,
      isInverted,
      anomalyIndex,
      anomalyHint,
    };
  });
}

export default function KahootHost({
  room,
  roomCode,
  teams = [],
  phase = 1,
  isSandbox = false,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const [questionCount, setQuestionCount] = useState(10);
  const [deck, setDeck] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [stage, setStage] = useState('setup');
  // 'setup' | 'powers' | 'tax_alert' | 'inverted_intro' | 'question' | 'reveal' | 'review'

  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  // Inventario superpoteri per squadra: { [teamId]: ['freeze', ...] }
  const [inventories, setInventories] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: [] }), {})
  );

  // Effetti attivi per la domanda imminente
  const [pendingEffects, setPendingEffects] = useState({
    frozenTeams: [],
    drunkTeams: [],
    doubleTeams: [],
    taxedTeams: [],
  });

  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);
  const [powerSecondsLeft, setPowerSecondsLeft] = useState(POWER_WINDOW_SECONDS);
  const [revealData, setRevealData] = useState(null);

  const questionStartTsRef = useRef(0);
  const revealedForQRef = useRef(-1);

  const currentQ = deck[qIndex] || null;
  const actions = room?.gameActions || {};

  // Risposte ricevute per la domanda corrente
  const currentAnswers = {};
  teams.forEach((t) => {
    const a = actions[`kahoot_ans_q${qIndex}_${t.id}`];
    if (a) currentAnswers[t.id] = a;
  });

  const answeredCount = Object.keys(currentAnswers).length;
  const allTeamsAnswered = teams.length > 0 && answeredCount >= teams.length;

  const dummyTeamsPendingAnswer = teams.filter((t) => {
    const hasReal = (t.players || []).some((p) => !p.isDummy);
    return (t.isDummy || !hasReal) && !currentAnswers[t.id];
  });

  // Helper sync stato su Firebase
  const pushState = async (payload) => {
    const scoreboard = teams
      .map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        points: (payload.scoresOverride || scores)[t.id] || 0,
      }))
      .sort((a, b) => b.points - a.points);

    await setGameState(roomCode, {
      gameId: 'kahoot-infame',
      qIndex: payload.qIndex ?? qIndex,
      totalQuestions: payload.totalQuestions ?? deck.length,
      stage: payload.stage,
      scoreboard,
      inventories: payload.inventoriesOverride || inventories,
      ...payload.extra,
    });
  };

  // Avvia la domanda corrente (prima gestisce eventuale intro DOMANDA AL CONTRARIO)
  const launchQuestionStep = async (targetIdx, activeDeck, effectsObj, curScores, curInv) => {
    const q = activeDeck[targetIdx];
    setQIndex(targetIdx);
    setPendingEffects(effectsObj);
    setRevealData(null);

    // Se c'è una TASSA AL BANCONE attiva, mostra prima l'avviso bevuta!
    if (effectsObj.taxedTeams.length > 0) {
      playSabotage();
      setStage('tax_alert');
      await pushState({
        qIndex: targetIdx,
        totalQuestions: activeDeck.length,
        stage: 'tax_alert',
        scoresOverride: curScores,
        inventoriesOverride: curInv,
        extra: {
          taxedTeamNames: effectsObj.taxedTeams.map(
            (id) => teams.find((t) => t.id === id)?.name || id
          ),
        },
      });
      return;
    }

    await startQuestionOrInvertedIntro(targetIdx, activeDeck, effectsObj, curScores, curInv);
  };

  const startQuestionOrInvertedIntro = async (
    targetIdx,
    activeDeck,
    effectsObj,
    curScores = scores,
    curInv = inventories
  ) => {
    const q = activeDeck[targetIdx];
    if (q.isInverted) {
      setStage('inverted_intro');
      await pushState({
        qIndex: targetIdx,
        totalQuestions: activeDeck.length,
        stage: 'inverted_intro',
        scoresOverride: curScores,
        inventoriesOverride: curInv,
        extra: { isInverted: true },
      });
      setTimeout(() => {
        openQuestionNow(targetIdx, activeDeck, effectsObj, curScores, curInv);
      }, 3000);
    } else {
      await openQuestionNow(targetIdx, activeDeck, effectsObj, curScores, curInv);
    }
  };

  const openQuestionNow = async (
    targetIdx,
    activeDeck,
    effectsObj,
    curScores = scores,
    curInv = inventories
  ) => {
    const q = activeDeck[targetIdx];
    const startTs = Date.now();
    questionStartTsRef.current = startTs;
    setSecondsLeft(QUESTION_SECONDS);
    setStage('question');

    await pushState({
      qIndex: targetIdx,
      totalQuestions: activeDeck.length,
      stage: 'question',
      scoresOverride: curScores,
      inventoriesOverride: curInv,
      extra: {
        category: q.category,
        question: q.question,
        options: q.displayOptions,
        isInverted: q.isInverted,
        startedAt: startTs,
        durationSec: QUESTION_SECONDS,
        effects: effectsObj,
      },
    });
  };

  const handleStartKahoot = async () => {
    const built = buildQuestionDeck(questionCount, phase);
    const freshScores = teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {});
    const freshInv = teams.reduce((acc, t) => ({ ...acc, [t.id]: [] }), {});
    const emptyEffects = {
      frozenTeams: [],
      drunkTeams: [],
      doubleTeams: [],
      taxedTeams: [],
    };
    setDeck(built);
    setScores(freshScores);
    setInventories(freshInv);
    revealedForQRef.current = -1;

    await launchQuestionStep(0, built, emptyEffects, freshScores, freshInv);
  };

  // Calcolo punteggi + anomalie al termine della domanda
  const closeAndRevealQuestion = async () => {
    if (revealedForQRef.current === qIndex || !currentQ) return;
    revealedForQRef.current = qIndex;

    const nextScores = { ...scores };
    const nextInv = Object.keys(inventories).reduce(
      (acc, k) => ({ ...acc, [k]: [...inventories[k]] }),
      {}
    );

    const teamResults = [];
    const anomalyFinders = [];

    teams.forEach((t) => {
      const ans = currentAnswers[t.id];
      const hasDouble = pendingEffects.doubleTeams.includes(t.id);

      if (!ans) {
        teamResults.push({
          team: t,
          optionIndex: null,
          gained: 0,
          status: 'timeout',
          nickname: null,
        });
        return;
      }

      const picked = Number(ans.optionIndex);

      // Caso 1: Anomalia trovata! (0 pt ma ruba 1 superpotere casuale)
      if (currentQ.anomalyIndex !== null && picked === currentQ.anomalyIndex) {
        const wonPower = pickRandomPower();
        nextInv[t.id] = [...(nextInv[t.id] || []), wonPower.id];
        anomalyFinders.push({
          teamId: t.id,
          teamName: t.name,
          powerName: wonPower.name,
        });
        teamResults.push({
          team: t,
          optionIndex: picked,
          gained: 0,
          status: 'anomaly',
          wonPower: wonPower.name,
          nickname: ans.nickname,
        });
        return;
      }

      // Caso 2: Verifica risposta giusta (normale vs DOMANDA AL CONTRARIO)
      const isRight = currentQ.isInverted
        ? picked !== currentQ.correctIndex
        : picked === currentQ.correctIndex;

      if (isRight) {
        const elapsedMs = Math.max(
          0,
          Math.min(QUESTION_SECONDS * 1000, (ans.timestamp || Date.now()) - questionStartTsRef.current)
        );
        const remainingRatio = 1 - elapsedMs / (QUESTION_SECONDS * 1000);
        const basePoints = 500 + Math.round(remainingRatio * 500);
        const total = hasDouble ? basePoints * 2 : basePoints;
        nextScores[t.id] = (nextScores[t.id] || 0) + total;

        teamResults.push({
          team: t,
          optionIndex: picked,
          gained: total,
          doubled: hasDouble,
          status: 'correct',
          nickname: ans.nickname,
        });
      } else {
        teamResults.push({
          team: t,
          optionIndex: picked,
          gained: 0,
          status: 'wrong',
          nickname: ans.nickname,
        });
      }
    });

    const summaryObj = {
      correctIndex: currentQ.correctIndex,
      correctText: currentQ.options[currentQ.correctIndex],
      isInverted: currentQ.isInverted,
      anomalyIndex: currentQ.anomalyIndex,
      anomalyText:
        currentQ.anomalyIndex !== null
          ? currentQ.displayOptions[currentQ.anomalyIndex]
          : null,
      anomalyHint: currentQ.anomalyHint,
      anomalyFinders,
      teamResults,
    };

    setScores(nextScores);
    setInventories(nextInv);
    setRevealData(summaryObj);
    setStage('reveal');
    if (anomalyFinders.length > 0) {
      playSabotage();
    } else {
      playReveal();
    }

    await pushState({
      qIndex,
      totalQuestions: deck.length,
      stage: 'reveal',
      scoresOverride: nextScores,
      inventoriesOverride: nextInv,
      extra: {
        reveal: {
          correctIndex: summaryObj.correctIndex,
          correctText: summaryObj.correctText,
          isInverted: summaryObj.isInverted,
          anomalyIndex: summaryObj.anomalyIndex,
          anomalyFinders: summaryObj.anomalyFinders,
          teamResults: teamResults.map((r) => ({
            teamId: r.team.id,
            status: r.status,
            gained: r.gained,
            wonPower: r.wonPower || null,
          })),
        },
      },
    });
  };

  // Timer 20s domanda (chiude subito se tutte le squadre hanno risposto!)
  useEffect(() => {
    if (stage !== 'question') return undefined;
    if (allTeamsAnswered || secondsLeft <= 0) {
      if (secondsLeft <= 0 && !allTeamsAnswered) playBuzzer();
      closeAndRevealQuestion();
      return undefined;
    }
    if (secondsLeft <= 5) {
      playUrgentTick();
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [stage, secondsLeft, allTeamsAnswered]);

  // Passaggio alla domanda successiva (o apertura Finestra Superpoteri di 10s)
  const handleProceedAfterReveal = async () => {
    const nextIdx = qIndex + 1;
    if (nextIdx >= deck.length) {
      await pushState({
        qIndex,
        totalQuestions: deck.length,
        stage: 'review',
      });
      setStage('review');
      return;
    }

    const anyoneHasPower = Object.values(inventories).some((arr) => arr && arr.length > 0);
    if (anyoneHasPower) {
      setPowerSecondsLeft(POWER_WINDOW_SECONDS);
      setStage('powers');
      await pushState({
        qIndex: nextIdx,
        totalQuestions: deck.length,
        stage: 'powers',
        extra: {
          powerWindowForQ: nextIdx,
          durationSec: POWER_WINDOW_SECONDS,
        },
      });
    } else {
      await launchQuestionStep(
        nextIdx,
        deck,
        { frozenTeams: [], drunkTeams: [], doubleTeams: [], taxedTeams: [] },
        scores,
        inventories
      );
    }
  };

  // Raccoglie i superpoteri attivati nella Finestra Superpoteri e lancia la prossima domanda
  const finalizePowerWindow = async () => {
    const nextIdx = qIndex + 1;
    const nextInv = Object.keys(inventories).reduce(
      (acc, k) => ({ ...acc, [k]: [...inventories[k]] }),
      {}
    );

    const effectsObj = {
      frozenTeams: [],
      drunkTeams: [],
      doubleTeams: [],
      taxedTeams: [],
    };

    teams.forEach((t) => {
      const act = actions[`kahoot_power_q${nextIdx}_${t.id}`];
      if (!act || act.choice !== 'use') return;
      const list = nextInv[t.id] || [];
      const powerPos = list.indexOf(act.powerId);
      if (powerPos === -1) return;

      // Consuma il superpotere dall'inventario
      list.splice(powerPos, 1);
      nextInv[t.id] = list;

      if (act.powerId === 'double') {
        if (!effectsObj.doubleTeams.includes(t.id)) effectsObj.doubleTeams.push(t.id);
      } else if (act.targetTeamId && act.targetTeamId !== t.id) {
        if (act.powerId === 'freeze' && !effectsObj.frozenTeams.includes(act.targetTeamId)) {
          effectsObj.frozenTeams.push(act.targetTeamId);
        } else if (act.powerId === 'drunk' && !effectsObj.drunkTeams.includes(act.targetTeamId)) {
          effectsObj.drunkTeams.push(act.targetTeamId);
        } else if (act.powerId === 'tax' && !effectsObj.taxedTeams.includes(act.targetTeamId)) {
          effectsObj.taxedTeams.push(act.targetTeamId);
        }
      }
    });

    setInventories(nextInv);
    await launchQuestionStep(nextIdx, deck, effectsObj, scores, nextInv);
  };

  // Timer 10s Finestra Superpoteri
  useEffect(() => {
    if (stage !== 'powers') return undefined;
    const nextIdx = qIndex + 1;
    const teamsWithPowers = teams.filter((t) => (inventories[t.id] || []).length > 0);
    const allPowerDecided =
      teamsWithPowers.length > 0 &&
      teamsWithPowers.every((t) => Boolean(actions[`kahoot_power_q${nextIdx}_${t.id}`]));

    if (powerSecondsLeft <= 0 || allPowerDecided) {
      finalizePowerWindow();
      return undefined;
    }

    const id = setTimeout(() => setPowerSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [stage, powerSecondsLeft, actions]);

  // Simula risposte per le Squadre Manichino
  const handleSimulateDummyAnswers = async () => {
    if (stage !== 'question' || !currentQ) return;
    await Promise.all(
      dummyTeamsPendingAnswer.map((t) => {
        const randomOption = Math.floor(Math.random() * 4);
        return submitGameAction(roomCode, `kahoot_ans_q${qIndex}_${t.id}`, {
          teamId: t.id,
          optionIndex: randomOption,
          playerId: `bot_${t.id}`,
          nickname: `${t.name} (Bot)`,
          timestamp: Date.now(),
        });
      })
    );
  };

  // =========================================================================
  // PODIO FINALE (con isLongGame = true: 35 / 20 / 10 / 0)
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
        title="Podio — Kahoot Infame"
        subtitle={`Sfida Lunga completata (${deck.length} domande) — Punteggi maggiorati!`}
        rankedEntries={rankedEntries}
        isLongGame
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SETUP PRE-AVVIO (con selettore 4 / 10 domande in Modalità Prova)
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-9 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Brain className="w-3.5 h-3.5" />
              CON TELEFONO &bull; KAHOOT INFAME
            </span>
            <span className="font-pub-mono text-xs font-bold uppercase px-2.5 py-1 rounded bg-[#d97706] text-[#1a1714] border border-[#1a1714]">
              SFIDA LUNGA (35 / 20 / 10 / 0 cl)
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-3">
            Kahoot Infame
          </h1>
          <p className="text-base text-[#1a1714]/80 max-w-2xl mx-auto mb-6">
            Cultura generale a velocità folle (20s a domanda). Il <strong>primo tocco</strong> di un
            membro blocca la risposta per tutta la squadra. Occhio alle{' '}
            <strong>Anomalie Infami</strong> nascoste nelle risposte sbagliate: se le clicchi rubi un{' '}
            <strong>Superpotere</strong>!
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-left">
            {Object.values(SUPERPOWERS).map((pw) => (
              <div
                key={pw.id}
                className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3"
                style={{ borderTopWidth: '6px', borderTopColor: pw.color }}
              >
                <div className="font-pub-mono text-xs font-bold text-[#1a1714]">{pw.name}</div>
                <p className="text-[11px] font-medium text-[#1a1714]/75 mt-0.5">{pw.short}</p>
              </div>
            ))}
          </div>

          {phase >= 2 && (
            <div className="mb-6 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-2.5 inline-flex items-center gap-2 font-pub-mono text-xs font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              FASE {phase} ATTIVA: include il twist &quot;DOMANDA AL CONTRARIO&quot;!
            </div>
          )}

          {isSandbox && (
            <div className="mb-6 flex justify-center">
              <div className="inline-flex items-center gap-2 bg-[#ebe0c5] p-1.5 rounded-xl border-2 border-[#1a1714]">
                <span className="font-pub-mono text-xs font-bold uppercase px-2 text-[#7c5a37]">
                  Test Sandbox:
                </span>
                {[4, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`px-4 py-1.5 rounded-lg font-pub-label text-sm font-bold uppercase border-2 ${
                      questionCount === n
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                        : 'bg-[#f3e9d2] text-[#1a1714] border-transparent'
                    }`}
                  >
                    {n} Domande
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={handleStartKahoot}
              className="btn-print px-10 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-8 h-8 fill-current" />
              AVVIA QUIZ ({questionCount} DOMANDE)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FINESTRA SUPERPOTERI (10 SECONDI)
  // =========================================================================
  if (stage === 'powers') {
    const nextIdx = qIndex + 1;
    const teamsWithPowers = teams.filter((t) => (inventories[t.id] || []).length > 0);

    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#8b2942] bg-[#f3e9d2] px-4 py-1 text-sm">
              <Zap className="w-4 h-4" />
              FINESTRA SUPERPOTERI
            </span>
          </div>

          <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] mb-2">
            Usate i Superpoteri dai Telefoni!
          </h2>
          <p className="text-sm sm:text-base text-[#1a1714]/75 mb-5">
            Le squadre con un potere in inventario possono attivarlo adesso prima della domanda{' '}
            <strong>#{nextIdx + 1}</strong>.
          </p>

          <div className="inline-flex items-center gap-3 px-7 py-3 rounded-xl bg-[#1a1714] text-[#d97706] font-pub-mono font-bold text-5xl mb-6">
            <Clock className="w-9 h-9" />
            {powerSecondsLeft}s
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 text-left">
            {teamsWithPowers.map((t) => {
              const decision = actions[`kahoot_power_q${nextIdx}_${t.id}`];
              return (
                <div
                  key={t.id}
                  className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 flex items-center justify-between gap-2"
                  style={{ borderLeftWidth: '8px', borderLeftColor: t.color }}
                >
                  <div>
                    <div className="font-pub-title font-black text-xl text-[#1a1714]">
                      {t.name}
                    </div>
                    <div className="font-pub-mono text-xs text-[#7c5a37]">
                      Poteri:{' '}
                      {(inventories[t.id] || [])
                        .map((id) => SUPERPOWERS[id]?.name || id)
                        .join(', ')}
                    </div>
                  </div>
                  <span
                    className={`font-pub-mono text-xs font-bold px-2.5 py-1 rounded ${
                      decision
                        ? 'bg-[#2f6f46] text-[#f3e9d2]'
                        : 'bg-[#1a1714] text-[#d97706]'
                    }`}
                  >
                    {decision
                      ? decision.choice === 'use'
                        ? 'ATTIVATO!'
                        : 'TENUTO'
                      : 'DECIDENDO...'}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={finalizePowerWindow}
            className="btn-print px-7 py-3 rounded-xl bg-[#1b2420] text-[#f3e9d2] text-lg font-bold inline-flex items-center gap-2"
          >
            Procedi Subito alla Domanda #{nextIdx + 1}
            <ArrowRight className="w-5 h-5 text-[#d97706]" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AVVISO TASSA AL BANCONE PRIMA DELLA DOMANDA
  // =========================================================================
  if (stage === 'tax_alert') {
    const taxedNames = pendingEffects.taxedTeams.map(
      (id) => teams.find((t) => t.id === id)?.name || id
    );
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="paper-card coaster-frame rounded-2xl p-8 text-center border-[#c83e2b]">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#c83e2b] text-[#f3e9d2] border-[3px] border-[#1a1714] flex items-center justify-center mb-4">
            <Wine className="w-8 h-8" />
          </div>
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-4 py-1 text-sm">
            SUPERPOTERE: TASSA AL BANCONE!
          </span>
          <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] mt-4 mb-3">
            {taxedNames.join(' & ')}
          </h2>
          <p className="text-xl font-bold text-[#c83e2b] mb-6">
            Beve 1 shot / 2 sorsi (a scelta della squadra) prima della domanda #{qIndex + 1}!
          </p>
          <button
            type="button"
            onClick={() =>
              startQuestionOrInvertedIntro(qIndex, deck, {
                ...pendingEffects,
                taxedTeams: [],
              })
            }
            className="btn-print px-9 py-4 rounded-xl bg-[#d97706] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-6 h-6" />
            BEVUTO! AVVIA DOMANDA #{qIndex + 1}
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // INTRO LAMPEGGIANTE "DOMANDA AL CONTRARIO" (3s)
  // =========================================================================
  if (stage === 'inverted_intro') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="paper-card coaster-frame rounded-2xl p-10 text-center bg-[#c83e2b] text-[#f3e9d2] border-[#1a1714]">
          <AlertTriangle className="w-20 h-20 mx-auto mb-4 text-[#f3e9d2] animate-bounce" />
          <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-5 py-1.5 text-xl sm:text-2xl animate-pulse">
            ⚠️ DOMANDA AL CONTRARIO!
          </span>
          <h2 className="font-pub-title font-black text-4xl sm:text-6xl mt-5 leading-tight">
            Clicca una risposta SBAGLIATA!
          </h2>
          <p className="font-pub-mono text-sm uppercase mt-3 text-[#f3e9d2]/90">
            In questo turno la risposta giusta vale 0 punti — fai punti scegliendo una delle 3 sbagliate!
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DOMANDA ATTIVA & REVEAL INTERMEDIO
  // =========================================================================
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
  const OPTION_COLORS = ['#c83e2b', '#1e6f68', '#d97706', '#2b4c7e'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Domanda & Opzioni (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-6 sm:p-7">
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-pub-mono text-xs font-bold px-3 py-1 rounded bg-[#1a1714] text-[#f3e9d2]">
                DOMANDA {qIndex + 1} / {deck.length}
              </span>
              <span className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                {currentQ?.category}
              </span>
            </div>

            {stage === 'question' && (
              <div
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl border-2 border-[#1a1714] font-pub-mono font-bold text-2xl ${
                  secondsLeft <= 5
                    ? 'bg-[#c83e2b] text-[#f3e9d2]'
                    : 'bg-[#1a1714] text-[#d97706]'
                }`}
              >
                <Clock className="w-5 h-5" />
                {secondsLeft}s
              </div>
            )}
          </div>

          {/* Avviso persistente DOMANDA AL CONTRARIO */}
          {currentQ?.isInverted && (
            <div className="mb-4 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-2.5 text-center font-pub-label font-bold text-xl uppercase animate-pulse">
              ⚠️ DOMANDA AL CONTRARIO! Clicca una risposta SBAGLIATA!
            </div>
          )}

          {/* Badge effetti attivi in questa domanda */}
          {stage === 'question' &&
            (pendingEffects.frozenTeams.length > 0 ||
              pendingEffects.drunkTeams.length > 0 ||
              pendingEffects.doubleTeams.length > 0) && (
              <div className="mb-4 flex flex-wrap gap-2">
                {pendingEffects.frozenTeams.map((tid) => (
                  <span
                    key={`fr_${tid}`}
                    className="inline-flex items-center gap-1 font-pub-mono text-xs font-bold px-2.5 py-1 rounded bg-[#1e6f68] text-[#f3e9d2]"
                  >
                    <Snowflake className="w-3.5 h-3.5" />
                    FREEZE 7s: {teams.find((t) => t.id === tid)?.name}
                  </span>
                ))}
                {pendingEffects.drunkTeams.map((tid) => (
                  <span
                    key={`dr_${tid}`}
                    className="inline-flex items-center gap-1 font-pub-mono text-xs font-bold px-2.5 py-1 rounded bg-[#8b2942] text-[#f3e9d2]"
                  >
                    <Wine className="w-3.5 h-3.5" />
                    TASTI UBRIACHI: {teams.find((t) => t.id === tid)?.name}
                  </span>
                ))}
                {pendingEffects.doubleTeams.map((tid) => (
                  <span
                    key={`db_${tid}`}
                    className="inline-flex items-center gap-1 font-pub-mono text-xs font-bold px-2.5 py-1 rounded bg-[#d97706] text-[#1a1714]"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    RADDOPPIA x2: {teams.find((t) => t.id === tid)?.name}
                  </span>
                ))}
              </div>
            )}

          {/* Testo domanda */}
          <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] px-6 py-7 mb-5 text-center shadow-print-sm">
            <h2 className="font-pub-title font-black text-2xl sm:text-4xl text-[#f3e9d2] leading-snug">
              {currentQ?.question}
            </h2>
          </div>

          {/* 4 Opzioni di risposta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
            {currentQ?.displayOptions.map((optText, idx) => {
              const isRevealed = stage === 'reveal';
              const isCorrect = idx === currentQ.correctIndex;
              const isAnomaly = idx === currentQ.anomalyIndex;

              let cardClasses = 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]';
              if (isRevealed) {
                if (isCorrect) {
                  cardClasses = 'bg-[#2f6f46] text-[#f3e9d2] border-[#1a1714] shadow-print-sm';
                } else if (isAnomaly) {
                  cardClasses = 'bg-[#6b2152] text-[#f3e9d2] border-[#c99a2e] shadow-print-sm';
                } else {
                  cardClasses = 'bg-[#ebe0c5]/60 text-[#1a1714]/55 border-[#1a1714]/35';
                }
              }

              return (
                <div
                  key={idx}
                  className={`rounded-xl border-[3px] p-4 flex items-center gap-3.5 transition ${cardClasses}`}
                >
                  <span
                    className="w-10 h-10 rounded-lg border-2 border-[#1a1714] font-pub-mono font-bold text-xl flex items-center justify-center text-[#f3e9d2] shrink-0"
                    style={{ backgroundColor: OPTION_COLORS[idx] }}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-lg sm:text-xl leading-snug break-words">
                      {optText}
                    </div>
                    {isRevealed && isAnomaly && (
                      <div className="font-pub-mono text-[11px] font-bold text-[#f3e9d2] mt-1 uppercase">
                        ⚡ ANOMALIA INFAME ({currentQ.anomalyHint})
                      </div>
                    )}
                    {isRevealed && isCorrect && (
                      <div className="font-pub-mono text-[11px] font-bold uppercase mt-1">
                        {currentQ.isInverted ? '✗ Risposta esatta (valeva 0 pt!)' : '✓ Risposta Esatta'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer durante la domanda: stato risposte + tasto manichini */}
          {stage === 'question' && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-dashed border-[#1a1714]/25">
              <div className="flex flex-wrap items-center gap-2">
                {teams.map((t) => {
                  const ans = currentAnswers[t.id];
                  return (
                    <span
                      key={t.id}
                      className={`font-pub-mono text-xs font-bold px-2.5 py-1 rounded border-2 border-[#1a1714] ${
                        ans
                          ? 'bg-[#2f6f46] text-[#f3e9d2]'
                          : 'bg-[#ebe0c5] text-[#1a1714]/65'
                      }`}
                    >
                      {t.name}: {ans ? '✓' : '...'}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {dummyTeamsPendingAnswer.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSimulateDummyAnswers}
                    className="btn-print px-3.5 py-2 rounded-lg bg-[#d97706] text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Bot className="w-4 h-4" />
                    Simula Risposte Manichini
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeAndRevealQuestion}
                  className="px-3 py-2 rounded-lg border border-[#1a1714]/40 bg-[#ebe0c5] font-pub-mono text-xs font-bold text-[#1a1714]"
                >
                  Chiudi Timer Ora
                </button>
              </div>
            </div>
          )}

          {/* Riepilogo Reveal + Avviso Anomalia Trovata */}
          {stage === 'reveal' && revealData && (
            <div className="pt-3 border-t-2 border-dashed border-[#1a1714]/25 space-y-4">
              {revealData.anomalyFinders.length > 0 && (
                <div className="rounded-xl bg-[#6b2152] text-[#f3e9d2] border-[3px] border-[#c99a2e] p-4 text-center shadow-print-sm">
                  <span className="vintage-stamp bg-[#f3e9d2] text-[#6b2152] px-3 py-0.5 text-xs mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    ANOMALIA TROVATA!
                  </span>
                  <div className="font-pub-title font-black text-2xl mt-2">
                    {revealData.anomalyFinders
                      .map((f) => `${f.teamName} ruba ${f.powerName}!`)
                      .join(' • ')}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {revealData.teamResults.map((res) => (
                  <div
                    key={res.team.id}
                    className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    style={{ borderLeftWidth: '6px', borderLeftColor: res.team.color }}
                  >
                    <div>
                      <div className="font-pub-title font-bold text-base text-[#1a1714]">
                        {res.team.name}
                      </div>
                      <div className="font-pub-mono text-[11px] text-[#7c5a37]">
                        {res.nickname ? `Risposta: ${res.nickname}` : 'Nessuna risposta'}
                      </div>
                    </div>
                    <span
                      className={`font-pub-mono text-sm font-bold px-2.5 py-1 rounded ${
                        res.status === 'correct'
                          ? 'bg-[#2f6f46] text-[#f3e9d2]'
                          : res.status === 'anomaly'
                            ? 'bg-[#6b2152] text-[#f3e9d2]'
                            : 'bg-[#c83e2b] text-[#f3e9d2]'
                      }`}
                    >
                      {res.status === 'correct'
                        ? `+${res.gained} pt${res.doubled ? ' (x2)' : ''}`
                        : res.status === 'anomaly'
                          ? `⚡ ${res.wonPower}`
                          : '0 pt'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleProceedAfterReveal}
                  className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
                >
                  {qIndex + 1 < deck.length
                    ? 'PROSSIMA DOMANDA'
                    : 'VAI AL PODIO FINALE'}
                  <ArrowRight className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Classifica Parziale + Inventario Superpoteri a lato (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-5">
          <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
            Classifica Kahoot
          </h3>
          <div className="space-y-2.5">
            {[...teams]
              .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))
              .map((t, idx) => {
                const inv = inventories[t.id] || [];
                return (
                  <div
                    key={t.id}
                    className="rounded-xl p-3.5 border-2 bg-[#111915] border-[#d4c5a3]/35"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-pub-mono text-xs text-[#d4c5a3]">{idx + 1}°</span>
                        <span
                          className="font-pub-title font-bold text-lg"
                          style={{ color: t.color }}
                        >
                          {t.name}
                        </span>
                      </div>
                      <span className="font-pub-mono font-bold text-xl text-[#d97706]">
                        {scores[t.id] || 0} pt
                      </span>
                    </div>
                    {inv.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {inv.map((pid, i) => (
                          <span
                            key={`${pid}_${i}`}
                            className="font-pub-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#6b2152] text-[#f3e9d2] border border-[#c99a2e]"
                          >
                            ⚡ {SUPERPOWERS[pid]?.name || pid}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </aside>
      </div>
    </div>
  );
}
