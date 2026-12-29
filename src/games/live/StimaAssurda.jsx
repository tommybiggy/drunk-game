import React, { useState, useMemo, useEffect } from 'react';
import { HelpCircle, Eye, ArrowRight, Sparkles } from 'lucide-react';
import stimaData from '../../data/stima.json';
import { drawMultipleUnique } from '../../utils/deckManager';
import { playTick, playReveal } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const TOTAL_QUESTIONS = 5;

export default function StimaAssurda({
  teams = [],
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const questions = useMemo(
    () => drawMultipleUnique('stima', stimaData, TOTAL_QUESTIONS),
    []
  );

  const [qIndex, setQIndex] = useState(0);
  const [guesses, setGuesses] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: '' }), {})
  );
  const [stage, setStage] = useState('input'); // 'input' | 'revealing' | 'revealed' | 'review'
  const [displayAnswer, setDisplayAnswer] = useState(0);
  const [roundAwards, setRoundAwards] = useState({}); // { [teamId]: { pts, diff, guess } }
  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const currentQ = questions[qIndex];

  const allValid = teams.every((t) => {
    const raw = String(guesses[t.id] ?? '').replace(',', '.').trim();
    return raw !== '' && !Number.isNaN(Number(raw));
  });

  const handleReveal = () => {
    if (!allValid || !currentQ) return;

    const target = Number(currentQ.answer);
    const parsed = teams.map((t) => {
      const val = Number(String(guesses[t.id]).replace(',', '.').trim());
      return {
        teamId: t.id,
        guess: val,
        diff: Math.abs(val - target),
      };
    });

    const sortedDiffs = [...parsed].sort((a, b) => a.diff - b.diff);
    const bestDiff = sortedDiffs[0]?.diff;
    const secondCandidate = sortedDiffs.find((item) => item.diff > bestDiff);
    const secondDiff = secondCandidate ? secondCandidate.diff : null;

    const awardsMap = {};
    const nextScores = { ...scores };

    parsed.forEach((item) => {
      let pts = 0;
      if (teams.length <= 2) {
        if (item.diff === bestDiff) pts = 1;
      } else {
        if (item.diff === bestDiff) pts = 2;
        else if (secondDiff !== null && item.diff === secondDiff) pts = 1;
      }
      awardsMap[item.teamId] = { ...item, pts };
      nextScores[item.teamId] = (nextScores[item.teamId] || 0) + pts;
    });

    setRoundAwards(awardsMap);
    setScores(nextScores);
    setStage('revealing');
  };

  // Animazione di reveal progressivo del numero esatto
  useEffect(() => {
    if (stage !== 'revealing' || !currentQ) return undefined;
    const target = Number(currentQ.answer);
    const steps = 16;
    let step = 0;

    const interval = setInterval(() => {
      step += 1;
      if (step >= steps) {
        setDisplayAnswer(target);
        setStage('revealed');
        playReveal();
        clearInterval(interval);
      } else {
        if (step % 2 === 0) playTick();
        const ratio = step / steps;
        const jitter = (Math.random() - 0.5) * Math.max(2, target * 0.25) * (1 - ratio);
        const val = Math.max(0, Math.round(target * ratio + jitter));
        setDisplayAnswer(val);
      }
    }, 55);

    return () => clearInterval(interval);
  }, [stage, currentQ]);

  const handleNextQuestion = () => {
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setGuesses(teams.reduce((acc, t) => ({ ...acc, [t.id]: '' }), {}));
      setRoundAwards({});
      setStage('input');
    } else {
      setStage('review');
    }
  };

  if (stage === 'review') {
    const sorted = [...teams].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scores[t.id] || 0,
      metricLabel: `${scores[t.id] || 0} pt`,
    }));

    return (
      <RankingReview
        title="Podio — Stima Assurda"
        subtitle={`Classifica finale dopo ${questions.length} domande numeriche.`}
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Domanda & Input Squadre (8 col) */}
        <div className="lg:col-span-8 paper-card coaster-frame rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <HelpCircle className="w-3.5 h-3.5" />
              STIMA ASSURDA
            </span>
            <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
              DOMANDA {qIndex + 1} DI {questions.length}
            </span>
          </div>

          {/* Quesito grande */}
          <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] px-6 py-7 mb-5 text-center shadow-print-sm">
            <div className="inline-block font-pub-mono text-xs font-bold uppercase px-3 py-1 rounded bg-[#d97706] text-[#1a1714] mb-3">
              UNITÀ DI MISURA: {currentQ?.unit}
            </div>
            <h2 className="font-pub-title font-black text-2xl sm:text-4xl text-[#f3e9d2] leading-snug">
              {currentQ?.question}
            </h2>
          </div>

          {/* Box Reveal risposta esatta + FunFact */}
          {(stage === 'revealing' || stage === 'revealed') && (
            <div className="rounded-2xl bg-[#ebe0c5] border-[3px] border-[#1a1714] p-5 mb-5 text-center">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                Risposta Esatta
              </div>
              <div className="font-pub-mono font-bold text-5xl sm:text-6xl text-[#c83e2b] my-1">
                {displayAnswer.toLocaleString('it-IT')}{' '}
                <span className="text-2xl text-[#1a1714]">{currentQ?.unit}</span>
              </div>
              {stage === 'revealed' && currentQ?.funFact && (
                <p className="text-sm font-semibold text-[#1a1714]/85 mt-2 flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
                  {currentQ.funFact}
                </p>
              )}
            </div>
          )}

          {/* Box numerici per ogni squadra */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
            {teams.map((team) => {
              const award = roundAwards[team.id];
              return (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5"
                  style={{ borderLeftWidth: '8px', borderLeftColor: team.color }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-pub-title font-black text-lg text-[#1a1714]">
                      {team.name}
                    </span>
                    {stage === 'revealed' && award && (
                      <span
                        className={`font-pub-mono text-xs font-bold px-2 py-0.5 rounded ${
                          award.pts > 0
                            ? 'bg-[#2f6f46] text-[#f3e9d2]'
                            : 'bg-[#1a1714]/15 text-[#1a1714]'
                        }`}
                      >
                        {award.pts > 0 ? `+${award.pts} pt` : '0 pt'}
                      </span>
                    )}
                  </div>

                  {stage === 'input' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="any"
                        value={guesses[team.id]}
                        onChange={(e) =>
                          setGuesses((prev) => ({ ...prev, [team.id]: e.target.value }))
                        }
                        placeholder="Inserisci stima..."
                        className="w-full rounded-lg bg-white border-2 border-[#1a1714] px-3 py-2 font-pub-mono font-bold text-lg text-[#1a1714] focus:outline-none focus:border-[#d97706]"
                      />
                      <span className="font-pub-mono text-xs font-bold text-[#7c5a37] shrink-0">
                        {currentQ?.unit}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between font-pub-mono">
                      <span className="text-xl font-bold text-[#1a1714]">
                        {award?.guess?.toLocaleString('it-IT')} {currentQ?.unit}
                      </span>
                      <span className="text-xs font-bold text-[#7c5a37]">
                        distanza: {award?.diff?.toLocaleString('it-IT')}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* CTA */}
          <div className="flex justify-center">
            {stage === 'input' && (
              <button
                type="button"
                disabled={!allValid}
                onClick={handleReveal}
                className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] disabled:opacity-45 text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
              >
                <Eye className="w-6 h-6" />
                SVELA RISPOSTA
              </button>
            )}

            {stage === 'revealed' && (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="btn-print px-9 py-4 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl font-bold inline-flex items-center gap-2.5"
              >
                {qIndex + 1 < questions.length ? 'PROSSIMA DOMANDA' : 'VAI AL PODIO'}
                <ArrowRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>

        {/* Classifica provvisoria a lato (4 col) */}
        <aside className="lg:col-span-4 board-panel rounded-2xl p-5">
          <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-2 pb-2 border-b border-[#d4c5a3]/30">
            Classifica Stime
          </h3>
          <p className="font-pub-mono text-[11px] text-[#d4c5a3] mb-3">
            {teams.length <= 2
              ? 'Più vicina: +1 pt per domanda'
              : '1ª più vicina: +2 pt • 2ª: +1 pt'}
          </p>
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
                  <span className="font-pub-mono font-bold text-xl text-[#d97706]">
                    {scores[t.id] || 0} pt
                  </span>
                </div>
              ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
