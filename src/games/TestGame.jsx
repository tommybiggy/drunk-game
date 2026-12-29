import React, { useState } from 'react';
import { Gamepad2, Shuffle, Trophy, ArrowLeft, Sparkles } from 'lucide-react';

/**
 * Minigioco placeholder in `src/games/` per verificare l'intero flusso
 * Hub -> Minigioco -> Podio -> Aggiornamento Pinte + Penitenze.
 */
export default function TestGame({
  mode = 'host',
  room,
  session,
  onCompletePodium,
  onCancel,
}) {
  const teams = Object.values(room?.teams || {}).sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const [selectedOrder, setSelectedOrder] = useState(teams.map((t) => t.id));

  if (mode === 'player') {
    const myTeam = teams.find((t) => t.id === session?.teamId);
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-5 text-center">
        <div className="w-full max-w-md rounded-3xl bg-[#1c1612] border border-amber-500/40 p-6 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 mb-4">
            <Gamepad2 className="w-9 h-9" />
          </div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-amber-400 mb-1">
            Minigioco Attivo
          </div>
          <h1 className="font-display-pub text-4xl text-white mb-2">
            SFIDA TEST DEL BANCONE
          </h1>
          <p className="text-sm text-amber-100/80 leading-relaxed mb-5">
            Occhi sul proiettore! Quando l&apos;Host assegnerà il podio di questa sfida test, la tua
            pinta e le eventuali penitenze si aggiorneranno automaticamente qui.
          </p>
          {myTeam && (
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border font-extrabold text-sm"
              style={{
                borderColor: `${myTeam.color}77`,
                backgroundColor: `${myTeam.color}22`,
                color: myTeam.color,
              }}
            >
              In gara per: {myTeam.name}
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleRandomize = () => {
    const shuffled = [...selectedOrder].sort(() => Math.random() - 0.5);
    setSelectedOrder(shuffled);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 max-w-4xl mx-auto">
      <div className="w-full rounded-3xl bg-[#1c1612]/95 border-2 border-amber-500/40 p-7 sm:p-9 shadow-[0_0_60px_rgba(245,158,11,0.18)]">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-amber-200 text-sm font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Torna al Bancone
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Modulo src/games/TestGame.jsx
          </span>
        </div>

        <div className="text-center mb-7">
          <h1 className="font-display-pub text-5xl sm:text-6xl text-white leading-none mb-2">
            SFIDA TEST DEL BANCONE
          </h1>
          <p className="text-amber-200/75 text-base max-w-xl mx-auto">
            Questo è il componente segnaposto dentro <code className="text-amber-300">src/games/</code>.
            Mescola l&apos;ordine di arrivo qui sotto e chiudi la sfida per testare punti, fasi e penitenze!
          </p>
        </div>

        <div className="space-y-3 mb-7 max-w-xl mx-auto">
          {selectedOrder.map((teamId, idx) => {
            const team = teams.find((t) => t.id === teamId);
            if (!team) return null;
            return (
              <div
                key={team.id}
                className="flex items-center justify-between rounded-2xl bg-[#120e0b] border border-white/10 px-5 py-3.5"
              >
                <div className="flex items-center gap-4">
                  <span className="font-display-pub text-3xl text-amber-400 w-10">
                    {idx + 1}°
                  </span>
                  <span
                    className="font-extrabold text-xl"
                    style={{ color: team.color }}
                  >
                    {team.name}
                  </span>
                </div>
                <span className="text-sm font-bold text-amber-200/60">
                  Attuale: {team.score || 0} cl
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#2a211a] hover:bg-[#382c23] border border-amber-500/35 text-amber-200 font-bold transition"
          >
            <Shuffle className="w-5 h-5 text-amber-400" />
            Mescola Classifica Casuale
          </button>

          <button
            type="button"
            onClick={() =>
              onCompletePodium({
                orderedTeamIds: selectedOrder,
                isLongGame: false,
                gameName: 'Sfida Test del Bancone',
              })
            }
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-[#120e0b] font-display-pub text-3xl tracking-wider shadow-lg transition"
          >
            <Trophy className="w-6 h-6" />
            CONCLUDI E ASSEGNA PODIO
          </button>
        </div>
      </div>
    </div>
  );
}
