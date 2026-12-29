import React, { useState } from 'react';
import {
  Trophy,
  ArrowUp,
  ArrowDown,
  Flame,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { getPodiumTable } from '../../config/gameRules';

/**
 * Schermata finale riutilizzabile per tutte le 5 sfide standard.
 * Mostra la classifica calcolata con evidenziazione dei pari merito,
 * permette all'Host di invertire manualmente l'ordine prima del tasto "CONFERMA PODIO".
 */
export default function RankingReview({
  title = 'Classifica della Prova',
  subtitle = 'Controlla il podio prima di assegnare i cl e le penitenze.',
  rankedEntries = [],
  isLongGame = false,
  doublePointsActive = false,
  onConfirm,
}) {
  const [entries, setEntries] = useState(rankedEntries);

  const table = getPodiumTable(entries.length, isLongGame);
  const multiplier = doublePointsActive ? 2 : 1;

  // Rileva eventuali squadre con lo stesso punteggio/metrica numerica
  const scoreCounts = entries.reduce((acc, item) => {
    const key = String(item.numericScore);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const hasAnyTie = Object.values(scoreCounts).some((count) => count > 1);

  const swapRows = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    [next[index], next[target]] = [next[target], next[index]];
    setEntries(next);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8">
        {/* Header */}
        <div className="text-center mb-6 pb-4 border-b-2 border-dashed border-[#1a1714]/25">
          <div className="mb-2">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              FINE PROVA &bull; VERIFICA PODIO
            </span>
          </div>
          <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-none">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[#1a1714]/75 mt-1.5">{subtitle}</p>
        </div>

        {/* Avviso Pari Merito se presente */}
        {hasAnyTie && (
          <div className="mb-5 rounded-xl bg-[#d97706]/20 border-2 border-[#1a1714] px-4 py-3 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-[#c83e2b] shrink-0" />
            <p className="text-sm font-bold text-[#1a1714]">
              Rilevato un <strong>pari merito</strong>! Usa le frecce <span className="font-pub-mono">↑ / ↓</span> qui sotto se vuoi invertire l&apos;ordine prima di confermare il podio.
            </p>
          </div>
        )}

        {/* Lista Podio con controlli di inversione manuale */}
        <div className="space-y-3 mb-7">
          {entries.map((entry, idx) => {
            const rule = table[idx] || { rank: idx + 1, points: 0, penalty: null };
            const clPreview = rule.points * multiplier;
            const isTied = scoreCounts[String(entry.numericScore)] > 1;

            return (
              <div
                key={entry.team.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5"
                style={{ borderLeftWidth: '8px', borderLeftColor: entry.team.color }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-lg border-2 border-[#1a1714] flex items-center justify-center font-pub-mono font-bold text-2xl shrink-0 ${
                      idx === 0
                        ? 'bg-[#d97706] text-[#1a1714]'
                        : idx === 1
                          ? 'bg-[#f3e9d2] text-[#1a1714]'
                          : idx === 2
                            ? 'bg-[#b08968] text-[#1a1714]'
                            : 'bg-[#c83e2b] text-[#f3e9d2]'
                    }`}
                  >
                    {idx + 1}°
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-pub-title font-black text-2xl text-[#1a1714] truncate">
                        {entry.team.name}
                      </span>
                      {isTied && (
                        <span className="font-pub-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#c83e2b] text-[#f3e9d2]">
                          PARI MERITO
                        </span>
                      )}
                    </div>
                    <div className="font-pub-mono text-sm font-bold text-[#7c5a37]">
                      Risultato: {entry.metricLabel}
                    </div>
                  </div>
                </div>

                {/* Preview punti/penitenza + frecce inversione */}
                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right font-pub-mono">
                    <div className="text-lg font-bold text-[#2f6f46]">
                      +{clPreview} cl
                      {multiplier > 1 ? ' (x2)' : ''}
                    </div>
                    {rule.penalty && (
                      <div
                        className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase ${
                          rule.penalty === 'heavy' ? 'text-[#c83e2b]' : 'text-[#92400e]'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        {rule.penalty === 'heavy' ? 'Pen. Pesante' : 'Pen. Leggera'}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => swapRows(idx, -1)}
                      className="p-1.5 rounded border-2 border-[#1a1714] bg-[#f3e9d2] hover:bg-[#d97706] disabled:opacity-30 text-[#1a1714]"
                      title="Sposta su"
                      aria-label="Sposta su"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === entries.length - 1}
                      onClick={() => swapRows(idx, 1)}
                      className="p-1.5 rounded border-2 border-[#1a1714] bg-[#f3e9d2] hover:bg-[#d97706] disabled:opacity-30 text-[#1a1714]"
                      title="Sposta giù"
                      aria-label="Sposta giù"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tasto definitivo CONFERMA PODIO */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() =>
              onConfirm(
                entries.map((e) => e.team.id),
                entries.map((e, i) => `${i + 1}° ${e.team.name} (${e.metricLabel})`).join(' • ')
              )
            }
            className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
          >
            <Trophy className="w-7 h-7" />
            CONFERMA PODIO
            <CheckCircle2 className="w-7 h-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
