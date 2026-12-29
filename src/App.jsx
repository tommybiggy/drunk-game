import React, { useEffect, useRef, useState } from 'react';
import { Loader2, AlertTriangle, X } from 'lucide-react';
import { DEFAULT_TEAMS, getPhaseFromProgress } from './config/gameRules';
import { normalizeTeams } from './utils/roomUtils';
import {
  createRoom,
  getRoom,
  joinRoom,
  subscribeToRoom,
  updateRoomTeams,
  enterSandboxMode,
  startRealMatch,
  returnToHomeStatus,
  applyPodiumResult,
  applyDirectPoints,
  clearActivePenalties,
  triggerBaristaEvent,
  applyBaristaEventEffect,
  clearActiveEvent,
  launchMinigame,
  returnToHub,
  resetRoomForRematch,
  addDummyTeam,
  removeDummyTeams,
  ensureTwoTestTeams,
  movePlayerToTeam,
  removePlayer,
  updateTeamRoster,
  setSandboxPhase,
  triggerTestPenalty,
} from './firebase/roomService';
import FirebaseBanner from './components/common/FirebaseBanner';
import HostUtilityBar from './components/host/HostUtilityBar';
import MidnightOverlay from './components/host/MidnightOverlay';
import HomeScreen from './components/host/HomeScreen';
import { playClick, playBeerPour, playReveal } from './utils/soundEngine';
import Lobby from './components/host/Lobby';
import DevicesModal from './components/host/DevicesModal';
import MainBarHub from './components/host/MainBarHub';
import SandboxBar from './components/host/SandboxBar';
import SandboxHub from './components/host/SandboxHub';
import VictoryScreen from './components/host/VictoryScreen';
import PlayerJoin from './components/player/PlayerJoin';
import PlayerWaiting from './components/player/PlayerWaiting';
import PlayerGameRouter from './components/player/PlayerGameRouter';
import GameRouter from './games/GameRouter';

const PLAYER_STORAGE_KEY = 'al_bancone_player_session';
const HOST_ROOM_KEY = 'al_bancone_unified_room_code';

function getRoomCodeFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room');
  return room ? room.trim().toUpperCase() : null;
}

