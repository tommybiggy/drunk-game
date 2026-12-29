import React, { useState, useEffect, useRef } from 'react';
import { Timer, EyeOff, Play, Square, ArrowRight, Volume2, Users } from 'lucide-react';
import { playReveal } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

function shuffleArray(items) {
  const arr = [...items];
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

function buildSchedule(teams, mode, phase) {
  const baseOrder = shuffleArray(teams);
  const maxPlayers = Math.max(
    1,
    ...baseOrder.map((t) => Math.max(1, (t.players || []).length))
  );
  const rounds = mode === 'fast' ? 1 : maxPlayers;

  const turns = [];
  for (let r = 0; r < rounds; r += 1) {
    baseOrder.forEach((team) => {
      const roster = team.players && team.players.length > 0
        ? team.players
        : [{ nickname: 'Giocatore 1' }];
      const playerObj = roster[r % roster.length];
      turns.push({
        roundNum: r + 1,
        roundsTotal: rounds,
        team,
        playerName: playerObj?.nickname || 'Giocatore 1',
      });
    });
  }

  const targets = generateTargets(turns.length, phase);
  return turns.map((turn, idx) => ({
    ...turn,
    target: targets[idx] ?? 10.0,
  }));
}

export default function CronometroCieco({
  teams = [],
  phase = 1,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const maxPlayers = Math.max(
    1,
    ...teams.map((t) => Math.max(1, (t.players || []).length))
  );

  const [mode, setMode] = useState('all'); // 'all' | 'fast'
  const [stage, setStage] = useState('setup'); // 'setup' | 'ready' | 'running' | 'revealed' | 'review'
  const [schedule, setSchedule] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [results, setResults] = useState([]); // [{ team, playerName, target, actual, diff }]

  const startRef = useRef(0);
  const rafRef = useRef(null);

  const currentTurn = schedule[turnIndex] || null;
  const currentTeam = currentTurn?.team || teams[0];
  const currentTarget = currentTurn?.target ?? 10.0;
  const elapsedSec = elapsedMs / 1000;
  const isBlind = stage === 'running' && elapsedSec >= 3.0;

  const handleStartGame = () => {
    const nextSchedule = buildSchedule(teams, mode, phase);
    setSchedule(nextSchedule);
    setTurnIndex(0);
    setResults([]);
    setElapsedMs(0);
    setStage('ready');
  };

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
      {
        team: currentTeam,
        playerName: currentTurn?.playerName || 'Giocatore 1',
        target: currentTarget,
        actual: finalSec,
        diff,
      },
    ]);
    playReveal();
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
    if (turnIndex + 1 < schedule.length) {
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

  // Calcola lo scarto medio per ciascuna squadra
  const teamStats = teams.map((t) => {
    const teamAttempts = results.filter((r) => r.team.id === t.id);
    const avgDiff =
      teamAttempts.length > 0
        ? teamAttempts.reduce((sum, r) => sum + r.diff, 0) / teamAttempts.length
        : null;
    const totalScheduled = schedule.filter((s) => s.team.id === t.id).length;
    return {
      team: t,
      attempts: teamAttempts,
      avgDiff,
      totalScheduled,
    };
  });

  if (stage === 'review') {
    const sorted = [...teamStats].sort(
      (a, b) => (a.avgDiff ?? 999) - (b.avgDiff ?? 999)
    );
    const rankedEntries = sorted.map((st) => {
      const avg = st.avgDiff ?? 0;
      const single = st.attempts.length === 1 ? st.attempts[0] : null;
      return {
        team: st.team,
        numericScore: -Number(avg.toFixed(4)),
        metricLabel: single
          ? `±${single.diff.toFixed(2)}s (${single.actual.toFixed(2)}s su ${single.target.toFixed(1)}s)`
          : `Media: ±${avg.toFixed(2)}s (${st.attempts.length} turni)`,
      };
    });

    return (
      <RankingReview
        title="Podio — Il Cronometro Cieco"
        subtitle="Classifica ordinata dallo scarto medio più basso al più alto."
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SCHERMATA PRE-AVVIO (Scelta Tutti i giocatori vs Veloce 1 turno)
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-4">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <Timer className="w-3.5 h-3.5" />
              DAL VIVO &bull; IL CRONOMETRO CIECO
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-tight mb-3">
            Il Cronometro Cieco
          </h1>

          <p className="text-sm sm:text-base text-[#1a1714]/80 max-w-xl mx-auto mb-6">
            Il cronometro sparisce dopo <strong>3.00 secondi</strong> (&ldquo;AL BUIO!&rdquo;). Gli
            avversari possono disturbarti a voce mentre conti a mente. Vince la squadra con lo{' '}
            <strong>scarto medio più basso</strong>!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl mx-auto mb-6 text-left">
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`rounded-xl p-4 border-[3px] transition ${
                mode === 'all'
                  ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                  : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/45'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 font-pub-label font-bold text-lg uppercase">
                <Users className="w-4 h-4 text-[#d97706]" />
                Tutti i giocatori (consigliato)
              </div>
              <div className="font-pub-mono text-xs opacity-80 mt-1">
                {maxPlayers} {maxPlayers === 1 ? 'turno' : 'turni'} a squadra (totale{' '}
                {maxPlayers * teams.length} prove) &bull; Scarto medio equo!
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('fast')}
              className={`rounded-xl p-4 border-[3px] transition ${
                mode === 'fast'
                  ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                  : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/45'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 font-pub-label font-bold text-lg uppercase">
                <Timer className="w-4 h-4 text-[#d97706]" />
                Veloce (1 turno a squadra)
              </div>
              <div className="font-pub-mono text-xs opacity-80 mt-1">
                1 singolo turno secco per squadra ({teams.length} prove totali).
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={handleStartGame}
            className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
          >
            <Play className="w-7 h-7 fill-current" />
            AVVIA CRONOMETRO
          </button>
        </div>
      </div>
    );
  }

  const lastResult = results[results.length - 1];
  const sortedStats = [...teamStats].sort((a, b) => {
    if (a.avgDiff === null && b.avgDiff === null) return 0;
    if (a.avgDiff === null) return 1;
    if (b.avgDiff === null) return -1;
    return a.avgDiff - b.avgDiff;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Area principale cronometro (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-5 sm:p-7 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Timer className="w-3.5 h-3.5" />
              IL CRONOMETRO CIECO
            </span>
            <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
              GIRO {currentTurn?.roundNum}/{currentTurn?.roundsTotal} &bull; TURNO {turnIndex + 1}/
              {schedule.length}
            </span>
          </div>

          {/* Giocatore & Squadra di turno */}
          <div className="mb-3">
            <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37]">
              Tocca adesso a
            </div>
            <h2 className="font-pub-title font-black text-3xl sm:text-5xl text-[#1a1714] leading-tight">
              {currentTurn?.playerName}{' '}
              <span className="text-2xl sm:text-4xl" style={{ color: currentTeam?.color }}>
                &mdash; {currentTeam?.name}
              </span>
            </h2>
          </div>

          {/* Regola sempre visibile */}
          <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/35 px-4 py-2 text-xs sm:text-sm font-semibold text-[#1a1714] mb-4 flex items-center justify-center gap-2">
            <Volume2 className="w-4 h-4 text-[#c83e2b] shrink-0" />
            Il timer scompare a 3.00s. Le altre squadre disturbano a voce! Urla STOP al momento
            giusto.
          </div>

          {/* Tempo bersaglio */}
          <div className="inline-block rounded-xl bg-[#111915] text-[#f3e9d2] border-[3px] border-[#1a1714] px-6 py-2.5 mb-4 shadow-print-sm">
            <div className="font-pub-mono text-[10px] uppercase tracking-widest text-[#d4c5a3]">
              Bersaglio da centrare
            </div>
            <div className="font-pub-mono font-bold text-4xl sm:text-5xl text-[#d97706]">
              {currentTarget.toFixed(1)}s
            </div>
          </div>

          {/* Display Cronometro / Tendina Al Buio */}
          <div className="rounded-2xl bg-[#1a1714] border-[3px] border-[#1a1714] py-8 px-6 mb-5 relative overflow-hidden">
            {isBlind ? (
              <div className="py-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#f3e9d2] mb-2.5">
                  <EyeOff className="w-6 h-6" />
                </div>
                <div>
                  <span className="vintage-stamp text-[#f3e9d2] bg-[#c83e2b] px-5 py-2 text-2xl sm:text-3xl">
                    AL BUIO! DISTURBATE!
                  </span>
                </div>
                <p className="font-pub-mono text-xs text-[#d4c5a3] mt-3">
                  Cronometro nascosto oltre i 3.00s &mdash; premi STOP o BARRA SPAZIATRICE!
                </p>
              </div>
            ) : (
              <div>
                <div className="font-pub-mono font-bold text-6xl sm:text-7xl text-[#f3e9d2] tracking-wider leading-none">
                  {elapsedSec.toFixed(2)}
                  <span className="text-3xl sm:text-4xl text-[#d97706]">s</span>
                </div>
                {stage === 'revealed' && lastResult && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                    <span className="font-pub-mono text-base sm:text-xl font-bold px-4 py-1 rounded-lg bg-[#f3e9d2] text-[#1a1714]">
                      Scarto: <span className="text-[#c83e2b]">±{lastResult.diff.toFixed(2)}s</span>
                    </span>
                    <span className="font-pub-mono text-sm font-bold text-[#d4c5a3]">
                      (
                      {lastResult.actual > lastResult.target
                        ? 'In ritardo'
                        : lastResult.actual < lastResult.target
                          ? 'In anticipo'
                          : 'PERFETTO!'}
                      )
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
                className="w-full sm:w-auto btn-print px-11 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center justify-center gap-3"
              >
                <Play className="w-7 h-7 fill-current" />
                AVVIA (SPAZIO)
              </button>
            )}

            {stage === 'running' && (
              <button
                type="button"
                onClick={stopTimer}
                className="w-full sm:w-auto btn-print px-12 py-4 rounded-xl bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-2xl sm:text-3xl font-bold inline-flex items-center justify-center gap-3"
              >
                <Square className="w-7 h-7 fill-current" />
                STOP! (SPAZIO)
              </button>
            )}

            {stage === 'revealed' && (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto btn-print px-9 py-4 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl font-bold inline-flex items-center justify-center gap-3"
              >
                {turnIndex + 1 < schedule.length ? 'PROSSIMO TURNO' : 'VAI AL PODIO'}
                <ArrowRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>

        {/* Lavagna Scarto Medio Provvisorio (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-4 sm:p-5">
          <h3 className="font-pub-title font-bold text-xl sm:text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
            Scarto Medio Provvisorio
          </h3>
          <div className="space-y-2.5">
            {sortedStats.map((st, idx) => {
              const isCurrent = st.team.id === currentTeam?.id && stage !== 'review';
              return (
                <div
                  key={st.team.id}
                  className={`rounded-xl p-3 border-2 flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                      : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className="font-pub-title font-bold text-lg leading-tight truncate"
                      style={{ color: isCurrent ? '#1a1714' : st.team.color }}
                    >
                      {idx + 1}° {st.team.name}
                    </div>
                    <div className="font-pub-mono text-[11px] opacity-75">
                      Prove: {st.attempts.length}/{st.totalScheduled}
                    </div>
                  </div>
                  <div className="font-pub-mono text-right shrink-0">
                    {st.avgDiff !== null ? (
                      <>
                        <div className="font-bold text-base text-[#d97706]">
                          Media: ±{st.avgDiff.toFixed(2)}s
                        </div>
                        <div className="text-[10px] opacity-75">
                          Ultimo: ±{st.attempts[st.attempts.length - 1].diff.toFixed(2)}s
                        </div>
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
