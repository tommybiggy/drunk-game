import React from 'react';
import {
  UserPlus,
  Users,
  Sparkles,
  Flame,
  Smartphone,
  Mic,
  Zap,
  Play,
  Bot,
  Trash2,
} from 'lucide-react';
import { GAME_CATEGORIES, getGamesByCategory } from '../../config/gamesRegistry';
import { drawRandomBaristaEvent, getPhaseById } from '../../config/gameRules';
import { normalizeTeams, normalizePlayers } from '../../utils/roomUtils';
import PenaltyModal from './PenaltyModal';
import EventModal from './EventModal';

const CATEGORY_ICONS = {
  phone: Smartphone,
  live: Mic,
  intermezzo: Zap,
};

export default function SandboxHub({
  room,
  onAddDummyTeam,
  onRemoveDummyTeams,
  onLaunchGame,
  onTriggerEvent,
  onApplyEventEffect,
  onClearEvent,
  onTestPenalty,
  onClearPenalties,
  onOpenDevicesModal,
}) {
  const teams = normalizeTeams(room);
  const players = normalizePlayers(room);
  const dummyTeamsCount = teams.filter((t) => t.isDummy).length;
  const activePhase = getPhaseById(room?.sandboxPhaseOverride || 1);

  return (
    <div className="px-4 py-4 pb-12 lg:px-8 max-w-[1640px] mx-auto space-y-5">
      {/* Intestazione Modalità Prova */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#d4c5a3]/30 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="font-pub-title font-black text-4xl sm:text-5xl text-[#f3e9d2] leading-none">
              Banco di Prova
            </h1>
            <span
              className="vintage-stamp px-3 py-0.5 text-xs bg-[#f3e9d2]"
              style={{ color: activePhase.stampInk }}
            >
              {activePhase.name}
            </span>
          </div>
          <p className="text-sm sm:text-base text-[#d4c5a3]">
            Tutti i dispositivi già collegati alla stanza <strong className="font-pub-mono text-[#f3e9d2]">{room.code}</strong> sono pronti: lancia qualsiasi sfida in 1 click!
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDevicesModal}
          className="btn-print px-4 py-2.5 rounded-xl bg-[#f3e9d2] text-[#1a1714] text-sm font-bold inline-flex items-center gap-2"
        >
          <Smartphone className="w-4 h-4 text-[#c83e2b]" />
          Gestisci QR &amp; Giocatori
        </button>
      </div>

      {/* Pannello Squadre & Manichini */}
      <section className="board-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#d97706]" />
            <h2 className="font-pub-title font-bold text-2xl text-[#f3e9d2]">
              Squadre Attive ({teams.length}/4)
            </h2>
            <span className="font-pub-mono text-xs bg-[#111915] border border-[#d4c5a3]/50 px-2.5 py-0.5 rounded text-[#d4c5a3]">
              {players.length} giocatori totali
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={teams.length >= 4}
              onClick={onAddDummyTeam}
              className="btn-print px-4 py-2 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] disabled:opacity-45 text-[#1a1714] text-sm font-bold inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4 text-[#c83e2b]" />
              {teams.length >= 4 ? 'Max 4 Squadre' : '+ Aggiungi Squadra Manichino'}
            </button>

            {dummyTeamsCount > 0 && (
              <button
                type="button"
                onClick={onRemoveDummyTeams}
                className="btn-print px-3.5 py-2 rounded-lg bg-[#c83e2b] text-[#f3e9d2] text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Rimuovi Bot
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {teams.map((team) => (
            <div
              key={team.id}
              className="rounded-xl bg-[#111915] border-2 p-3.5"
              style={{ borderColor: team.color }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="font-pub-label font-bold text-base uppercase truncate"
                  style={{ color: team.color }}
                >
                  {team.name}
                </span>
                {team.isDummy && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#26382f] text-[#d4c5a3] font-pub-mono text-[10px] font-bold">
                    <Bot className="w-3 h-3" />
                    BOT
                  </span>
                )}
              </div>

              {team.players.length === 0 ? (
                <p className="font-pub-mono text-xs text-[#d4c5a3]/55 italic">
                  Nessun telefono connesso
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {team.players.map((p) => (
                    <span
                      key={p.id}
                      className="px-2 py-0.5 rounded font-pub-mono text-xs font-bold bg-[#f3e9d2] text-[#1a1714]"
                    >
                      {p.nickname}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Sezione Test Sistema */}
      <section className="board-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-pub-title font-bold text-2xl text-[#f3e9d2]">
            Test Sistema &amp; Motore Barista
          </h2>
          <p className="text-xs sm:text-sm text-[#d4c5a3]">
            Verifica il sync live dei modali su proiettore e smartphone usando la{' '}
            <strong className="text-[#f3e9d2]">Fase {activePhase.id} ({activePhase.shortName})</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onTriggerEvent(drawRandomBaristaEvent(room.lastEventId))}
            className="btn-print px-5 py-3 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-sm sm:text-base font-bold inline-flex items-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            Testa Evento del Barista
          </button>

          <button
            type="button"
            onClick={() => onTestPenalty(activePhase.id)}
            className="btn-print px-5 py-3 rounded-xl bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-sm sm:text-base font-bold inline-flex items-center gap-2"
          >
            <Flame className="w-5 h-5" />
            Testa Penitenza Shot/Sorsi (Fase {activePhase.id})
          </button>
        </div>
      </section>

      {/* Catalogo Completo delle 11 Prove */}
      <div className="space-y-7 pb-8">
        {GAME_CATEGORIES.map((cat) => {
          const CatIcon = CATEGORY_ICONS[cat.id] || Sparkles;
          const catGames = getGamesByCategory(cat.id);

          return (
            <section key={cat.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#f3e9d2] border-2 border-[#1a1714] shadow-print-sm flex items-center justify-center text-[#1a1714]">
                    <CatIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-pub-title font-black text-2xl sm:text-3xl text-[#f3e9d2] leading-none">
                      {cat.title} ({catGames.length})
                    </h2>
                    <p className="text-xs sm:text-sm text-[#d4c5a3] mt-0.5">{cat.subtitle}</p>
                  </div>
                </div>
                <span className="vintage-stamp text-[#d4c5a3] px-2.5 py-0.5 text-xs bg-[#111915]">
                  {cat.badge}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {catGames.map((game) => {
                  const isReady = game.status === 'ready';
                  return (
                    <div
                      key={game.id}
                      className="paper-card rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="font-pub-mono text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-[#1a1714] text-[#f3e9d2]">
                            {game.format}
                          </span>

                          <div className="flex items-center gap-2">
                            {game.isLongGame && (
                              <span className="font-pub-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#d97706] text-[#1a1714] border border-[#1a1714]">
                                SFIDA LUNGA
                              </span>
                            )}
                            <span
                              className={`vintage-stamp px-2 py-0.5 text-[10px] bg-[#f3e9d2] ${
                                isReady ? 'text-[#2f6f46]' : 'text-[#8b4513]'
                              }`}
                            >
                              {isReady ? 'PRONTO' : 'IN SVILUPPO'}
                            </span>
                          </div>
                        </div>

                        <h3 className="font-pub-title font-black text-2xl text-[#1a1714] leading-tight mb-2">
                          {game.name}
                        </h3>

                        <p className="text-sm text-[#1a1714]/80 leading-relaxed">
                          {game.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t-2 border-dashed border-[#1a1714]/20 flex items-center justify-between gap-2">
                        <span className="font-pub-mono text-[11px] text-[#1a1714]/60">
                          {game.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => onLaunchGame(game)}
                          className={`btn-print px-4 py-2 rounded-lg text-sm font-bold inline-flex items-center gap-1.5 ${
                            isReady
                              ? 'bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714]'
                              : 'bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2]'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current" />
                          {isReady ? 'Avvia Test' : 'Testa Sync'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Modali di Test */}
      {room.activePenalties && room.activePenalties.length > 0 && (
        <PenaltyModal penalties={room.activePenalties} onClose={onClearPenalties} />
      )}

      {room.activeEvent && (
        <EventModal
          event={room.activeEvent}
          onApplyEffect={onApplyEventEffect}
          onClose={onClearEvent}
        />
      )}
    </div>
  );
}
