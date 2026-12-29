import React, { useState, useMemo } from 'react';
import { Eye, RefreshCw, Sparkles } from 'lucide-react';
import holySheepData from '../../data/holysheep.json';
import { drawUnique } from '../../utils/deckManager';
import RankingReview from '../shared/RankingReview';

const ROUNDS_PER_TEAM = 2;

const OUTCOME_TOKENS = [
  { label: '1° Tentativo', points: 3, bg: 'bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2]' },
  { label: '2° Tentativo', points: 2, bg: 'bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714]' },
  { label: '3° Tentativo', points: 1, bg: 'bg-[#ebe0c5] hover:bg-[#dfceaa] text-[#1a1714]' },
  { label: 'Fallito', points: 0, bg: 'bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2]' },
];

function pickPairForRound(team, roundNumber) {
  const roster = (team?.players || []).map((p) => p.nickname).filter(Boolean);
  if (roster.length < 2) return null;
  if (roster.length === 2) return [roster[0], roster[1]];
  if (roster.length === 3) {
    return roundNumber === 1 ? [roster[0], roster[1]] : [roster[1], roster[2]];
  }
  const offset = ((roundNumber - 1) * 2) % roster.length;
  const first = roster[offset];
  const second = roster[(offset + 1) % roster.length];
  return [first, second];
}

export default function TelepatiaHolySheep({
  teams = [],
  doublePointsActive = false,
  onCompleteRanking,
}) {
  // Genera 2 giri completi con coppie suggerite dal roster della squadra
  const schedule = useMemo(() => {
    const list = [];
    for (let r = 1; r <= ROUNDS_PER_TEAM; r += 1) {
      teams.forEach((team) =>
        list.push({
          round: r,
          team,
          pair: pickPairForRound(team, r),
        })
      );
    }
    return list;
  }, [teams]);

  const [turnIdx, setTurnIdx] = useState(0);
  const [prompt, setPrompt] = useState(() => drawUnique('holysheep', holySheepData));
  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [done, setDone] = useState(false);

  const currentTurn = schedule[turnIdx];

  const handleRecordOutcome = (points) => {
    const teamId = currentTurn.team.id;
    setScores((prev) => ({
      ...prev,
      [teamId]: (prev[teamId] || 0) + points,
    }));

    if (turnIdx + 1 < schedule.length) {
      setTurnIdx((i) => i + 1);
      setPrompt(drawUnique('holysheep', holySheepData));
    } else {
      setDone(true);
    }
  };

  if (done) {
    const sorted = [...teams].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scores[t.id] || 0,
      metricLabel: `${scores[t.id] || 0} pt`,
    }));

    return (
      <RankingReview
        title="Podio — Telepatia da Sbronzi"
        subtitle="Classifica finale dopo 2 round a testa."
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Carta principale (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Eye className="w-3.5 h-3.5" />
              TELEPATIA (HOLY SHEEP)
            </span>
            <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
              GIRO {currentTurn.round}/{ROUNDS_PER_TEAM} &bull; TURNO {turnIdx + 1}/{schedule.length}
            </span>
          </div>

          <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37]">
            Una coppia si guarda negli occhi
          </div>
          <h2
            className="font-pub-title font-black text-4xl sm:text-5xl leading-tight mb-2"
            style={{ color: currentTurn.team.color }}
          >
            {currentTurn.team.name}
          </h2>

          {currentTurn.pair && (
            <div className="inline-block mb-4 px-4 py-1.5 rounded-xl bg-[#d97706] text-[#1a1714] border-2 border-[#1a1714] font-pub-mono font-bold text-base sm:text-lg">
              👀 Coppia: {currentTurn.pair[0]} &amp; {currentTurn.pair[1]}
            </div>
          )}

          {/* Spunto estratto */}
          <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] shadow-print-sm px-6 py-10 mb-4">
            <div className="inline-flex items-center gap-1.5 font-pub-mono text-xs uppercase text-[#d97706] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Spunto da dire all&apos;unisono
            </div>
            <p className="font-pub-title font-black text-3xl sm:text-5xl text-[#f3e9d2] leading-tight">
              &ldquo;{prompt}&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <p className="text-xs sm:text-sm font-semibold text-[#1a1714]/75">
              Contate 3-2-1 e urlate la parola insieme! Se sbagliate provate a convergere fino al 3° tentativo.
            </p>
            <button
              type="button"
              onClick={() => setPrompt(drawUnique('holysheep', holySheepData))}
              className="btn-print px-3 py-1.5 rounded-lg bg-[#ebe0c5] text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Cambia Spunto
            </button>
          </div>

          {/* 4 gettoni pub per l'esito */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {OUTCOME_TOKENS.map((tok) => (
              <button
                key={tok.label}
                type="button"
                onClick={() => handleRecordOutcome(tok.points)}
                className={`btn-print rounded-xl py-4 px-3 flex flex-col items-center justify-center gap-1 ${tok.bg}`}
              >
                <span className="text-base sm:text-lg font-bold leading-tight">{tok.label}</span>
                <span className="font-pub-mono text-xs font-bold opacity-90">
                  {tok.points > 0 ? `+${tok.points} pt` : '0 pt'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tabellina Punteggi Live a lato (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-5">
          <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
            Tabellina Telepatia
          </h3>
          <div className="space-y-2.5">
            {[...teams]
              .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))
              .map((t, idx) => {
                const isCurrent = t.id === currentTurn.team.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-xl p-3.5 border-2 flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                        : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-pub-mono text-xs font-bold opacity-70">
                        {idx + 1}°
                      </span>
                      <span
                        className="font-pub-title font-bold text-lg"
                        style={{ color: isCurrent ? '#1a1714' : t.color }}
                      >
                        {t.name}
                      </span>
                    </div>
                    <span className="font-pub-mono font-bold text-xl text-[#d97706]">
                      {scores[t.id] || 0} pt
                    </span>
                  </div>
                );
              })}
          </div>
        </aside>
      </div>
    </div>
  );
}
