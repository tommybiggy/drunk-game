import React, { useState } from 'react';
import {
  Wrench,
  Radio,
  ArrowLeft,
  Trophy,
  Users,
  Smartphone,
} from 'lucide-react';
import { getPhaseFromProgress } from '../config/gameRules';
import { normalizeTeams, normalizePlayers } from '../utils/roomUtils';
import SimulatePodiumModal from '../components/host/SimulatePodiumModal';

/**
 * Componente mostrato sia su Host (proiettore) sia automaticamente sui Telefoni
 * quando viene lanciata una sfida del registro ancora in stato `placeholder`.
 * Permette di verificare subito il sync real-time di `activeGame` tra PC e smartphone.
 */
export default function GamePlaceholder({
  mode = 'host',
  game,
  room,
  session,
  onCompletePodium,
  onCancel,
}) {
  const [showPodiumModal, setShowPodiumModal] = useState(false);

  const teams = normalizeTeams(room);
  const players = normalizePlayers(room);
  const maxCl = Math.max(0, ...teams.map((t) => t.score));
  const phase = getPhaseFromProgress(
    maxCl,
    room?.targetCl || 150,
    room?.isSandbox ? room.sandboxPhaseOverride : null
  );

  // =========================================================================
  // VISTA TELEFONO (PLAYER)
  // =========================================================================
  if (mode === 'player') {
    const myTeam = teams.find((t) => t.id === session?.teamId);

    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="font-pub-mono text-xs font-bold text-[#1a1714]/70">
              STANZA {room.code}
            </span>
            <span className="vintage-stamp text-[#c83e2b] px-2.5 py-0.5 text-[11px] bg-[#f3e9d2]">
              {game?.badge || 'PROVA'}
            </span>
          </div>

          <div className="w-16 h-16 mx-auto rounded-full bg-[#111915] border-2 border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-4">
            <Smartphone className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-1.5 font-pub-mono text-xs font-bold uppercase text-[#2f6f46] mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Sincronizzato Live
          </div>

          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight mb-2">
            Prova attiva: {game?.name || room.activeGame}
          </h1>

          <div className="inline-block vintage-stamp text-[#8b4513] px-3 py-1 text-xs bg-[#ebe0c5] my-2">
            IN ATTESA SVILUPPO
          </div>

          {game?.description && (
            <p className="text-sm text-[#1a1714]/80 leading-relaxed mt-3 mb-5">
              {game.description}
            </p>
          )}

          <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/35 p-3.5 text-left font-pub-mono text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#1a1714]/65">FORMATO:</span>
              <span className="font-bold text-[#1a1714]">{game?.format || 'Standard'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#1a1714]/65">FASE ATTIVA:</span>
              <span className="font-bold text-[#c83e2b]">{phase.shortName}</span>
            </div>
            {myTeam && (
              <div className="flex justify-between">
                <span className="text-[#1a1714]/65">LA TUA SQUADRA:</span>
                <span className="font-bold" style={{ color: myTeam.color }}>
                  {myTeam.name}
                </span>
              </div>
            )}
          </div>

          <p className="mt-4 text-xs text-[#1a1714]/65 font-medium">
            Attendi che l&apos;Host chiuda la prova o passi alla prossima sfida sul proiettore.
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA HOST (PROIETTORE)
  // =========================================================================
  return (
    <div className="px-5 py-8 lg:px-10 max-w-5xl mx-auto">
      <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-10">
        {/* Top metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-dashed border-[#1a1714]/25 mb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="vintage-stamp text-[#c83e2b] px-3 py-0.5 text-xs bg-[#f3e9d2]">
              {game?.badge || 'PROVA'}
            </span>
            <span className="vintage-stamp text-[#8b4513] px-3 py-0.5 text-xs bg-[#ebe0c5]">
              IN SVILUPPO
            </span>
            {game?.isLongGame && (
              <span className="font-pub-mono text-xs font-bold uppercase px-2.5 py-1 rounded bg-[#d97706] text-[#1a1714] border border-[#1a1714]">
                SFIDA LUNGA (PUNTI MAGGIORATI)
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-2 font-pub-mono text-xs font-bold bg-[#111915] text-[#f3e9d2] px-3 py-1.5 rounded-lg">
            <Radio className="w-3.5 h-3.5 text-[#d97706] animate-pulse" />
            activeGame: &quot;{room.activeGame}&quot;
          </span>
        </div>

        {/* Titolo e descrizione */}
        <div className="text-center mb-7">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#111915] border-2 border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-4">
            <Wrench className="w-8 h-8" />
          </div>

          <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37] mb-1">
            {game?.format} &bull; {phase.name}
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-3">
            {game?.name || room.activeGame}
          </h1>

          <p className="text-base sm:text-lg text-[#1a1714]/80 max-w-2xl mx-auto leading-relaxed">
            {game?.description}
          </p>
        </div>

        {/* Stato Sync con i Telefoni Connessi */}
        <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 mb-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="font-pub-label font-bold text-sm uppercase text-[#1a1714] inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-[#c83e2b]" />
              Verifica Sync Router ({players.length} giocatori connessi)
            </span>
            <span className="font-pub-mono text-xs font-bold text-[#2f6f46]">
              Tutti i telefoni mostrano questa prova in tempo reale
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {teams.map((t) => {
              const members = players.filter((p) => p.teamId === t.id);
              return (
                <div
                  key={t.id}
                  className="rounded-lg bg-[#f3e9d2] border-2 p-2.5"
                  style={{ borderColor: t.color }}
                >
                  <div
                    className="font-pub-label font-bold text-sm uppercase truncate"
                    style={{ color: t.color }}
                  >
                    {t.name}
                  </div>
                  <div className="font-pub-mono text-[11px] text-[#1a1714]/70 mt-0.5">
                    {members.length === 0
                      ? '0 connessi'
                      : members.map((m) => m.nickname).join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pulsanti Azione */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="btn-print px-6 py-3.5 rounded-xl bg-[#ebe0c5] hover:bg-[#e1d2b0] text-[#1a1714] text-lg font-bold inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            {room.isSandbox ? 'Torna al Menu Prove' : 'Torna al Bancone'}
          </button>

          <button
            type="button"
            onClick={() => setShowPodiumModal(true)}
            className="btn-print px-7 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-lg font-bold inline-flex items-center gap-2"
          >
            <Trophy className="w-5 h-5" />
            Simula Fine Prova (Assegna Podio)
          </button>
        </div>
      </div>

      {showPodiumModal && (
        <SimulatePodiumModal
          teams={teams}
          defaultIsLongGame={Boolean(game?.isLongGame)}
          defaultGameName={game?.name || 'Prova al Bancone'}
          doublePointsActive={Boolean(room.doublePointsNextRound)}
          onConfirm={async (payload) => {
            setShowPodiumModal(false);
            await onCompletePodium(payload);
          }}
          onClose={() => setShowPodiumModal(false)}
        />
      )}
    </div>
  );
}