function readSavedPlayerSession() {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getPhaseCssVars(phase) {
  return {
    '--phase-bg': phase.bgHex,
    '--phase-panel': phase.panelHex,
    '--phase-border': phase.borderHex,
  };
}

function HostApp() {
  const [roomCode, setRoomCode] = useState(null);
  const [room, setRoom] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [showDevicesLobby, setShowDevicesLobby] = useState(false);
  const [showDevicesModal, setShowDevicesModal] = useState(false);
  const [showMidnightOverlay, setShowMidnightOverlay] = useState(false);
  const [actionError, setActionError] = useState('');

  // Suono meccanico/legno discreto su click dei bottoni principali dell'Host
  useEffect(() => {
    const onGlobalClick = (e) => {
      const btn = e.target?.closest?.('button.btn-print');
      if (btn && !btn.disabled) {
        playClick();
      }
    };
    document.addEventListener('click', onGlobalClick, true);
    return () => document.removeEventListener('click', onGlobalClick, true);
  }, []);

  const runSafe = async (fn) => {
    try {
      setActionError('');
      return await fn();
    } catch (err) {
      console.error('[Host Action Error]', err);
      setActionError(
        err?.message ||
          'Errore di sincronizzazione con Firebase. Controlla connessione e regole del database.'
      );
      return null;
    }
  };

  const createFreshUnifiedRoom = async () => {
    setInitializing(true);
    setShowDevicesLobby(false);
    setShowDevicesModal(false);
    const created = await runSafe(() =>
      createRoom({
        durationId: '1h30',
        teams: DEFAULT_TEAMS.slice(0, 2),
        isSandbox: false,
        initialStatus: 'home',
      })
    );
    if (created) {
      sessionStorage.setItem(HOST_ROOM_KEY, created.code);
      setRoomCode(created.code);
      setRoom(created);
    }
    setInitializing(false);
  };

  // All'apertura crea (o recupera da sessionStorage) UNA SOLA stanza persistente condivisa
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const savedCode = sessionStorage.getItem(HOST_ROOM_KEY);
      if (savedCode) {
        try {
          const existing = await getRoom(savedCode);
          if (active && existing) {
            setRoomCode(savedCode);
            setRoom(existing);
            setInitializing(false);
            return;
          }
        } catch (err) {
          console.error('[Restore room error]', err);
        }
      }
      if (active) {
        await createFreshUnifiedRoom();
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!roomCode) return undefined;
    return subscribeToRoom(
      roomCode,
      (nextRoom) => {
        if (nextRoom) setRoom(nextRoom);
      },
      (err) => {
        setActionError(
          `Errore lettura Firebase Realtime Database: ${err?.message || 'permessi negati o rete assente'}`
        );
      }
    );
  }, [roomCode]);

  const teams = normalizeTeams(room);
  const maxScore = Math.max(0, ...teams.map((t) => t.score));
  const activePhase = room
    ? getPhaseFromProgress(
        maxScore,
        room.targetCl,
        room.isSandbox ? room.sandboxPhaseOverride : null
      )
    : getPhaseFromProgress(0, 150);

  if (initializing || !room) {
    return (
      <div
        className="min-h-screen pub-chalkboard flex flex-col items-center justify-center gap-3 text-[#f3e9d2]"
        style={getPhaseCssVars(activePhase)}
      >
        <Loader2 className="w-10 h-10 animate-spin text-[#d97706]" />
        <p className="font-pub-mono text-sm uppercase tracking-widest text-[#d4c5a3]">
          Apertura della stanza al bancone...
        </p>
        {actionError && (
          <div className="max-w-md paper-card rounded-xl p-4 text-center text-sm font-bold text-[#c83e2b]">
            {actionError}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="min-h-screen pb-12 pub-chalkboard transition-colors duration-500"
      style={getPhaseCssVars(activePhase)}
    >
      <HostUtilityBar onOpenMidnight={() => setShowMidnightOverlay(true)} />
      <FirebaseBanner />

      {/* Avviso errore diagnostico (mai blocchi silenziosi) */}
      {actionError && (
        <div className="w-full bg-[#c83e2b] text-[#f3e9d2] border-b-2 border-[#1a1714] px-4 py-2.5">
          <div className="max-w-[1640px] mx-auto flex items-center justify-between gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {actionError}
            </span>
            <button
              type="button"
              onClick={() => setActionError('')}
              className="p-1 rounded hover:bg-black/20"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Barra Sandbox sempre visibile in alto durante Modalità Prova o prova lanciata da Sandbox */}
      {!showDevicesLobby &&
        room.isSandbox &&
        (room.status === 'sandbox' || room.status === 'minigame') && (
          <SandboxBar
            room={room}
            activePhaseId={activePhase.id}
            isGameOpen={room.status === 'minigame'}
            onSelectPhase={(phaseId) => runSafe(() => setSandboxPhase(room.code, phaseId))}
            onOpenDevicesModal={() => setShowDevicesModal(true)}
            onReturnToCatalog={() => runSafe(() => returnToHub(room.code))}
            onExitHome={() => runSafe(() => returnToHomeStatus(room.code))}
          />
        )}

      {/* 1. SCHERMATA DEDICATA "COLLEGA DISPOSITIVI & SQUADRE" */}
      {showDevicesLobby ? (
        <Lobby
          room={room}
          onTeamsChange={(nextTeams) => runSafe(() => updateRoomTeams(room.code, nextTeams))}
          onUpdateRoster={(tid, nextRoster) =>
            runSafe(() => updateTeamRoster(room.code, tid, nextRoster))
          }
          onAddDummyTeam={() => runSafe(() => addDummyTeam(room.code))}
          onRemoveDummyTeams={() => runSafe(() => removeDummyTeams(room.code))}
          onMovePlayer={(pid, tid) => runSafe(() => movePlayerToTeam(room.code, pid, tid))}
          onRemovePlayer={(pid) => runSafe(() => removePlayer(room.code, pid))}
          onDoneReturnHome={() => setShowDevicesLobby(false)}
        />
      ) : room.status === 'home' || room.status === 'lobby' ? (
        /* HOME PAGE UNIFICATA */
        <HomeScreen
          room={room}
          loading={initializing}
          onOpenDevices={() => setShowDevicesLobby(true)}
          onEnterSandbox={() => runSafe(() => enterSandboxMode(room.code))}
          onEnsureTwoTeamsAndSandbox={async () => {
            await runSafe(() => ensureTwoTestTeams(room.code));
            await runSafe(() => enterSandboxMode(room.code));
          }}
          onStartRealMatch={(durationId) =>
            runSafe(() => startRealMatch(room.code, durationId))
          }
          onRemoveDummies={() => runSafe(() => removeDummyTeams(room.code))}
          onResetRoom={createFreshUnifiedRoom}
        />
      ) : room.status === 'hub' ? (
        /* HUB PARTITA VERA */
        <MainBarHub
          room={room}
          onSimulatePodium={(payload) =>
            runSafe(async () => {
              const res = await applyPodiumResult(room.code, payload);
              playBeerPour();
              return res;
            })
          }
          onClearPenalties={() => runSafe(() => clearActivePenalties(room.code))}
          onTriggerEvent={(eventObj) =>
            runSafe(async () => {
              const res = await triggerBaristaEvent(room.code, eventObj);
              playReveal();
              return res;
            })
          }
          onApplyEventEffect={() => runSafe(() => applyBaristaEventEffect(room.code))}
          onClearEvent={() => runSafe(() => clearActiveEvent(room.code))}
          onLaunchGame={(game) =>
            runSafe(() => launchMinigame(room.code, game.id, game.name, game.category))
          }
          onOpenDevicesModal={() => setShowDevicesModal(true)}
          onExitHome={() => runSafe(() => returnToHomeStatus(room.code))}
        />
      ) : room.status === 'sandbox' ? (
        /* HUB MODALITÀ PROVA (SANDBOX) */
        <SandboxHub
          room={room}
          onAddDummyTeam={() => runSafe(() => addDummyTeam(room.code))}
          onRemoveDummyTeams={() => runSafe(() => removeDummyTeams(room.code))}
          onLaunchGame={(game) =>
            runSafe(() => launchMinigame(room.code, game.id, game.name, game.category))
          }
          onTriggerEvent={(eventObj) =>
            runSafe(async () => {
              const res = await triggerBaristaEvent(room.code, eventObj);
              playReveal();
              return res;
            })
          }
          onApplyEventEffect={() => runSafe(() => applyBaristaEventEffect(room.code))}
          onClearEvent={() => runSafe(() => clearActiveEvent(room.code))}
          onTestPenalty={(phaseId) => runSafe(() => triggerTestPenalty(room.code, phaseId))}
          onClearPenalties={() => runSafe(() => clearActivePenalties(room.code))}
          onOpenDevicesModal={() => setShowDevicesModal(true)}
        />
      ) : room.status === 'minigame' ? (
        /* ROUTER MINIGIOCHI UNICO */
        <GameRouter
          mode="host"
          room={room}
          onApplyRanking={(payload) =>
            runSafe(async () => {
              const res = await applyPodiumResult(room.code, payload);
              playBeerPour();
              return res;
            })
          }
          onApplyDirectPoints={(payload) =>
            runSafe(async () => {
              const res = await applyDirectPoints(room.code, payload);
              playBeerPour();
              return res;
            })
          }
          onOpenDevicesModal={() => setShowDevicesModal(true)}
          onExitGame={() => runSafe(() => returnToHub(room.code))}
        />
      ) : room.status === 'victory' ? (
        /* SCHERMATA DI VITTORIA */
        <VictoryScreen
          room={room}
          onRematch={() => runSafe(() => resetRoomForRematch(room.code, false))}
          onBackToLobby={() => {
            runSafe(() => returnToHomeStatus(room.code));
            setShowDevicesLobby(true);
          }}
          onExitHome={() => runSafe(() => returnToHomeStatus(room.code))}
        />
      ) : null}

      {/* MODALE NON DISTRUTTIVO "DISPOSITIVI / QR" SEMPRE DISPONIBILE DURANTE IL GIOCO */}
      {showDevicesModal && (
        <DevicesModal
          room={room}
          onClose={() => setShowDevicesModal(false)}
          onUpdateRoster={(tid, nextRoster) =>
            runSafe(() => updateTeamRoster(room.code, tid, nextRoster))
          }
          onMovePlayer={(pid, tid) => runSafe(() => movePlayerToTeam(room.code, pid, tid))}
          onRemovePlayer={(pid) => runSafe(() => removePlayer(room.code, pid))}
          onQuickAddPlayer={({ nickname, teamId }) =>
            runSafe(() => joinRoom({ roomCode: room.code, nickname, teamId }))
          }
          onAddDummyTeam={() => runSafe(() => addDummyTeam(room.code))}
          onRemoveDummyTeams={() => runSafe(() => removeDummyTeams(room.code))}
        />
      )}

      {/* OVERLAY NON DISTRUTTIVO "CONTO ALLA ROVESCIA MEZZANOTTE" */}
      {showMidnightOverlay && (
        <MidnightOverlay onClose={() => setShowMidnightOverlay(false)} />
      )}
    </div>
  );
}

function PlayerApp({ roomCode }) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joinError, setJoinError] = useState('');
  const [session, setSession] = useState(() => {
    const saved = readSavedPlayerSession();
    if (saved && saved.roomCode === roomCode) {
      return saved;
    }
    return null;
  });

  useEffect(() => {
    let firstLoad = true;
    const unsubscribe = subscribeToRoom(
      roomCode,
      (nextRoom) => {
        setRoom(nextRoom);
        if (firstLoad) {
          firstLoad = false;
          setLoading(false);
        }
      },
      (err) => {
        setJoinError(`Errore connessione Firebase: ${err?.message || 'riprova'}`);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [roomCode]);

  const seenInRoomRef = useRef(false);
  const attemptedRejoinRef = useRef(false);

  // Gestione sincronizzata di spostamento squadra, rimozione dall'Host e reconnessione al refresh
  useEffect(() => {
    if (!room || !session) return;
    const currentTeams = normalizeTeams(room);
    const serverPlayer = room.players?.[session.playerId];

    if (serverPlayer) {
      seenInRoomRef.current = true;
      attemptedRejoinRef.current = true;
      if (serverPlayer.teamId !== session.teamId) {
        const updated = { ...session, teamId: serverPlayer.teamId };
        localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(updated));
        setSession(updated);
      }
    } else if (seenInRoomRef.current) {
      // L'Host ha rimosso questo giocatore dalla stanza -> torna a PlayerJoin pulito
      seenInRoomRef.current = false;
      localStorage.removeItem(PLAYER_STORAGE_KEY);
      setSession(null);
    } else if (!attemptedRejoinRef.current && currentTeams.some((t) => t.id === session.teamId)) {
      // Refresh pagina: ri-registra una sola volta la sessione salvata
      attemptedRejoinRef.current = true;
      joinRoom({
        roomCode,
        nickname: session.nickname,
        teamId: session.teamId,
        existingPlayerId: session.playerId,
      }).catch(() => {});
    } else if (!attemptedRejoinRef.current && currentTeams.length > 0) {
      // La vecchia squadra non esiste più -> lascia scegliere una nuova squadra
      localStorage.removeItem(PLAYER_STORAGE_KEY);
      setSession(null);
    }
  }, [room, session, roomCode]);

  const handleJoin = async ({ nickname, teamId }) => {
    setJoinError('');
    const player = await joinRoom({ roomCode, nickname, teamId });
    const nextSession = {
      roomCode,
      playerId: player.id,
      nickname: player.nickname,
      teamId: player.teamId,
    };
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  };

  const handleLeave = () => {
    localStorage.removeItem(PLAYER_STORAGE_KEY);
    setSession(null);
  };

  const teams = normalizeTeams(room);
  const maxScore = Math.max(0, ...teams.map((t) => t.score));
  const activePhase = room
    ? getPhaseFromProgress(
        maxScore,
        room.targetCl,
        room.isSandbox ? room.sandboxPhaseOverride : null
      )
    : getPhaseFromProgress(0, 150);

  if (loading) {
    return (
      <div
        className="min-h-screen pub-chalkboard flex flex-col items-center justify-center gap-3 text-[#f3e9d2]"
        style={getPhaseCssVars(activePhase)}
      >
        <Loader2 className="w-9 h-9 animate-spin text-[#d97706]" />
        <p className="font-pub-mono text-xs uppercase tracking-widest text-[#d4c5a3]">
          Ingresso nella stanza {roomCode}...
        </p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen pub-chalkboard player-mobile-shell transition-colors duration-500"
      style={getPhaseCssVars(activePhase)}
    >
      <FirebaseBanner />

      {!session || !room ? (
        <PlayerJoin
          room={room}
          roomCode={roomCode}
          onJoin={handleJoin}
          error={joinError}
        />
      ) : room.status === 'minigame' ? (
        <PlayerGameRouter
          room={room}
          session={session}
          onBackToWaiting={() => window.location.reload()}
        />
      ) : (
        <PlayerWaiting room={room} session={session} onLeave={handleLeave} />
      )}
    </div>
  );
}

export default function App() {
  const roomParam = getRoomCodeFromUrl();
  if (roomParam) {
    return <PlayerApp roomCode={roomParam} />;
  }
  return <HostApp />;
}
