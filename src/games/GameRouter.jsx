import React, { useState } from 'react';
import {
  Flame,
  RotateCcw,
  ArrowLeft,
  GlassWater,
  Sparkles,
  Smartphone,
} from 'lucide-react';
import { getGameById } from '../config/gamesRegistry';
import {
  getPhaseFromProgress,
  getPodiumTable,
  rollPenalty,
} from '../config/gameRules';
import { clearGameData } from '../firebase/roomService';
import { normalizeTeams, getRealPlayersCount } from '../utils/roomUtils';
import ErrorBoundary from '../components/common/ErrorBoundary';
import GamePlaceholder from './GamePlaceholder';
import PlayerGameRouter from '../components/player/PlayerGameRouter';

/**
 * Router unico dei minigiochi usato sia da MainBarHub (Partita Vera)
 * sia da SandboxHub (Modalità Prova), avvolto in ErrorBoundary Pub Vintage.
 */
export default function GameRouter({
  mode = 'host',
  room,
  session = null,
  onApplyRanking,
  onApplyDirectPoints,
  onOpenDevicesModal,
  onExitGame,
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [sandboxSummary, setSandboxSummary] = useState(null);

  if (mode === 'player') {
    return <PlayerGameRouter room={room} session={session} />;
  }

  const activeGameId = room?.activeGame || room?.activeGameId;
  const game = getGameById(activeGameId);

  const teams = normalizeTeams(room);
  const realCount = getRealPlayersCount(room);

  const maxCl = Math.max(0, ...teams.map((t) => t.score));
  const activePhase = getPhaseFromProgress(
    maxCl,
    room?.targetCl || 150,
    room?.isSandbox ? room.sandboxPhaseOverride : null
  );

  const handleCompleteRanking = async (orderedTeamIds, summary = '') => {
    if (!room?.isSandbox) {
      await onApplyRanking({
        orderedTeamIds,
        isLongGame: Boolean(game?.isLongGame),
        gameName: game?.name || 'Sfida al Bancone',
        summary,
      });
      return;
    }

    await clearGameData(room.code);

    const table = getPodiumTable(orderedTeamIds.length, Boolean(game?.isLongGame));
    const teamMap = teams.reduce((acc, t) => {
      acc[t.id] = t;
      return acc;
    }, {});

    const rows = [];
    const previewPenalties = [];

    orderedTeamIds.forEach((teamId, idx) => {
      const team = teamMap[teamId];
      if (!team) return;
      const rule = table[idx] || { rank: idx + 1, points: 0, penalty: null };
      rows.push({
        rank: rule.rank,
        team,
        awardedCl: rule.points,
        penaltySeverity: rule.penalty,
      });
      if (rule.penalty) {
        previewPenalties.push(
          rollPenalty({
            team,
            teamPlayers: team.players || [],
            phaseId: activePhase.id,
            severity: rule.penalty,
            rank: rule.rank,
          })
        );
      }
    });

    setSandboxSummary({
      type: 'ranking',
      gameName: game?.name || 'Prova',
      phaseId: activePhase.id,
      summary,
      rows,
      previewPenalties,
    });
  };

  const handleCompleteDirectPoints = async (deltasByTeamId = {}, summary = '') => {
    if (!room?.isSandbox) {
      await onApplyDirectPoints({
        deltasByTeamId,
        gameName: game?.name || 'Intermezzo del Barista',
        summary,
      });
      return;
    }

    await clearGameData(room.code);

    const rows = teams.map((team) => ({
      team,
      delta: Number(deltasByTeamId[team.id] || 0),
    }));

    setSandboxSummary({
      type: 'direct',
      gameName: game?.name || 'Intermezzo',
      phaseId: activePhase.id,
      summary,
      rows,
    });
  };

  // =========================================================================
  // RIEPILOGO MODALITÀ PROVA (SANDBOX)
  // =========================================================================
  if (room?.isSandbox && sandboxSummary) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8">
          <div className="text-center mb-6 pb-4 border-b-2 border-dashed border-[#1a1714]/25">
            <div className="mb-2">
              <span className="vintage-stamp text-[#2f6f46] bg-[#f3e9d2] px-3 py-0.5 text-xs">
                RIEPILOGO SANDBOX &bull; FASE {sandboxSummary.phaseId}
              </span>
            </div>
            <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-none">
              {sandboxSummary.gameName}
            </h2>
            {sandboxSummary.summary && (
              <p className="font-pub-mono text-xs sm:text-sm text-[#7c5a37] mt-2">
                {sandboxSummary.summary}
              </p>
            )}
          </div>

          {sandboxSummary.type === 'ranking' ? (
            <>
              <div className="space-y-2.5 mb-6">
                {sandboxSummary.rows.map((r) => (
                  <div
                    key={r.team.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5"
                    style={{ borderLeftWidth: '8px', borderLeftColor: r.team.color }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-lg bg-[#1a1714] text-[#f3e9d2] font-pub-mono font-bold text-xl flex items-center justify-center">
                        {r.rank}°
                      </span>
                      <span className="font-pub-title font-black text-2xl text-[#1a1714]">
                        {r.team.name}
                      </span>
                    </div>
                    <span className="font-pub-mono font-bold text-lg text-[#2f6f46]">
                      +{r.awardedCl} cl
                    </span>
                  </div>
                ))}
              </div>

              {sandboxSummary.previewPenalties.length > 0 && (
                <div className="mb-7 rounded-xl bg-[#1b2420] text-[#f3e9d2] border-2 border-[#1a1714] p-5">
                  <div className="flex items-center gap-2 font-pub-mono text-xs font-bold uppercase text-[#d97706] mb-3">
                    <Flame className="w-4 h-4 text-[#c83e2b]" />
                    Anteprima Penitenze (Fase {sandboxSummary.phaseId}) che scatterebbero in partita:
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {sandboxSummary.previewPenalties.map((pen) => (
                      <div
                        key={pen.id}
                        className="rounded-xl bg-[#f3e9d2] text-[#1a1714] border-2 border-[#1a1714] p-4"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className="font-pub-title font-black text-xl"
                            style={{ color: pen.teamColor }}
                          >
                            {pen.teamName}
                          </span>
                          <span className="font-pub-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#c83e2b] text-[#f3e9d2]">
                            {pen.severityLabel}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#1a1714] mb-2.5">
                          {pen.targetLabel}
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-pub-mono text-center text-sm font-bold">
                          <div className="rounded bg-[#1a1714] text-[#d97706] py-1.5">
                            {pen.shots}
                          </div>
                          <div className="rounded bg-[#26382f] text-[#f3e9d2] py-1.5 flex items-center justify-center gap-1">
                            <GlassWater className="w-3.5 h-3.5" />
                            {pen.sips}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5 mb-7">
              {sandboxSummary.rows.map((r) => (
                <div
                  key={r.team.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4"
                  style={{ borderLeftWidth: '8px', borderLeftColor: r.team.color }}
                >
                  <span className="font-pub-title font-black text-2xl text-[#1a1714]">
                    {r.team.name}
                  </span>
                  <span
                    className={`font-pub-mono font-bold text-2xl ${
                      r.delta > 0
                        ? 'text-[#2f6f46]'
                        : r.delta < 0
                          ? 'text-[#c83e2b]'
                          : 'text-[#1a1714]/55'
                    }`}
                  >
                    {r.delta > 0 ? `+${r.delta} cl` : `${r.delta} cl`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={async () => {
                await clearGameData(room.code);
                setSandboxSummary(null);
                setReplayKey((k) => k + 1);
              }}
              className="btn-print px-7 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              RIGIOCA PROVA
            </button>

            <button
              type="button"
              onClick={() => {
                setSandboxSummary(null);
                onExitGame();
              }}
              className="btn-print px-7 py-3.5 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-xl font-bold inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              TORNA AL MENU PROVE
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // BARRA SUPERIORE DURANTE UNA PROVA IN PARTITA VERA + RENDER PROVA
  // =========================================================================
  const ActiveComponent =
    game && game.status === 'ready' && game.component ? game.component : null;

  return (
    <ErrorBoundary
      resetKey={`${activeGameId}_${replayKey}`}
      onBack={onExitGame}
      backLabel={room?.isSandbox ? 'Torna al Menu Prove' : 'Torna al Bancone'}
    >
      <div key={`${activeGameId}_${replayKey}`} className="py-2 pb-12">
        {/* Barra rapida in Partita Vera (in Sandbox c'è già SandboxBar con 📱 Dispositivi/QR) */}
        {!room?.isSandbox && (
          <div className="max-w-[1440px] mx-auto px-5 mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExitGame}
                className="btn-print px-3.5 py-1.5 rounded-lg bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Annulla e torna al Bancone
              </button>

              {onOpenDevicesModal && (
                <button
                  type="button"
                  onClick={onOpenDevicesModal}
                  className="btn-print px-3.5 py-1.5 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#c83e2b]" />
                  📱 Dispositivi / QR ({realCount} connessi)
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {game && (
                <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-2.5 py-0.5 text-[11px]">
                  {game.badge}
                </span>
              )}
              <span className="font-pub-mono text-xs font-bold text-[#d4c5a3]">
                FASE {activePhase.id}
              </span>
              {room.doublePointsNextRound && game?.category !== 'intermezzo' && (
                <span className="font-pub-mono text-xs font-bold px-2 py-0.5 rounded bg-[#c83e2b] text-[#f3e9d2] inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  PUNTI x2
                </span>
              )}
            </div>
          </div>
        )}

        {ActiveComponent ? (
          <ActiveComponent
            mode="host"
            game={game}
            room={room}
            roomCode={room.code}
            teams={teams}
            phase={activePhase.id}
            isSandbox={Boolean(room?.isSandbox)}
            doublePointsActive={Boolean(room?.doublePointsNextRound)}
            onCompleteRanking={handleCompleteRanking}
            onCompleteDirectPoints={handleCompleteDirectPoints}
            onExit={onExitGame}
            onCancel={onExitGame}
          />
        ) : (
          <GamePlaceholder
            mode="host"
            game={game}
            room={room}
            onCompletePodium={(payload) =>
              handleCompleteRanking(payload.orderedTeamIds, payload.gameName)
            }
            onCancel={onExitGame}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
