import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Timer, EyeOff, Play, Square, ArrowRight, Volume2 } from 'lucide-react';
import RankingReview from '../shared/RankingReview';

function shuffleTeams(teams) {
  const arr = [...teams];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateTargets(count, phase) {
  const min = phase === 1 ? 8.0 : phase === 2 ? 7.0 : 6.0;
  const max = phase === 1 ? 16.0 : phase === 2 ? 18.5 : 21.0;
  const used = new Set();
  const targets = [];

  for (let i = 0; i < count; i += 1) {
    let val = Number((min + Math.random() * (max - min)).toFixed(1));
    let safety = 0;
    while (used.has(val) && safety < 40) {
      val = Number((min + Math.random() * (max - min)).toFixed(1));
      safety += 1;
    }
    used.add(val);
    targets.push(val);
  }
  return targets;
}

export default function CronometroCieco({
  teams = [],
  phase = 1,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const turnOrder = useMemo(() => shuffleTeams(teams), []);
  const targets = useMemo(() => generateTargets(turnOrder.length, phase), [turnOrder.length, phase]);

  const [turnIndex, setTurnIndex] = useState(0);
  const [stage, setStage] = useState('ready'); // 'ready' | 'running' | 'revealed' | 'review'
  const [elapsedMs, setElapsedMs] = useState(0);
  const [results, setResults] = useState([]); // [{ team, target, actual, diff }]

  const startRef = useRef(0);
  const rafRef = useRef(null);

  const currentTeam = turnOrder[turnIndex];
  const currentTarget = targets[turnIndex] ?? 10.0;
  const elapsedSec = elapsedMs / 1000;
  const isBlind = stage === 'running' && elapsedSec >= 3.0;

  const stopTimer = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const finalSec = Number(((performance.now() - startRef.current) / 1000).toFixed(2));
    const diff = Number(Math.abs(finalSec - currentTarget).toFixed(2));
    setElapsedMs(finalSec * 1000);
    setResults((prev) => [
      ...prev,
      { team: currentTeam, target: currentTarget, actual: finalSec, diff },
    ]);
    setStage('revealed');
  };

  const startTimer = () => {
    startRef.current = performance.now();
    setElapsedMs(0);
    setStage('running');

    const tick = () => {
      setElapsedMs(performance.now() - startRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleNext = () => {
    if (turnIndex + 1 < turnOrder.length) {
      setTurnIndex((i) => i + 1);
      setElapsedMs(0);
      setStage('ready');
    } else {
      setStage('review');
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Scorciatoia barra spaziatrice per AVVIA / STOP
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (stage === 'ready') {
        e.preventDefault();
        startTimer();
      } else if (stage === 'running') {
        e.preventDefault();
        stopTimer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, turnIndex, currentTarget]);

  if (stage === 'review') {
    const sorted = [...results].sort((a, b) => a.diff - b.diff);
    const rankedEntries = sorted.map((r) => ({
      team: r.team,
      numericScore: -r.diff,
      metricLabel: `±${r.diff.toFixed(2)}s (${r.actual.toFixed(2)}s su ${r.target.toFixed(1)}s)`,
    }));

    return (
      <RankingReview
        title="Podio — Il Cronometro Cieco"
        subtitle="Vince chi si è fermato con lo scarto più basso rispetto al proprio bersaglio."
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  const lastResult = results[results.length - 1];

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Area principale cronometro (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Timer className="w-3.5 h-3.5" />
              IL CRONOMETRO CIECO
            </span>
            <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
              TURNO {turnIndex + 1} DI {turnOrder.length}
            </span>
          </div>

          {/* Squadra di turno */}
          <div className="mb-3">
            <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37]">
              Tocca alla squadra
            </div>
            <h2
              className="font-pub-title font-black text-4xl sm:text-6xl leading-tight"
              style={{ color: currentTeam?.color }}
            >
              {currentTeam?.name}
            </h2>
          </div>

          {/* Regola sempre visibile */}
          <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/35 px-4 py-2.5 text-sm font-semibold text-[#1a1714] mb-5 flex items-center justify-center gap-2">
            <Volume2 className="w-4 h-4 text-[#c83e2b] shrink-0" />
            Il timer scompare dopo 3 secondi. Le altre squadre possono disturbarti a voce! Urla STOP al momento giusto.
          </div>

          {/* Tempo bersaglio */}
          <div className="inline-block rounded-xl bg-[#111915] text-[#f3e9d2] border-[3px] border-[#1a1714] px-6 py-3 mb-5 shadow-print-sm">
            <div className="font-pub-mono text-[11px] uppercase tracking-widest text-[#d4c5a3]">
              Bersaglio da centrare
            </div>
            <div className="font-pub-mono font-bold text-4xl sm:text-5xl text-[#d97706]">
              {currentTarget.toFixed(1)}s
            </div>
          </div>

          {/* Display Cronometro / Tendina Al Buio */}
          <div className="rounded-2xl bg-[#1a1714] border-[3px] border-[#1a1714] py-10 px-6 mb-6 relative overflow-hidden">
            {isBlind ? (
              <div className="py-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#f3e9d2] mb-3">
                  <EyeOff className="w-7 h-7" />
                </div>
                <div>
                  <span className="vintage-stamp text-[#f3e9d2] bg-[#c83e2b] px-5 py-2 text-2xl sm:text-4xl">
                    AL BUIO! DISTURBATE!
                  </span>
                </div>
                <p className="font-pub-mono text-xs text-[#d4c5a3] mt-4">
                  Cronometro nascosto oltre i 3.00s — premi STOP o BARRA SPAZIATRICE!
                </p>
              </div>
            ) : (
              <div>
                <div className="font-pub-mono font-bold text-6xl sm:text-8xl text-[#f3e9d2] tracking-wider leading-none">
                  {elapsedSec.toFixed(2)}
                  <span className="text-3xl sm:text-4xl text-[#d97706]">s</span>
                </div>
                {stage === 'revealed' && lastResult && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <span className="font-pub-mono text-base sm:text-xl font-bold px-4 py-1.5 rounded-lg bg-[#f3e9d2] text-[#1a1714]">
                      Scarto: <span className="text-[#c83e2b]">±{lastResult.diff.toFixed(2)}s</span>
                    </span>
                    <span className="font-pub-mono text-sm font-bold text-[#d4c5a3]">
                      ({lastResult.actual > lastResult.target ? 'In ritardo' : lastResult.actual < lastResult.target ? 'In anticipo' : 'PERFETTO!'})
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pulsanti Giganti */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            {stage === 'ready' && (
              <button
                type="button"
                onClick={startTimer}
                className="w-full sm:w-auto btn-print px-12 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-3xl sm:text-4xl font-bold inline-flex items-center justify-center gap-3"
              >
                <Play className="w-8 h-8 fill-current" />
                AVVIA (SPAZIO)
              </button>
            )}

            {stage === 'running' && (
              <button
                type="button"
                onClick={stopTimer}
                className="w-full sm:w-auto btn-print px-14 py-5 rounded-xl bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-3xl sm:text-4xl font-bold inline-flex items-center justify-center gap-3"
              >
                <Square className="w-8 h-8 fill-current" />
                STOP! (SPAZIO)
              </button>
            )}

            {stage === 'revealed' && (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto btn-print px-9 py-4 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl sm:text-3xl font-bold inline-flex items-center justify-center gap-3"
              >
                {turnIndex + 1 < turnOrder.length ? 'PROSSIMA SQUADRA' : 'VAI AL PODIO'}
                <ArrowRight className="w-7 h-7" />
              </button>
            )}
          </div>
        </div>

        {/* Lavagna risultati provvisori (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-5">
          <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
            Classifica Provvisoria
          </h3>
          <div className="space-y-2.5">
            {turnOrder.map((t, idx) => {
              const res = results.find((r) => r.team.id === t.id);
              const isCurrent = idx === turnIndex && stage !== 'review';
              return (
                <div
                  key={t.id}
                  className={`rounded-xl p-3 border-2 flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                      : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                  }`}
                >
                  <div>
                    <div
                      className="font-pub-title font-bold text-lg leading-tight"
                      style={{ color: isCurrent ? '#1a1714' : t.color }}
                    >
                      {t.name}
                    </div>
                    <div className="font-pub-mono text-[11px] opacity-75">
                      Target: {targets[idx].toFixed(1)}s
                    </div>
                  </div>
                  <div className="font-pub-mono text-right">
                    {res ? (
                      <>
                        <div className="font-bold text-base text-[#d97706]">
                          ±{res.diff.toFixed(2)}s
                        </div>
                        <div className="text-[10px] opacity-75">{res.actual.toFixed(2)}s</div>
                      </>
                    ) : (
                      <span className="text-xs opacity-50">
                        {isCurrent ? 'IN CORSO' : 'IN ATTESA'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
