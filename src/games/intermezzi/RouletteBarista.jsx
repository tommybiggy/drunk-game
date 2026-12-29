import React, { useState, useEffect } from 'react';
import {
  Dices,
  Play,
  RotateCcw,
  Clock,
  Check,
  X,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import rouletteData from '../../data/roulette.json';
import { drawUnique } from '../../utils/deckManager';
import { playRouletteTick, playReveal, playUrgentTick, playBuzzer } from '../../utils/soundEngine';

const MICRO_TIMER_SECONDS = 15;

export default function RouletteBarista({
  teams = [],
  phase = 1,
  onCompleteDirectPoints,
}) {
  const stakeCl = phase >= 3 ? 15 : 10;

  const [stage, setStage] = useState('betting'); // 'betting' | 'spinning' | 'challenge' | 'outcomes'
  const [betsByTeam, setBetsByTeam] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: true }), {})
  );

  // Stato rullo roulette
  const [reelItems, setReelItems] = useState([]);
  const [reelIndex, setReelIndex] = useState(0);
  const [pickedChallenge, setPickedChallenge] = useState('');

  // Timer 15s
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MICRO_TIMER_SECONDS);

  // Esiti per squadra che ha scommesso: 'win' | 'lose' | null
  const [outcomes, setOutcomes] = useState({});

  const bettingTeams = teams.filter((t) => betsByTeam[t.id]);

  const toggleTeamBet = (teamId) => {
    setBetsByTeam((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const handleSpin = () => {
    const finalChallenge =
      drawUnique('roulette', rouletteData) || rouletteData[0];
    setPickedChallenge(finalChallenge);

    // Costruisce una sequenza di 24 voci per il rullo che atterra su finalChallenge
    const sequence = [];
    for (let i = 0; i < 23; i += 1) {
      sequence.push(rouletteData[Math.floor(Math.random() * rouletteData.length)]);
    }
    sequence.push(finalChallenge);

    setReelItems(sequence);
    setReelIndex(0);
    setSecondsLeft(MICRO_TIMER_SECONDS);
    setTimerRunning(false);
    setStage('spinning');
  };

  // Animazione rullo con decelerazione progressiva stile ruota da bar
  useEffect(() => {
    if (stage !== 'spinning' || reelItems.length === 0) return undefined;
    playRouletteTick();
    if (reelIndex >= reelItems.length - 1) {
      const doneTimer = setTimeout(() => {
        playReveal();
        setStage('challenge');
      }, 420);
      return () => clearTimeout(doneTimer);
    }

    const progress = reelIndex / (reelItems.length - 1);
    const delayMs = Math.round(55 + progress * progress * 290);
    const id = setTimeout(() => {
      setReelIndex((i) => i + 1);
    }, delayMs);

    return () => clearTimeout(id);
  }, [stage, reelIndex, reelItems]);

  // Timer 15 secondi della micro-sfida
  useEffect(() => {
    if (!timerRunning || stage !== 'challenge') return undefined;
    if (secondsLeft <= 0) {
      playBuzzer();
      setTimerRunning(false);
      return undefined;
    }
    if (secondsLeft <= 5) {
      playUrgentTick();
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [timerRunning, secondsLeft, stage]);

  const allOutcomesMarked = bettingTeams.every(
    (t) => outcomes[t.id] === 'win' || outcomes[t.id] === 'lose'
  );

  const handleFinish = () => {
    const deltas = {};
    const parts = [];

    teams.forEach((t) => {
      if (!betsByTeam[t.id]) {
        deltas[t.id] = 0;
        return;
      }
      const delta = outcomes[t.id] === 'win' ? stakeCl : -stakeCl;
      deltas[t.id] = delta;
      parts.push(`${t.name}: ${delta > 0 ? `+${delta}` : delta} cl`);
    });

    onCompleteDirectPoints(
      deltas,
      parts.length > 0
        ? `La Roulette del Barista (${stakeCl} cl): ${parts.join(' • ')}`
        : 'La Roulette del Barista: nessuna squadra ha scommesso.'
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
            <Dices className="w-3.5 h-3.5" />
            INTERMEZZO &bull; LA ROULETTE DEL BARISTA
          </span>
          <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#d97706] px-3 py-1 rounded">
            POSTA IN PALIO: ±{stakeCl} cl (FASE {phase})
          </span>
        </div>

        {/* FASE 1: SCOMMESSA AL BUIO */}
        {stage === 'betting' && (
          <div className="max-w-3xl mx-auto">
            <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] mb-2">
              Scommessa al Buio!
            </h2>
            <p className="text-sm sm:text-base text-[#1a1714]/80 mb-6">
              Prima di sapere quale micro-sfida da <strong>15 secondi</strong> uscirà dalla roulette,
              ogni squadra decide a voce se rischia{' '}
              <strong className="font-pub-mono text-[#c83e2b]">±{stakeCl} cl</strong> oppure passa.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-7 text-left">
              {teams.map((t) => {
                const isBetting = Boolean(betsByTeam[t.id]);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTeamBet(t.id)}
                    className={`p-4 rounded-xl border-[3px] flex items-center justify-between gap-3 transition ${
                      isBetting
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                        : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/50 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="font-pub-title font-black text-xl leading-tight">
                        {t.name}
                      </div>
                      <div className="font-pub-mono text-xs opacity-75 mt-0.5">
                        Pinta attuale: {t.score || 0} cl
                      </div>
                    </div>

                    <span
                      className={`font-pub-mono text-xs font-bold uppercase px-3 py-1.5 rounded-lg border-2 border-[#1a1714] shrink-0 ${
                        isBetting
                          ? 'bg-[#d97706] text-[#1a1714]'
                          : 'bg-[#f3e9d2] text-[#7c5a37]'
                      }`}
                    >
                      {isBetting ? `RISCHIA ±${stakeCl} cl` : 'PASSA'}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSpin}
              className="btn-print px-10 py-5 rounded-xl bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-3xl font-bold inline-flex items-center gap-3"
            >
              <Dices className="w-8 h-8" />
              GIRA LA ROULETTE!
            </button>
          </div>
        )}

        {/* FASE 2A: RULLO IN ROTAZIONE */}
        {stage === 'spinning' && (
          <div className="py-8 max-w-3xl mx-auto">
            <div className="font-pub-mono text-xs font-bold uppercase tracking-[0.22em] text-[#c83e2b] mb-3">
              La ruota del barista sta girando...
            </div>
            <div className="rounded-2xl bg-[#111915] border-[4px] border-[#1a1714] shadow-print px-6 py-14 min-h-[200px] flex items-center justify-center relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-10 bg-[#d97706] rounded" />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-10 bg-[#d97706] rounded" />
              <p className="font-pub-title font-black text-2xl sm:text-4xl text-[#f3e9d2] leading-snug px-4">
                {reelItems[reelIndex]}
              </p>
            </div>
          </div>
        )}

        {/* FASE 2B: MICRO-SFIDA ESTRATTA + TIMER 15s */}
        {stage === 'challenge' && (
          <div className="max-w-3xl mx-auto">
            <div className="mb-3">
              <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-1 text-xs">
                MICRO-SFIDA LAMPO DA 15 SECONDI!
              </span>
            </div>

            <div className="rounded-2xl bg-[#111915] border-[4px] border-[#1a1714] shadow-print-sm px-6 py-10 mb-6">
              <p className="font-pub-title font-black text-3xl sm:text-5xl text-[#f3e9d2] leading-tight">
                {pickedChallenge}
              </p>
            </div>

            {/* Timer gigante 15s controllato dall'Host */}
            <div className="flex flex-wrap items-center justify-center gap-4 mb-6">
              <div
                className={`inline-flex items-center gap-3 px-7 py-3.5 rounded-xl border-[3px] border-[#1a1714] font-pub-mono font-bold text-5xl ${
                  secondsLeft <= 4
                    ? 'bg-[#c83e2b] text-[#f3e9d2]'
                    : 'bg-[#ebe0c5] text-[#1a1714]'
                }`}
              >
                <Clock className="w-9 h-9" />
                {secondsLeft === 0 ? 'STOP!' : `${secondsLeft}s`}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) setSecondsLeft(MICRO_TIMER_SECONDS);
                  setTimerRunning((r) => !r);
                }}
                className="btn-print px-6 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                {timerRunning ? 'PAUSA' : 'AVVIA 15s'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(MICRO_TIMER_SECONDS);
                }}
                className="btn-print px-5 py-4 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-base font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Reset 15s
              </button>
            </div>

            <div className="font-pub-mono text-xs text-[#7c5a37] mb-5">
              In gara adesso:{' '}
              <strong>
                {bettingTeams.length > 0
                  ? bettingTeams.map((t) => t.name).join(', ')
                  : 'Nessuna squadra ha scommesso'}
              </strong>
            </div>

            <button
              type="button"
              onClick={() => setStage('outcomes')}
              className="btn-print px-9 py-4 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl font-bold inline-flex items-center gap-2.5"
            >
              REGISTRA ESITO SCOMMESSE
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* FASE 3: ESITO SCOMMESSE */}
        {stage === 'outcomes' && (
          <div className="max-w-3xl mx-auto">
            <h2 className="font-pub-title font-black text-4xl text-[#1a1714] mb-2">
              Esito della Roulette
            </h2>
            <p className="text-sm text-[#1a1714]/75 mb-6">
              Segna chi ha superato la sfida (<strong>+{stakeCl} cl</strong>) e chi ha fallito (
              <strong>-{stakeCl} cl</strong>, minimo 0 cl).
            </p>

            <div className="space-y-3 mb-7 text-left">
              {teams.map((t) => {
                const didBet = Boolean(betsByTeam[t.id]);
                const res = outcomes[t.id];

                return (
                  <div
                    key={t.id}
                    className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 flex flex-wrap items-center justify-between gap-3"
                    style={{ borderLeftWidth: '8px', borderLeftColor: t.color }}
                  >
                    <div>
                      <div className="font-pub-title font-black text-2xl text-[#1a1714]">
                        {t.name}
                      </div>
                      <div className="font-pub-mono text-xs text-[#7c5a37]">
                        {didBet ? `Posta: ±${stakeCl} cl` : 'Ha passato il turno (0 cl)'}
                      </div>
                    </div>

                    {didBet ? (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOutcomes((prev) => ({ ...prev, [t.id]: 'win' }))
                          }
                          className={`btn-print px-4 py-2.5 rounded-lg text-sm font-bold inline-flex items-center gap-1.5 ${
                            res === 'win'
                              ? 'bg-[#2f6f46] text-[#f3e9d2]'
                              : 'bg-[#f3e9d2] text-[#1a1714]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          VINTA (+{stakeCl} cl)
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOutcomes((prev) => ({ ...prev, [t.id]: 'lose' }))
                          }
                          className={`btn-print px-4 py-2.5 rounded-lg text-sm font-bold inline-flex items-center gap-1.5 ${
                            res === 'lose'
                              ? 'bg-[#c83e2b] text-[#f3e9d2]'
                              : 'bg-[#f3e9d2] text-[#1a1714]'
                          }`}
                        >
                          <X className="w-4 h-4" />
                          PERSA (-{stakeCl} cl)
                        </button>
                      </div>
                    ) : (
                      <span className="font-pub-mono text-xs font-bold uppercase px-3 py-1 rounded bg-[#f3e9d2] border border-[#1a1714]/40 text-[#7c5a37]">
                        PASSA (0 cl)
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!allOutcomesMarked}
              onClick={handleFinish}
              className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] disabled:opacity-45 text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
            >
              <CheckCircle2 className="w-6 h-6" />
              CONFERMA E AGGIORNA PINTE
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
