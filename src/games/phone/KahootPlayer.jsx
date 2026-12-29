import React, { useState, useEffect } from 'react';
import {
  Brain,
  Lock,
  Snowflake,
  Wine,
  Zap,
  AlertTriangle,
  Trophy,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { submitGameAction, submitGameActionIfEmpty } from '../../firebase/roomService';
import { SUPERPOWERS } from './KahootHost';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = ['#c83e2b', '#1e6f68', '#d97706', '#2b4c7e'];

export default function KahootPlayer({ room, roomCode, session, teams = [] }) {
  const gs = room?.gameState;
  const actions = room?.gameActions || {};

  const [freezeLeft, setFreezeLeft] = useState(0);
  const [buttonOrder, setButtonOrder] = useState([0, 1, 2, 3]);
  const [wobbleDir, setWobbleDir] = useState(1);
  const [selectedPowerId, setSelectedPowerId] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const myTeam = teams.find((t) => t.id === session.teamId);
  const qIndex = gs?.qIndex ?? 0;

  const isFrozenTeam = Boolean(gs?.effects?.frozenTeams?.includes(session.teamId));
  const isDrunkTeam = Boolean(gs?.effects?.drunkTeams?.includes(session.teamId));
  const hasDoubleTeam = Boolean(gs?.effects?.doubleTeams?.includes(session.teamId));

  // Timer FREEZE di 7 secondi all'inizio della domanda
  useEffect(() => {
    if (gs?.stage !== 'question' || !isFrozenTeam) {
      setFreezeLeft(0);
      return undefined;
    }
    const updateFreeze = () => {
      const elapsedSec = (Date.now() - (gs.startedAt || Date.now())) / 1000;
      const rem = Math.max(0, Math.ceil(7 - elapsedSec));
      setFreezeLeft(rem);
    };
    updateFreeze();
    const id = setInterval(updateFreeze, 250);
    return () => clearInterval(id);
  }, [gs?.stage, gs?.startedAt, isFrozenTeam, qIndex]);

  // Effetto TASTI UBRIACHI: rimescola posizione ogni 1.8s e oscilla
  useEffect(() => {
    if (gs?.stage !== 'question' || !isDrunkTeam) {
      setButtonOrder([0, 1, 2, 3]);
      return undefined;
    }
    const shuffle = () => {
      setButtonOrder((prev) => {
        const copy = [...prev];
        for (let i = copy.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      });
      setWobbleDir((d) => -d);
    };
    shuffle();
    const id = setInterval(shuffle, 1800);
    return () => clearInterval(id);
  }, [gs?.stage, isDrunkTeam, qIndex]);

  // Reset selezione potere quando si apre una nuova finestra superpoteri
  useEffect(() => {
    if (gs?.stage === 'powers') {
      const myInv = gs.inventories?.[session.teamId] || [];
      setSelectedPowerId(myInv[0] || '');
      const firstEnemy = teams.find((t) => t.id !== session.teamId);
      setSelectedTargetId(firstEnemy?.id || '');
    }
  }, [gs?.stage, gs?.powerWindowForQ, session.teamId]);

  if (!gs || gs.gameId !== 'kahoot-infame') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <Brain className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Kahoot Infame
          </h1>
          <p className="text-sm font-semibold text-[#1a1714]/75">
            Occhi sul proiettore: il barista sta preparando le domande!
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FINESTRA SUPERPOTERI (10s)
  // =========================================================================
  if (gs.stage === 'powers') {
    const myInv = gs.inventories?.[session.teamId] || [];
    const actionKey = `kahoot_power_q${gs.powerWindowForQ}_${session.teamId}`;
    const existingDecision = actions[actionKey];
    const enemyTeams = teams.filter((t) => t.id !== session.teamId);
    const chosenPower = SUPERPOWERS[selectedPowerId] || null;

    const handleSendPower = async (choice) => {
      if (existingDecision || submitting) return;
      setSubmitting(true);
      try {
        await submitGameAction(roomCode, actionKey, {
          choice,
          powerId: choice === 'use' ? selectedPowerId : null,
          targetTeamId:
            choice === 'use' && chosenPower?.needsTarget ? selectedTargetId : null,
          by: session.nickname,
          timestamp: Date.now(),
        });
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 max-w-md mx-auto">
        <div className="w-full paper-card coaster-frame rounded-2xl p-5 text-center">
          <span className="vintage-stamp text-[#6b2152] bg-[#f3e9d2] px-3 py-0.5 text-xs mb-3">
            <Zap className="w-3.5 h-3.5" />
            FINESTRA SUPERPOTERI (10s)
          </span>

          {myInv.length === 0 ? (
            <div className="py-6">
              <h2 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
                Attenzione!
              </h2>
              <p className="text-sm font-semibold text-[#1a1714]/80">
                Un&apos;altra squadra sta decidendo se lanciare un Superpotere... tieniti pronto!
              </p>
            </div>
          ) : existingDecision ? (
            <div className="py-6">
              <CheckCircle2 className="w-12 h-12 text-[#2f6f46] mx-auto mb-2" />
              <h2 className="font-pub-title font-black text-2xl text-[#1a1714]">
                Scelta inviata da {existingDecision.by}!
              </h2>
              <p className="text-sm text-[#1a1714]/75 mt-1">
                {existingDecision.choice === 'use'
                  ? `Superpotere ${SUPERPOWERS[existingDecision.powerId]?.name} attivato!`
                  : 'Superpotere conservato per i prossimi turni.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 mt-3 text-left">
              <div>
                <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-1.5">
                  Scegli il tuo Superpotere:
                </div>
                <div className="space-y-2">
                  {myInv.map((pid, idx) => {
                    const pw = SUPERPOWERS[pid];
                    if (!pw) return null;
                    const active = selectedPowerId === pid;
                    return (
                      <button
                        key={`${pid}_${idx}`}
                        type="button"
                        onClick={() => setSelectedPowerId(pid)}
                        className={`w-full p-3 rounded-xl border-2 text-left transition ${
                          active
                            ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                            : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/50'
                        }`}
                      >
                        <div className="font-pub-mono font-bold text-sm">{pw.name}</div>
                        <div className="text-xs opacity-80">{pw.short}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {chosenPower?.needsTarget && enemyTeams.length > 0 && (
                <div>
                  <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-1.5">
                    Scegli la squadra bersaglio:
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {enemyTeams.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTargetId(t.id)}
                        className={`p-3 rounded-xl border-2 font-pub-title font-bold text-base text-left ${
                          selectedTargetId === t.id
                            ? 'bg-[#c83e2b] text-[#f3e9d2] border-[#1a1714]'
                            : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/50'
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleSendPower('use')}
                  className="btn-print py-3.5 rounded-xl bg-[#d97706] text-[#1a1714] text-base font-bold"
                >
                  USA ORA!
                </button>
                <button
                  type="button"
                  onClick={() => handleSendPower('hold')}
                  className="btn-print py-3.5 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-base font-bold"
                >
                  TIENI PER DOPO
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TASSA AL BANCONE / INTRO DOMANDA AL CONTRARIO
  // =========================================================================
  if (gs.stage === 'tax_alert' || gs.stage === 'inverted_intro') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 max-w-md mx-auto">
        <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center bg-[#c83e2b] text-[#f3e9d2]">
          <AlertTriangle className="w-14 h-14 mx-auto mb-3 animate-bounce" />
          <h2 className="font-pub-title font-black text-3xl leading-tight mb-2">
            {gs.stage === 'tax_alert'
              ? 'TASSA AL BANCONE!'
              : '⚠️ DOMANDA AL CONTRARIO!'}
          </h2>
          <p className="text-sm font-bold">
            {gs.stage === 'tax_alert'
              ? `${(gs.taxedTeamNames || []).join(' & ')} beve 1 shot / 2 sorsi!`
              : 'Preparati: nella prossima domanda dovrai cliccare una risposta SBAGLIATA!'}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DOMANDA ATTIVA: 4 TASTI GRANDI (primo tocco blocca tutta la squadra!)
  // =========================================================================
  if (gs.stage === 'question') {
    const teamAnswerKey = `kahoot_ans_q${qIndex}_${session.teamId}`;
    const lockedAnswer = actions[teamAnswerKey];

    const handleAnswerTap = async (optionIdx) => {
      if (lockedAnswer || freezeLeft > 0 || submitting) return;
      setSubmitting(true);
      try {
        await submitGameActionIfEmpty(roomCode, teamAnswerKey, {
          teamId: session.teamId,
          optionIndex: optionIdx,
          playerId: session.playerId,
          nickname: session.nickname,
          timestamp: Date.now(),
        });
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col px-4 py-4 max-w-md mx-auto gap-3.5">
        {/* Intestazione compatta */}
        <div className="paper-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-1">
            <span>DOMANDA {qIndex + 1}/{gs.totalQuestions}</span>
            <span>{myTeam?.name}</span>
          </div>
          <p className="font-pub-title font-bold text-lg text-[#1a1714] leading-snug">
            {gs.question}
          </p>

          {gs.isInverted && (
            <div className="mt-2 rounded-lg bg-[#c83e2b] text-[#f3e9d2] px-3 py-1.5 font-pub-mono text-xs font-bold text-center uppercase">
              ⚠️ DOMANDA AL CONTRARIO: clicca una SBAGLIATA!
            </div>
          )}

          {hasDoubleTeam && (
            <div className="mt-2 rounded-lg bg-[#d97706] text-[#1a1714] px-3 py-1 font-pub-mono text-xs font-bold text-center uppercase">
              ⚡ RADDOPPIA x2 ATTIVO SU QUESTA DOMANDA!
            </div>
          )}

          {isDrunkTeam && (
            <div className="mt-2 rounded-lg bg-[#8b2942] text-[#f3e9d2] px-3 py-1 font-pub-mono text-xs font-bold text-center uppercase flex items-center justify-center gap-1.5">
              <Wine className="w-3.5 h-3.5" />
              TASTI UBRIACHI ATTIVI!
            </div>
          )}
        </div>

        {/* Blocco risposta già inviata da un compagno */}
        {lockedAnswer ? (
          <div className="flex-1 paper-card coaster-frame rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <Lock className="w-12 h-12 text-[#2f6f46] mb-3" />
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714] mb-1">
              Risposta bloccata da {lockedAnswer.nickname}!
            </h2>
            <p className="font-pub-mono text-sm font-bold text-[#7c5a37] mt-1">
              Scelta squadra: {OPTION_LETTERS[lockedAnswer.optionIndex]} —{' '}
              {gs.options?.[lockedAnswer.optionIndex]}
            </p>
            <p className="text-xs text-[#1a1714]/70 mt-4">
              Attendi lo scadere del timer sul proiettore...
            </p>
          </div>
        ) : freezeLeft > 0 ? (
          /* Schermata Congelata per 7s da FREEZE */
          <div className="flex-1 paper-card rounded-2xl p-6 bg-[#1e6f68] text-[#f3e9d2] border-[#1a1714] flex flex-col items-center justify-center text-center">
            <Snowflake className="w-16 h-16 mb-3 animate-spin" />
            <h2 className="font-pub-title font-black text-4xl mb-1">CONGELATI!</h2>
            <p className="text-sm font-bold mb-4">
              Un avversario vi ha lanciato FREEZE!
            </p>
            <div className="font-pub-mono font-bold text-5xl px-6 py-2 rounded-xl bg-[#1a1714] text-[#f3e9d2]">
              {freezeLeft}s
            </div>
          </div>
        ) : (
          /* 4 Tasti grandi facili da premere col pollice */
          <div className="flex-1 grid grid-cols-1 gap-3">
            {buttonOrder.map((origIdx, visualPos) => {
              const label = gs.options?.[origIdx] || '';
              const wobbleClass = isDrunkTeam
                ? (visualPos + wobbleDir) % 2 === 0
                  ? 'rotate-2 translate-x-1'
                  : '-rotate-2 -translate-x-1'
                : '';

              return (
                <button
                  key={origIdx}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAnswerTap(origIdx)}
                  className={`min-h-[76px] rounded-2xl border-[3px] border-[#1a1714] shadow-print active:translate-x-[2px] active:translate-y-[2px] px-4 py-3.5 text-left flex items-center gap-3.5 transition-transform duration-300 text-[#f3e9d2] ${wobbleClass}`}
                  style={{ backgroundColor: OPTION_COLORS[origIdx] }}
                >
                  <span className="w-11 h-11 rounded-xl bg-[#1a1714] text-[#f3e9d2] font-pub-mono font-bold text-2xl flex items-center justify-center shrink-0">
                    {OPTION_LETTERS[origIdx]}
                  </span>
                  <span className="font-bold text-lg leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // REVEAL INTERMEDIO / PODIO SUL TELEFONO
  // =========================================================================
  const myReveal = gs.reveal?.teamResults?.find((r) => r.teamId === session.teamId);

  return (
    <div className="min-h-screen flex flex-col px-4 py-5 max-w-md mx-auto gap-4">
      <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
        <div className="font-pub-mono text-xs font-bold text-[#7c5a37] mb-2">
          DOMANDA {qIndex + 1}/{gs.totalQuestions} &bull; RISULTATO
        </div>

        {myReveal?.status === 'anomaly' ? (
          <div className="rounded-xl bg-[#6b2152] text-[#f3e9d2] border-2 border-[#c99a2e] p-4 mb-3">
            <Sparkles className="w-9 h-9 mx-auto mb-1 text-[#c99a2e]" />
            <div className="font-pub-title font-black text-2xl">ANOMALIA TROVATA!</div>
            <div className="font-pub-mono text-xs font-bold mt-1">
              Avete rubato: {myReveal.wonPower}!
            </div>
          </div>
        ) : myReveal?.status === 'correct' ? (
          <div className="rounded-xl bg-[#2f6f46] text-[#f3e9d2] border-2 border-[#1a1714] p-4 mb-3">
            <div className="font-pub-title font-black text-3xl">ESATTA!</div>
            <div className="font-pub-mono text-2xl font-bold mt-1">+{myReveal.gained} pt</div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] p-4 mb-3">
            <div className="font-pub-title font-black text-3xl">0 PUNTI!</div>
            <div className="font-pub-mono text-xs mt-1">
              Risposta giusta: {gs.reveal?.correctText}
            </div>
          </div>
        )}

        <p className="text-xs font-semibold text-[#1a1714]/70">
          Guarda il proiettore per la prossima domanda...
        </p>
      </div>

      {Array.isArray(gs.scoreboard) && (
        <div className="board-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 font-pub-title font-bold text-xl text-[#f3e9d2] mb-3">
            <Trophy className="w-5 h-5 text-[#d97706]" />
            Classifica Kahoot
          </div>
          <div className="space-y-2">
            {gs.scoreboard.map((row, idx) => (
              <div
                key={row.id}
                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 ${
                  row.id === session.teamId
                    ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                    : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                }`}
              >
                <span className="font-bold text-sm">
                  {idx + 1}° {row.name}
                </span>
                <span className="font-pub-mono font-bold text-base text-[#d97706]">
                  {row.points} pt
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
