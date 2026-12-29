import React from 'react';
import { getGameById } from '../../config/gamesRegistry';
import { getPhaseFromProgress } from '../../config/gameRules';
import { normalizeTeams } from '../../utils/roomUtils';
import ErrorBoundary from '../common/ErrorBoundary';
import GamePlaceholder from '../../games/GamePlaceholder';
import LiveGamePlayerView from '../../games/shared/LiveGamePlayerView';

/**
 * Router dedicato alla vista smartphone (Player) quando `room.status === 'minigame'`.
 * Avvolto in ErrorBoundary per evitare schermate bianche su smartphone.
 */
export default function PlayerGameRouter({ room, session, onBackToWaiting }) {
  const activeGameId = room?.activeGame || room?.activeGameId;
  const game = getGameById(activeGameId);

  const teams = normalizeTeams(room);
  const maxCl = Math.max(0, ...teams.map((t) => t.score));
  const activePhase = getPhaseFromProgress(
    maxCl,
    room?.targetCl || 150,
    room?.isSandbox ? room.sandboxPhaseOverride : null
  );

  const renderContent = () => {
    if (!game || game.status !== 'ready') {
      return <GamePlaceholder mode="player" game={game} room={room} session={session} />;
    }

    if (game.category === 'live' || game.category === 'intermezzo') {
      return <LiveGamePlayerView game={game} room={room} session={session} />;
    }

    const PlayerController = game.playerComponent;
    if (!PlayerController) {
      return <GamePlaceholder mode="player" game={game} room={room} session={session} />;
    }

    return (
      <PlayerController
        room={room}
        roomCode={room.code}
        game={game}
        session={session}
        teams={teams}
        phase={activePhase.id}
        isSandbox={Boolean(room?.isSandbox)}
      />
    );
  };

  return (
    <ErrorBoundary
      resetKey={activeGameId}
      onBack={onBackToWaiting}
      backLabel="Ricarica Schermata"
    >
      {renderContent()}
    </ErrorBoundary>
  );
}
