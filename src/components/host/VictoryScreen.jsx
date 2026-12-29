import React, { useEffect } from 'react';
import { Trophy, RotateCcw, Settings, Crown, Home } from 'lucide-react';
import BeerPint from './BeerPint';
import { playVictory } from '../../utils/soundEngine';

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 41) % 100}%`,
  delay: `${(i * 0.35) % 4}s`,
  dur: `${3.8 + (i % 4) * 0.7}s`,
  color: ['#d97706', '#c83e2b', '#f3e9d2', '#c99a2e', '#1e6f68'][i % 5],
}));

export default function VictoryScreen({ room, onRematch, onBackToLobby, onExitHome }) {
  useEffect(() => {
    playVictory();
  }, []);

  const teams = Object.values(room?.teams || {}).sort(
    (a, b) => Number(b.score || 0) - Number(a.score || 0)
  );
  const players = Object.values(room?.players || {});
  const winner = teams[0];

  if (!winner) return null;

  const winnerPlayers = players.filter((p) => p.teamId === winner.id);

  return (
    <div className="min-h-[calc(100vh-44px)] relative overflow-x-clip flex flex-col items-center justify-center px-5 py-6 pb-12">
      {/* Coriandoli vintage */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {CONFETTI_PIECES.map((c, idx) => (
          <span
            key={idx}
            className="absolute top-0 w-3 h-5 border border-[#1a1714] animate-confettiFall"
            style={{
              left: c.left,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.dur,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto text-center">
        <div className="mb-4">
          <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-4 py-1 text-sm">
            PINTA COLMA &bull; CAMPIONI DI CAPODANNO
          </span>
        </div>

        <h1 className="font-pub-title font-black text-6xl sm:text-8xl text-[#f3e9d2] leading-none mb-3">
          Vittoria!
        </h1>

        <div className="inline-flex items-center justify-center gap-3 paper-card rounded-2xl px-8 py-4 mb-6">
          <Crown className="w-9 h-9 text-[#d97706]" />
          <h2
            className="font-pub-title font-black text-4xl sm:text-6xl leading-none"
            style={{ color: winner.color }}
          >
            {winner.name}
          </h2>
          <Crown className="w-9 h-9 text-[#d97706]" />
        </div>

        {winnerPlayers.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {winnerPlayers.map((p) => (
              <span
                key={p.id}
                className="px-4 py-1.5 rounded-lg bg-[#f3e9d2] border-2 border-[#1a1714] shadow-print-sm font-pub-mono font-bold text-[#1a1714] text-sm"
              >
                {p.nickname}
              </span>
            ))}
          </div>
        )}

        {/* Podio Finale */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10 items-end justify-center">
          {teams.map((team, idx) => {
            const teamMembers = players.filter((p) => p.teamId === team.id);
            return (
              <div
                key={team.id}
                className={idx === 0 ? 'lg:-translate-y-4' : ''}
              >
                <BeerPint
                  team={team}
                  players={teamMembers}
                  targetCl={room.targetCl}
                  isLeader={idx === 0}
                  rank={idx + 1}
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onRematch}
            className="btn-print px-8 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
          >
            <RotateCcw className="w-7 h-7" />
            RIVINCITA SUBITO
          </button>

          <button
            type="button"
            onClick={onBackToLobby}
            className="btn-print px-6 py-4 rounded-xl bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2"
          >
            <Settings className="w-5 h-5" />
            Torna in Lobby
          </button>

          {onExitHome && (
            <button
              type="button"
              onClick={onExitHome}
              className="btn-print px-6 py-4 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-xl font-bold inline-flex items-center gap-2"
            >
              <Home className="w-5 h-5 text-[#d97706]" />
              Home
            </button>
          )}
        </div>

        <p className="mt-6 font-pub-mono text-xs text-[#d4c5a3] flex items-center justify-center gap-2">
          <Trophy className="w-4 h-4 text-[#d97706]" />
          PARTITA COMPLETATA IN {room.roundCount || 0} ROUND &bull; TRAGUARDO {room.targetCl} CL
        </p>
      </div>
    </div>
  );
}
