import React from 'react';
import { Tv, Smartphone, Beer } from 'lucide-react';
import { getPhaseFromProgress } from '../../config/gameRules';

/**
 * Vista Telefono coerente in stile Pub Vintage durante tutte le 7 prove
 * Dal Vivo e Intermezzi (che non richiedono l'uso dello smartphone).
 */
export default function LiveGamePlayerView({ game, room, session }) {
  const teams = Object.values(room?.teams || {});
  const myTeam = teams.find((t) => t.id === session?.teamId);
  const maxCl = Math.max(0, ...teams.map((t) => Number(t.score || 0)));
  const phase = getPhaseFromProgress(
    maxCl,
    room?.targetCl || 150,
    room?.isSandbox ? room.sandboxPhaseOverride : null
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-7">
      <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <span className="font-pub-mono text-xs font-bold text-[#1a1714]/75">
            STANZA {room.code}
          </span>
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-2.5 py-0.5 text-[11px]">
            {game?.badge || 'DAL VIVO'}
          </span>
        </div>

        {/* Emblema proiettore */}
        <div className="w-16 h-16 mx-auto rounded-full bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-4">
          <Tv className="w-8 h-8" />
        </div>

        {/* Titolo prova */}
        <h1 className="font-pub-title font-black text-3xl sm:text-4xl text-[#1a1714] leading-tight mb-4">
          {game?.name || 'Prova al Bancone'}
        </h1>

        {/* Messaggio grande obbligatorio */}
        <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-5 mb-5 shadow-print-sm">
          <div className="inline-flex items-center gap-1.5 font-pub-mono text-[11px] uppercase text-[#d97706] mb-1.5">
            <Smartphone className="w-3.5 h-3.5" />
            Modalità Tavolo
          </div>
          <p className="font-pub-label font-bold text-2xl sm:text-3xl uppercase tracking-wider leading-tight text-[#f3e9d2]">
            TELEFONI SUL TAVOLO — GUARDA IL PROIETTORE
          </p>
        </div>

        {/* Promemoria regola in 1 riga */}
        {game?.shortRule && (
          <p className="text-sm font-semibold text-[#1a1714]/85 bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/35 rounded-xl px-4 py-3 mb-5">
            {game.shortRule}
          </p>
        )}

        {/* Footer squadra + fase */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t-2 border-dashed border-[#1a1714]/25 font-pub-mono text-xs">
          {myTeam ? (
            <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: myTeam.color }}>
              <Beer className="w-4 h-4" />
              {myTeam.name}
            </span>
          ) : (
            <span className="text-[#1a1714]/60">{session?.nickname}</span>
          )}
          <span className="font-bold text-[#7c5a37] uppercase">Fase {phase.id}</span>
        </div>
      </div>
    </div>
  );
}
