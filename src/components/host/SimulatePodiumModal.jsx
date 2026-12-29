import React, { useState } from 'react';
import { Trophy, X, Flame, Sparkles, ArrowUp, ArrowDown } from 'lucide-react';
import { getPodiumTable } from '../../config/gameRules';

export default function SimulatePodiumModal({
  teams = [],
  defaultIsLongGame = false,
  defaultGameName = null,
  doublePointsActive = false,
  onConfirm,
  onClose,
}) {
  const [orderedIds, setOrderedIds] = useState(teams.map((t) => t.id));
  const [isLongGame, setIsLongGame] = useState(defaultIsLongGame);

  const teamMap = teams.reduce((acc, t) => {
    acc[t.id] = t;
    return acc;
  }, {});

  const table = getPodiumTable(teams.length, isLongGame);
  const multiplier = doublePointsActive ? 2 : 1;

  const movePosition = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= orderedIds.length) return;
    const next = [...orderedIds];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderedIds(next);
  };

  const handleSelectTeamForRank = (rankIndex, selectedTeamId) => {
    const currentIndexOfSelected = orderedIds.indexOf(selectedTeamId);
    if (currentIndexOfSelected === -1 || currentIndexOfSelected === rankIndex) return;
    const next = [...orderedIds];
    [next[rankIndex], next[currentIndexOfSelected]] = [
      next[currentIndexOfSelected],
      next[rankIndex],
    ];
    setOrderedIds(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0d0b]/90 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl paper-card rounded-2xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <div>
            <h2 className="font-pub-title font-black text-3xl sm:text-4xl text-[#1a1714] leading-none flex items-center gap-2.5">
              <Trophy className="w-7 h-7 text-[#d97706]" />
              Assegna Podio della Sfida
            </h2>
            <p className="text-sm text-[#1a1714]/75 mt-1">
              Ordina le squadre dal 1° all&apos;ultimo posto per calcolare cl e penitenze.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border-2 border-[#1a1714] bg-[#ebe0c5] hover:bg-[#d97706] text-[#1a1714]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toggle Standard vs Sfida Lunga */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLongGame(false)}
              className={`px-3.5 py-1.5 rounded-lg font-pub-label text-sm font-bold uppercase border-2 transition ${
                !isLongGame
                  ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                  : 'bg-[#f3e9d2] text-[#1a1714] border-[#1a1714]/30'
              }`}
            >
              Sfida Standard
            </button>
            <button
              type="button"
              onClick={() => setIsLongGame(true)}
              className={`px-3.5 py-1.5 rounded-lg font-pub-label text-sm font-bold uppercase border-2 transition ${
                isLongGame
                  ? 'bg-[#c83e2b] text-[#f3e9d2] border-[#1a1714]'
                  : 'bg-[#f3e9d2] text-[#1a1714] border-[#1a1714]/30'
              }`}
            >
              Sfida Lunga (Kahoot)
            </button>
          </div>

          {doublePointsActive && (
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-2.5 py-0.5 text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              ALL-IN x2!
            </span>
          )}
        </div>

        {/* Righe Podio */}
        <div className="space-y-3 mb-6">
          {orderedIds.map((teamId, idx) => {
            const team = teamMap[teamId];
            const rule = table[idx];
            if (!team || !rule) return null;

            const clAward = rule.points * multiplier;

            return (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3"
              >
                <div
                  className={`w-11 h-11 rounded-lg border-2 border-[#1a1714] flex items-center justify-center font-pub-mono font-bold text-xl shrink-0 ${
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

                <select
                  value={teamId}
                  onChange={(e) => handleSelectTeamForRank(idx, e.target.value)}
                  className="flex-1 bg-white border-2 border-[#1a1714] rounded-lg px-3 py-2 text-base font-bold text-[#1a1714] focus:outline-none focus:border-[#d97706]"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.score || 0} cl)
                    </option>
                  ))}
                </select>

                <div className="text-right min-w-[120px] font-pub-mono">
                  <div className="text-base font-bold text-[#2f6f46]">+{clAward} cl</div>
                  {rule.penalty && (
                    <div
                      className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${
                        rule.penalty === 'heavy' ? 'text-[#c83e2b]' : 'text-[#92400e]'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      {rule.penalty === 'heavy' ? 'Pen. Pesante' : 'Pen. Leggera'}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePosition(idx, -1)}
                    className="p-1 rounded border border-[#1a1714] bg-[#f3e9d2] hover:bg-[#d97706] disabled:opacity-30 text-[#1a1714]"
                    aria-label="Sposta su"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedIds.length - 1}
                    onClick={() => movePosition(idx, 1)}
                    className="p-1 rounded border border-[#1a1714] bg-[#f3e9d2] hover:bg-[#d97706] disabled:opacity-30 text-[#1a1714]"
                    aria-label="Sposta giù"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Conferma */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-print px-5 py-2.5 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-sm font-bold"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirm({
                orderedTeamIds: orderedIds,
                isLongGame,
                gameName:
                  defaultGameName ||
                  (isLongGame ? 'Sfida Lunga (Test)' : 'Sfida Standard (Test)'),
              })
            }
            className="btn-print px-7 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold"
          >
            ASSEGNA PODIO E PUNTI
          </button>
        </div>
      </div>
    </div>
  );
}
