import React, { useState, useMemo } from 'react';
import {
  Beer,
  Trophy,
  Sparkles,
  Gamepad2,
  Smartphone,
  ChevronDown,
  X,
  Zap,
  Home,
  Dices,
} from 'lucide-react';
import { getPhaseFromProgress, drawRandomBaristaEvent } from '../../config/gameRules';
import { GAME_CATEGORIES, getGamesByCategory } from '../../config/gamesRegistry';
import { normalizeTeams, getRealPlayersCount } from '../../utils/roomUtils';
import { pickRecommendedNextAction } from '../../utils/nightDirector';
import BeerPint from './BeerPint';
import PenaltyModal from './PenaltyModal';
import EventModal from './EventModal';
import SimulatePodiumModal from './SimulatePodiumModal';

export default function MainBarHub({
  room,
  onSimulatePodium,
  onClearPenalties,
  onTriggerEvent,
  onApplyEventEffect,
  onClearEvent,
  onLaunchGame,
  onOpenDevicesModal,
  onExitHome,
}) {
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [showGameMenu, setShowGameMenu] = useState(false);

  const teamsOrdered = normalizeTeams(room);
  const teamsByScore = [...teamsOrdered].sort((a, b) => b.score - a.score);

  const maxScore = teamsByScore[0] ? teamsByScore[0].score : 0;
  const phase = getPhaseFromProgress(maxScore, room.targetCl);
  const realCount = getRealPlayersCount(room);
  const eventDue = (room.roundsSinceLastEvent || 0) >= (room.nextEventDueIn || 2);

  const rankByTeamId = {};
  teamsByScore.forEach((t, idx) => {
    rankByTeamId[t.id] = idx + 1;
  });

  const handleDrawBaristaEvent = () => {
    const picked = drawRandomBaristaEvent(room.lastEventId);
    onTriggerEvent(picked);
  };

  const playCounts = room?.gamePlayCounts || {};

  // Calcola la prossima sfida consigliata dalla Regia Automatica
  const recommendation = useMemo(
    () => pickRecommendedNextAction(room),
    [
      room.roundCount,
      room.lastMainCategory,
      room.mainRoundsSinceSpecial,
      room.nextSpecialDueIn,
      room.lastSpecialKind,
      JSON.stringify(playCounts),
    ]
  );

  const handleLaunchRecommended = () => {
    if (!recommendation) return;
    if (recommendation.kind === 'event') {
      handleDrawBaristaEvent();
      return;
    }
    if (recommendation.game) {
      onLaunchGame(recommendation.game);
    }
  };

  return (
    <div className="min-h-[calc(100vh-44px)] flex flex-col px-4 py-3 lg:px-7 lg:py-4 pb-12 max-w-[1680px] mx-auto">
      {/* Header Lavagna del Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-[#d4c5a3]/30">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl border-[3px] border-[#1a1714] shadow-print-sm flex items-center justify-center shrink-0"
            style={{ backgroundColor: phase.accentHex }}
          >
            <Beer className="w-8 h-8 text-[#1a1714]" strokeWidth={2.4} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-pub-title font-black text-4xl sm:text-5xl text-[#f3e9d2] leading-none">
                Il Bancone
              </h1>
              <span
                className="vintage-stamp px-3 py-0.5 text-xs sm:text-sm"
                style={{
                  backgroundColor: phase.stampBg,
                  color: phase.stampInk,
                }}
              >
                {phase.name}
              </span>
              {room.doublePointsNextRound && (
                <span className="vintage-stamp bg-[#c83e2b] text-[#f3e9d2] px-3 py-0.5 text-xs sm:text-sm">
                  <Zap className="w-3.5 h-3.5" />
                  PUNTI DOPPI x2
                </span>
              )}
            </div>
            <p className="text-sm text-[#d4c5a3] mt-1">{phase.tagline}</p>
          </div>
        </div>

        {/* Scontrino Round / Traguardo / Dispositivi QR */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-lg bg-[#1b2420] border-2 border-[#d4c5a3]/60 text-center">
            <div className="font-pub-mono text-[10px] uppercase text-[#d4c5a3]">Round</div>
            <div className="font-pub-mono font-bold text-xl text-[#f3e9d2] leading-none">
              #{room.roundCount || 0}
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-lg bg-[#1b2420] border-2 border-[#d4c5a3]/60 text-center">
            <div className="font-pub-mono text-[10px] uppercase text-[#d4c5a3]">Traguardo</div>
            <div className="font-pub-mono font-bold text-xl text-[#d97706] leading-none">
              {room.targetCl} cl
            </div>
          </div>

          {/* Pulsante Dispositivi / QR non distruttivo */}
          <button
            type="button"
            onClick={onOpenDevicesModal}
            className="btn-print px-4 py-2.5 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] font-bold text-sm inline-flex items-center gap-2"
          >
            <Smartphone className="w-4 h-4 text-[#c83e2b]" />
            📱 Dispositivi / QR ({realCount} connessi)
          </button>

          {onExitHome && (
            <button
              type="button"
              onClick={onExitHome}
              className="btn-print p-2.5 rounded-lg bg-[#1b2420] text-[#f3e9d2]"
              title="Torna alla Home (i dispositivi restano connessi)"
            >
              <Home className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Promemoria Evento del Barista dopo 2-3 round */}
      {eventDue && (
        <div className="mb-5 paper-card rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-[#c83e2b]">
          <div className="flex items-center gap-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-2.5 py-0.5 text-xs">
              BARISTA
            </span>
            <span className="text-sm sm:text-base font-bold text-[#1a1714]">
              Sono passati {room.roundsSinceLastEvent} round dall&apos;ultimo evento: il barista ha pronto un colpo di scena!
            </span>
          </div>
          <button
            type="button"
            onClick={handleDrawBaristaEvent}
            className="btn-print px-4 py-2 rounded-lg bg-[#c83e2b] text-[#f3e9d2] text-sm font-bold"
          >
            Pesca Evento Ora
          </button>
        </div>
      )}

      {/* Griglia Pinte delle Squadre */}
      <main className="flex-1 flex flex-col justify-center">
        <div
          className={`grid gap-5 ${
            teamsOrdered.length === 2
              ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto w-full'
              : teamsOrdered.length === 3
                ? 'grid-cols-1 md:grid-cols-3 max-w-6xl mx-auto w-full'
                : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 w-full'
          }`}
        >
          {teamsOrdered.map((team) => {
            const rank = rankByTeamId[team.id] || 1;
            const isLeader = rank === 1 && team.score > 0;

            return (
              <BeerPint
                key={team.id}
                team={team}
                players={team.players}
                targetCl={room.targetCl}
                isLeader={isLeader}
                rank={rank}
              />
            );
          })}
        </div>

        {/* Scontrino ultimo round */}
        {room.lastPodiumSummary?.rows?.length > 0 && (
          <div className="mt-5 board-panel rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="font-pub-mono text-xs font-bold uppercase text-[#d97706]">
              Ultimo Round: {room.lastPodiumSummary.gameName}
              {room.lastPodiumSummary.multiplier > 1 ? ' (x2!)' : ''}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {room.lastPodiumSummary.rows.map((r) => (
                <span
                  key={r.teamId}
                  className="inline-flex items-center gap-1.5 font-pub-mono text-xs font-bold px-2.5 py-1 rounded bg-[#f3e9d2] text-[#1a1714] border border-[#1a1714]"
                >
                  {!room.lastPodiumSummary.isDirect && <span>{r.rank}°</span>}
                  <span style={{ color: r.teamColor }}>{r.teamName}</span>
                  <span
                    className={
                      r.awardedCl < 0
                        ? 'text-[#c83e2b]'
                        : r.awardedCl > 0
                          ? 'text-[#2f6f46]'
                          : 'text-[#7c5a37]'
                    }
                  >
                    {r.awardedCl > 0 ? `+${r.awardedCl}` : r.awardedCl} cl
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Console del Barista */}
      <footer className="mt-4 pt-3 border-t-2 border-[#d4c5a3]/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Regia Automatica: 🎲 PROSSIMA SFIDA CONSIGLIATA */}
          <button
            type="button"
            onClick={handleLaunchRecommended}
            className="btn-print px-5 py-3 rounded-xl bg-[#2f6f46] hover:bg-[#255938] text-[#f3e9d2] inline-flex items-center gap-3 text-left"
            title={recommendation?.reason}
          >
            <Dices className="w-7 h-7 text-[#fbbf24] shrink-0" />
            <div>
              <div className="font-pub-label font-bold text-lg sm:text-xl leading-none tracking-wider">
                🎲 PROSSIMA SFIDA CONSIGLIATA
              </div>
              <div className="font-pub-mono text-[10px] text-[#f3e9d2]/90 mt-1">
                {recommendation?.kind === 'event'
                  ? 'Evento Casuale del Barista (Slot Speciale)'
                  : `${recommendation?.game?.name} • ${recommendation?.slotLabel}`}
              </div>
            </div>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowGameMenu((v) => !v)}
              className="btn-print px-6 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl sm:text-2xl font-bold inline-flex items-center gap-2.5"
            >
              <Gamepad2 className="w-6 h-6" />
              SCEGLI SFIDA
              <ChevronDown
                className={`w-5 h-5 transition-transform ${showGameMenu ? 'rotate-180' : ''}`}
              />
            </button>

          {showGameMenu && (
            <div className="absolute bottom-full left-0 mb-3 w-[340px] sm:w-[460px] max-h-[70vh] overflow-y-auto paper-card rounded-2xl p-4 z-40">
              <div className="flex items-center justify-between pb-2.5 mb-3 border-b-2 border-dashed border-[#1a1714]/25">
                <span className="font-pub-title font-black text-xl text-[#1a1714]">
                  Menu delle 10 Sfide
                </span>
                <button
                  type="button"
                  onClick={() => setShowGameMenu(false)}
                  className="p-1 rounded hover:bg-[#1a1714]/10 text-[#1a1714]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                {GAME_CATEGORIES.map((cat) => {
                  const games = getGamesByCategory(cat.id);
                  return (
                    <div key={cat.id}>
                      <div className="font-pub-mono text-[11px] font-bold uppercase tracking-widest text-[#7c5a37] mb-1.5">
                        {cat.title} ({games.length})
                      </div>
                      <div className="space-y-1.5">
                        {games.map((game) => {
                          const timesPlayed = Number(playCounts[game.id] || 0);
                          return (
                            <button
                              key={game.id}
                              type="button"
                              onClick={() => {
                                setShowGameMenu(false);
                                onLaunchGame(game);
                              }}
                              className="w-full text-left p-2.5 rounded-lg bg-[#ebe0c5] hover:bg-[#d97706]/25 border-2 border-[#1a1714] transition flex items-start justify-between gap-2"
                            >
                              <div>
                                <div className="font-pub-title font-bold text-base text-[#1a1714] leading-tight">
                                  {game.name}
                                </div>
                                <div className="font-pub-mono text-[10px] text-[#1a1714]/70 mt-0.5">
                                  {game.format}
                                  {game.isLongGame ? ' • SFIDA LUNGA' : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {timesPlayed > 0 && (
                                  <span className="font-pub-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f3e9d2] text-[#7c5a37] border border-[#1a1714]/40">
                                    {timesPlayed}x
                                  </span>
                                )}
                                <span
                                  className={`font-pub-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                    game.status === 'ready'
                                      ? 'bg-[#2f6f46] text-[#f3e9d2]'
                                      : 'bg-[#1a1714] text-[#f3e9d2]'
                                  }`}
                                >
                                  {game.status === 'ready' ? 'GIOCA' : 'IN SVILUPPO'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDrawBaristaEvent}
            className={`btn-print px-5 py-3.5 rounded-xl text-base font-bold inline-flex items-center gap-2 ${
              eventDue
                ? 'bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2]'
                : 'bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            Pesca Evento del Barista
            {eventDue && (
              <span className="font-pub-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f3e9d2] text-[#c83e2b]">
                PRONTO!
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSimulateModal(true)}
            className="btn-print px-5 py-3.5 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-base font-bold inline-flex items-center gap-2"
          >
            <Trophy className="w-5 h-5 text-[#d97706]" />
            Simula Fine Sfida (Assegna Podio)
          </button>
        </div>
      </footer>

      {/* Modali */}
      {showSimulateModal && (
        <SimulatePodiumModal
          teams={teamsOrdered}
          doublePointsActive={Boolean(room.doublePointsNextRound)}
          onConfirm={async (payload) => {
            setShowSimulateModal(false);
            await onSimulatePodium(payload);
          }}
          onClose={() => setShowSimulateModal(false)}
        />
      )}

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
