import React, { useState, useEffect } from 'react';
import {
  Bomb,
  Play,
  ArrowRight,
  RefreshCw,
  Clock,
  Trophy,
  Plus,
} from 'lucide-react';
import campoData from '../../data/campominato.json';
import { drawUnique } from '../../utils/deckManager';
import { playExplosion, playUrgentTick, playBuzzer } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const DEFAULT_ROUNDS = 3;
const TURN_TIMER_SEC = 10;

export default function CampoMinato({
  teams = [],
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const [roundNum, setRoundNum] = useState(1);
  const [stage, setStage] = useState('prep'); // 'prep' | 'playing' | 'explosion' | 'round_summary' | 'review'
  const [categoryObj, setCategoryObj] = useState(() => drawUnique('campominato', campoData));
  const [activeTeamIdx, setActiveTeamIdx] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timerLeft, setTimerLeft] = useState(TURN_TIMER_SEC);

  // Stato pannello esplosione
  const [victimId, setVictimId] = useState(null);
  const [ownerId, setOwnerId] = useState('none'); // teamId | 'none'

  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [lastEventNote, setLastEventNote] = useState('');

  const trapOwnerBonus = teams.length <= 2 ? 1 : 2;
  const activeTeam = teams[activeTeamIdx] || teams[0];

  const startRound = () => {
    const randomStart = Math.floor(Math.random() * teams.length);
    setActiveTeamIdx(randomStart);
    setTimerLeft(TURN_TIMER_SEC);
    setStage('playing');
  };

  const advanceTurn = () => {
    setActiveTeamIdx((idx) => (idx + 1) % teams.length);
    setTimerLeft(TURN_TIMER_SEC);
  };

  const openExplosion = () => {
    playExplosion();
    setVictimId(activeTeam?.id || teams[0]?.id || null);
    setOwnerId('none');
    setStage('explosion');
  };

  const confirmExplosion = () => {
    if (!victimId) return;
    const victim = teams.find((t) => t.id === victimId);
    const owner =
      ownerId && ownerId !== 'none' && ownerId !== victimId
        ? teams.find((t) => t.id === ownerId)
        : null;

    setScores((prev) => {
      const next = { ...prev };
      next[victimId] = (next[victimId] || 0) - 1;
      if (owner) {
        next[owner.id] = (next[owner.id] || 0) + trapOwnerBonus;
      }
      return next;
    });

    setLastEventNote(
      owner
        ? `${victim?.name} (-1 pt) ha calpestato la mina di ${owner.name} (+${trapOwnerBonus} pt)!`
        : `${victim?.name} è saltata in aria (-1 pt) — nessuna trappola rivendicata.`
    );
    setStage('round_summary');
  };

  const goNextRound = () => {
    setRoundNum((r) => r + 1);
    setCategoryObj(drawUnique('campominato', campoData));
    setStage('prep');
  };

  // Timer di pressione da 10s opzionale
  useEffect(() => {
    if (stage !== 'playing' || !timerEnabled) return undefined;
    if (timerLeft <= 0) {
      playBuzzer();
      return undefined;
    }
    if (timerLeft <= 5) {
      playUrgentTick();
    }
    const id = setTimeout(() => setTimerLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(id);
  }, [stage, timerEnabled, timerLeft]);

  // Barra spaziatrice per PROSSIMA SQUADRA durante il giro
  useEffect(() => {
    if (stage !== 'playing') return undefined;
    const onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      advanceTurn();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, teams.length]);

  if (stage === 'review') {
    const sorted = [...teams].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scores[t.id] || 0,
      metricLabel: `${scores[t.id] > 0 ? `+${scores[t.id]}` : scores[t.id] || 0} pt`,
    }));

    return (
      <RankingReview
        title="Podio — Campo Minato al Bancone"
        subtitle={`Classifica finale dopo ${roundNum} round.`}
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Area Principale (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Bomb className="w-3.5 h-3.5" />
              CAMPO MINATO AL BANCONE
            </span>
            <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
              ROUND {roundNum} {roundNum <= DEFAULT_ROUNDS ? `DI ${DEFAULT_ROUNDS}` : '(EXTRA)'}
            </span>
          </div>

          {/* Categoria del Round sempre ben visibile */}
          <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] px-6 py-6 mb-5 shadow-print-sm">
            <div className="font-pub-mono text-xs uppercase tracking-widest text-[#d97706] mb-1">
              Categoria del Round
            </div>
            <h2 className="font-pub-title font-black text-3xl sm:text-5xl text-[#f3e9d2] leading-tight">
              {categoryObj?.category}
            </h2>
            {categoryObj?.hint && (
              <p className="font-pub-mono text-xs text-[#d4c5a3] mt-2">{categoryObj.hint}</p>
            )}
          </div>

          {/* STEP A: PREPARAZIONE PAROLE TRAPPOLA */}
          {stage === 'prep' && (
            <div className="py-2">
              <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/40 p-4 mb-6">
                <p className="font-pub-label text-xl sm:text-2xl uppercase text-[#1a1714] font-bold">
                  Ogni squadra scriva in segreto 1 parola trappola su un foglietto sul tavolo!
                </p>
                <p className="text-xs sm:text-sm text-[#1a1714]/75 mt-1">
                  Chi calpesta una mina prende <strong>-1 pt</strong>; il proprietario della trappola guadagna{' '}
                  <strong>+{trapOwnerBonus} pt</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setCategoryObj(drawUnique('campominato', campoData))}
                  className="btn-print px-5 py-3.5 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-base font-bold inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Cambia Categoria
                </button>

                <button
                  type="button"
                  onClick={startRound}
                  className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
                >
                  <Play className="w-7 h-7 fill-current" />
                  INIZIA GIRO
                </button>
              </div>
            </div>
          )}

          {/* STEP B: GIRO VELOCE DI NOMI */}
          {stage === 'playing' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setTimerEnabled((v) => !v);
                    setTimerLeft(TURN_TIMER_SEC);
                  }}
                  className="font-pub-mono text-xs font-bold px-3 py-1.5 rounded-lg border-2 border-[#1a1714] bg-[#ebe0c5] text-[#1a1714] inline-flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Timer 10s: {timerEnabled ? 'ATTIVO' : 'DISATTIVATO'}
                </button>

                {timerEnabled && (
                  <div
                    className={`font-pub-mono font-bold text-2xl px-4 py-1 rounded-lg border-2 border-[#1a1714] ${
                      timerLeft <= 3
                        ? 'bg-[#c83e2b] text-[#f3e9d2]'
                        : 'bg-[#1a1714] text-[#d97706]'
                    }`}
                  >
                    {timerLeft === 0 ? 'TEMPO!' : `${timerLeft}s`}
                  </div>
                )}
              </div>

              {/* Squadra di turno */}
              <div
                className="rounded-2xl bg-[#ebe0c5] border-[3px] border-[#1a1714] py-6 px-5 mb-6"
                style={{ borderTopWidth: '10px', borderTopColor: activeTeam?.color }}
              >
                <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                  Dite una parola adesso!
                </div>
                <div
                  className="font-pub-title font-black text-4xl sm:text-6xl leading-tight mt-1"
                  style={{ color: activeTeam?.color }}
                >
                  {activeTeam?.name}
                </div>
              </div>

              {/* Controlli rapidi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={advanceTurn}
                  className="btn-print py-5 px-6 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl font-bold inline-flex items-center justify-center gap-2"
                >
                  PROSSIMA SQUADRA (SPAZIO)
                  <ArrowRight className="w-6 h-6" />
                </button>

                <button
                  type="button"
                  onClick={openExplosion}
                  className="btn-print py-5 px-6 rounded-xl bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-2xl font-bold inline-flex items-center justify-center gap-2"
                >
                  <Bomb className="w-7 h-7" />
                  💣 MINA ESPLOSA!
                </button>
              </div>
            </div>
          )}

          {/* STEP C: PANNELLO VELOCE ESPLOSIONE */}
          {stage === 'explosion' && (
            <div className="text-left rounded-2xl bg-[#ebe0c5] border-[3px] border-[#c83e2b] p-5 space-y-5">
              <div className="text-center">
                <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-4 py-1 text-sm">
                  💣 BOOM! MINA ESPLOSA!
                </span>
              </div>

              <div>
                <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714] mb-2">
                  1. Chi ha calpestato la mina / si è bloccato? (-1 pt)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {teams.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setVictimId(t.id);
                        if (ownerId === t.id) setOwnerId('none');
                      }}
                      className={`p-3 rounded-xl border-2 font-pub-title font-bold text-lg transition ${
                        victimId === t.id
                          ? 'bg-[#c83e2b] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                          : 'bg-[#f3e9d2] text-[#1a1714] border-[#1a1714]/50'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714] mb-2">
                  2. Di chi era la parola trappola? (+{trapOwnerBonus} pt)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOwnerId('none')}
                    className={`p-3 rounded-xl border-2 font-pub-mono text-xs font-bold uppercase transition ${
                      ownerId === 'none'
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                        : 'bg-[#f3e9d2] text-[#1a1714] border-[#1a1714]/50'
                    }`}
                  >
                    Nessuna / Tempo scaduto
                  </button>
                  {teams
                    .filter((t) => t.id !== victimId)
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setOwnerId(t.id)}
                        className={`p-3 rounded-xl border-2 font-pub-title font-bold text-base transition ${
                          ownerId === t.id
                            ? 'bg-[#2f6f46] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                            : 'bg-[#f3e9d2] text-[#1a1714] border-[#1a1714]/50'
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStage('playing')}
                  className="btn-print px-5 py-2.5 rounded-xl bg-[#f3e9d2] text-[#1a1714] text-sm font-bold"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={confirmExplosion}
                  className="btn-print px-7 py-2.5 rounded-xl bg-[#c83e2b] text-[#f3e9d2] text-lg font-bold"
                >
                  REGISTRA ESPLOSIONE
                </button>
              </div>
            </div>
          )}

          {/* FINE ROUND */}
          {stage === 'round_summary' && (
            <div className="py-4">
              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 mb-6 font-bold text-lg text-[#1a1714]">
                {lastEventNote}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {roundNum < DEFAULT_ROUNDS ? (
                  <>
                    <button
                      type="button"
                      onClick={goNextRound}
                      className="btn-print px-8 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2"
                    >
                      ROUND {roundNum + 1} DI {DEFAULT_ROUNDS}
                      <ArrowRight className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('review')}
                      className="btn-print px-5 py-4 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-base font-bold"
                    >
                      Finisci Prima
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setStage('review')}
                      className="btn-print px-8 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2"
                    >
                      <Trophy className="w-6 h-6" />
                      VAI AL PODIO FINALE
                    </button>
                    <button
                      type="button"
                      onClick={goNextRound}
                      className="btn-print px-6 py-4 rounded-xl bg-[#1b2420] text-[#f3e9d2] text-lg font-bold inline-flex items-center gap-2"
                    >
                      <Plus className="w-5 h-5 text-[#d97706]" />
                      Round Extra (Spareggio)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Classifica Provvisoria a lato (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-5">
          <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
            Classifica Campo Minato
          </h3>
          <div className="space-y-2.5">
            {[...teams]
              .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))
              .map((t, idx) => (
                <div
                  key={t.id}
                  className="rounded-xl p-3.5 border-2 bg-[#111915] border-[#d4c5a3]/35 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-pub-mono text-xs text-[#d4c5a3]">{idx + 1}°</span>
                    <span
                      className="font-pub-title font-bold text-lg"
                      style={{ color: t.color }}
                    >
                      {t.name}
                    </span>
                  </div>
                  <span
                    className={`font-pub-mono font-bold text-xl ${
                      (scores[t.id] || 0) < 0 ? 'text-[#c83e2b]' : 'text-[#d97706]'
                    }`}
                  >
                    {(scores[t.id] || 0) > 0 ? `+${scores[t.id]}` : scores[t.id] || 0} pt
                  </span>
                </div>
              ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
