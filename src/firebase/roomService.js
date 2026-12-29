import { ref, set, get, update, onValue, remove, runTransaction } from 'firebase/database';
import { database, isFirebaseConfigured } from './config';
import {
  DURATION_OPTIONS,
  TEAM_COLOR_PALETTE,
  DEFAULT_TEAMS,
  getPhaseFromProgress,
  getPodiumTable,
  rollPenalty,
  generateRoomCode,
} from '../config/gameRules';
import { normalizeTeams, normalizePlayers, normalizeRosterArray } from '../utils/roomUtils';

/**
 * ============================================================================
 * LOCAL FALLBACK SYNC (quando le chiavi Firebase sono ancora placeholder)
 * ============================================================================
 * FIX CRITICO: Oltre a localStorage + BroadcastChannel (per altre schede),
 * manteniamo un registro `localListenersByRoom` in memoria così ogni scrittura
 * notifica IMMEDIATAMENTE anche i subscriber nella STESSA scheda (Host)!
 */
const LOCAL_STORAGE_PREFIX = 'al_bancone_room_';
const localListenersByRoom = new Map();
const localChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('al_bancone_sync')
    : null;

function notifyInTabListeners(roomCode, data) {
  const code = roomCode.toUpperCase();
  const listeners = localListenersByRoom.get(code);
  if (!listeners) return;
  listeners.forEach((cb) => {
    try {
      cb(data);
    } catch (err) {
      console.error('[LocalSync listener error]', err);
    }
  });
}

function sanitize(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_, value) => (value === undefined ? null : value))
  );
}

function readLocalRoom(roomCode) {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${roomCode}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalRoom(roomCode, data) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(data);
  localStorage.setItem(`${LOCAL_STORAGE_PREFIX}${code}`, JSON.stringify(clean));
  // 1. Notifica la STESSA scheda immediatamente (risolve il bug "Avvia Test non parte")
  notifyInTabListeners(code, clean);
  // 2. Notifica le ALTRE schede del browser
  if (localChannel) {
    localChannel.postMessage({ roomCode: code, data: clean });
  }
  return clean;
}

export async function getRoom(roomCode) {
  if (!roomCode) return null;
  const code = roomCode.toUpperCase();
  if (!isFirebaseConfigured) {
    return readLocalRoom(code);
  }
  const snapshot = await get(ref(database, `rooms/${code}`));
  return snapshot.exists() ? snapshot.val() : null;
}

async function saveRoom(roomCode, roomData) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(roomData);
  if (!isFirebaseConfigured) {
    return writeLocalRoom(code, clean);
  }
  await set(ref(database, `rooms/${code}`), clean);
  return clean;
}

export async function updateRoomState(roomCode, partialUpdates) {
  if (!roomCode) {
    throw new Error('Codice stanza mancante: impossibile aggiornare lo stato.');
  }
  const code = roomCode.toUpperCase();
  const clean = sanitize(partialUpdates);
  if (!isFirebaseConfigured) {
    const current = readLocalRoom(code) || { code };
    const merged = { ...current, ...clean };
    return writeLocalRoom(code, merged);
  }
  await update(ref(database, `rooms/${code}`), clean);
  return clean;
}

/**
 * Crea una singola stanza persistente condivisa tra Home, Collega Dispositivi,
 * Modalità Prova (Sandbox) e Partita Vera.
 */
export async function createRoom({
  durationId = '1h30',
  teams = DEFAULT_TEAMS.slice(0, 2),
  isSandbox = false,
  initialStatus = 'home',
} = {}) {
  const code = generateRoomCode();
  const duration =
    DURATION_OPTIONS.find((d) => d.id === durationId) || DURATION_OPTIONS[1];

  const teamsMap = {};
  teams.forEach((team, idx) => {
    teamsMap[team.id] = {
      id: team.id,
      name: team.name,
      color: team.color,
      order: idx,
      score: 0,
      isDummy: Boolean(team.isDummy),
      roster: normalizeRosterArray(team.roster),
    };
  });

  const initialRoom = {
    code,
    createdAt: Date.now(),
    isSandbox: Boolean(isSandbox),
    sandboxPhaseOverride: 1,
    status: initialStatus, // 'home' | 'hub' | 'sandbox' | 'minigame' | 'victory'
    durationId: duration.id,
    targetCl: duration.targetCl,
    roundCount: 0,
    roundsSinceLastEvent: 0,
    nextEventDueIn: 2,
    doublePointsNextRound: false,
    gamePlayCounts: {},
    lastMainCategory: null,
    mainRoundsSinceSpecial: 0,
    nextSpecialDueIn: 2,
    lastSpecialKind: null,
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    activeEvent: null,
    lastEventId: null,
    activePenalties: null,
    lastPodiumSummary: null,
    statusMessage: 'Stanza pronta! Collega gli smartphone e preparati al bancone.',
    winnerTeamId: null,
    teams: teamsMap,
    players: {},
  };

  await saveRoom(code, initialRoom);
  return initialRoom;
}

/**
 * Entra in Modalità Prova (Sandbox) mantenendo tutti i dispositivi e le squadre già connessi!
 */
export async function enterSandboxMode(roomCode) {
  return updateRoomState(roomCode, {
    isSandbox: true,
    status: 'sandbox',
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    activePenalties: null,
    activeEvent: null,
    statusMessage: 'Modalità Prova attiva! Scegli una sfida dal catalogo sul PC.',
  });
}

/**
 * Avvia la Partita Vera sulla stessa stanza mantenendo tutti i dispositivi e le squadre già connessi!
 * Azzera i cl delle pinte e imposta la durata scelta.
 */
export async function startRealMatch(roomCode, durationId = '1h30') {
  const room = await getRoom(roomCode);
  if (!room) throw new Error('Stanza non trovata.');

  const duration =
    DURATION_OPTIONS.find((d) => d.id === durationId) || DURATION_OPTIONS[1];

  const teamsMap = {};
  normalizeTeams(room).forEach((t, idx) => {
    teamsMap[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      order: idx,
      score: 0,
      isDummy: Boolean(t.isDummy),
      roster: normalizeRosterArray(t.roster),
    };
  });

  return updateRoomState(roomCode, {
    isSandbox: false,
    status: 'hub',
    durationId: duration.id,
    targetCl: duration.targetCl,
    teams: teamsMap,
    roundCount: 0,
    roundsSinceLastEvent: 0,
    nextEventDueIn: 2,
    doublePointsNextRound: false,
    gamePlayCounts: {},
    lastMainCategory: null,
    mainRoundsSinceSpecial: 0,
    nextSpecialDueIn: 2,
    lastSpecialKind: null,
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    activeEvent: null,
    activePenalties: null,
    lastPodiumSummary: null,
    winnerTeamId: null,
    statusMessage: 'Partita iniziata! Occhi sul proiettore: il barista sta preparando la prima sfida.',
  });
}

/**
 * Torna alla Home Page mantenendo la stanza e tutti i dispositivi connessi!
 */
export async function returnToHomeStatus(roomCode) {
  return updateRoomState(roomCode, {
    status: 'home',
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    activePenalties: null,
    activeEvent: null,
    statusMessage: 'In attesa alla Home del Bar. Tutti i dispositivi restano connessi!',
  });
}

export async function updateRoomDuration(roomCode, durationId) {
  const duration =
    DURATION_OPTIONS.find((d) => d.id === durationId) || DURATION_OPTIONS[1];
  return updateRoomState(roomCode, {
    durationId: duration.id,
    targetCl: duration.targetCl,
  });
}

export async function updateRoomTeams(roomCode, teamsList) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const teamsMap = {};
  const validIds = new Set();
  teamsList.forEach((team, idx) => {
    validIds.add(team.id);
    const prev = room.teams?.[team.id];
    const nextRoster =
      team.roster !== undefined
        ? normalizeRosterArray(team.roster)
        : normalizeRosterArray(prev?.roster);
    teamsMap[team.id] = {
      id: team.id,
      name: team.name,
      color: team.color,
      order: idx,
      score: prev?.score || 0,
      isDummy: Boolean(team.isDummy ?? prev?.isDummy),
      roster: nextRoster,
    };
  });

  const fallbackTeamId = teamsList[0]?.id || 'team_1';
  const updatedPlayers = {};
  normalizePlayers(room).forEach((p) => {
    updatedPlayers[p.id] = {
      ...p,
      teamId: validIds.has(p.teamId) ? p.teamId : fallbackTeamId,
    };
  });

  return updateRoomState(roomCode, {
    teams: teamsMap,
    players: updatedPlayers,
  });
}

/**
 * Crea al volo 2 squadre standard se la stanza ha meno di 2 squadre.
 */
export async function ensureTwoTestTeams(roomCode) {
  const room = await getRoom(roomCode);
  if (!room) return null;
  const existing = normalizeTeams(room);
  if (existing.length >= 2) return room;

  const next = [...existing];
  for (let i = existing.length; i < 2; i += 1) {
    const preset = DEFAULT_TEAMS[i];
    next.push({
      id: preset.id,
      name: preset.name,
      color: preset.color,
      order: i,
      score: 0,
      isDummy: false,
    });
  }
  return updateRoomTeams(roomCode, next);
}

/**
 * Aggiorna manualmente l'elenco dei giocatori (roster) di una squadra dal PC centrale,
 * senza toccare i dispositivi connessi né interrompere la partita.
 */
export async function updateTeamRoster(roomCode, teamId, rosterList = []) {
  const room = await getRoom(roomCode);
  if (!room || !room.teams?.[teamId]) return null;

  const code = roomCode.toUpperCase();
  const cleanRoster = normalizeRosterArray(rosterList).slice(0, 8);

  if (!isFirebaseConfigured) {
    const nextTeams = {
      ...(room.teams || {}),
      [teamId]: {
        ...room.teams[teamId],
        roster: cleanRoster,
      },
    };
    return writeLocalRoom(code, { ...room, teams: nextTeams });
  }

  await set(ref(database, `rooms/${code}/teams/${teamId}/roster`), sanitize(cleanRoster));
  return cleanRoster;
}

/**
 * Sposta un giocatore connesso in un'altra squadra (anche a partita in corso!).
 */
export async function movePlayerToTeam(roomCode, playerId, targetTeamId) {
  const room = await getRoom(roomCode);
  if (!room || !room.players?.[playerId]) return null;

  const code = roomCode.toUpperCase();
  const updatedPlayer = {
    ...room.players[playerId],
    teamId: targetTeamId,
  };

  if (!isFirebaseConfigured) {
    const nextPlayers = { ...(room.players || {}), [playerId]: updatedPlayer };
    return writeLocalRoom(code, { ...room, players: nextPlayers });
  }
  await set(ref(database, `rooms/${code}/players/${playerId}`), sanitize(updatedPlayer));
  return updatedPlayer;
}

/**
 * Rimuove un giocatore dalla stanza (anche a partita in corso!).
 */
export async function removePlayer(roomCode, playerId) {
  const room = await getRoom(roomCode);
  if (!room || !room.players?.[playerId]) return null;

  const code = roomCode.toUpperCase();
  if (!isFirebaseConfigured) {
    const nextPlayers = { ...(room.players || {}) };
    delete nextPlayers[playerId];
    return writeLocalRoom(code, { ...room, players: nextPlayers });
  }
  await remove(ref(database, `rooms/${code}/players/${playerId}`));
  return true;
}

const DUMMY_TEAM_PRESETS = [
  { name: 'Manichini Luppolo', players: ['Bot Gino', 'Bot Carla'] },
  { name: 'Manichini Spritz', players: ['Bot Franco', 'Bot Lucia'] },
  { name: 'Manichini Amaro', players: ['Bot Bepi', 'Bot Sonia'] },
  { name: 'Manichini Gin', players: ['Bot Nino', 'Bot Vera'] },
];

/**
 * Aggiunge una Squadra Manichino (con 2 bot) fino a un massimo di 4 squadre totali.
 */
export async function addDummyTeam(roomCode) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const existingTeams = normalizeTeams(room);
  if (existingTeams.length >= 4) return room;

  const nextOrder = existingTeams.length;
  const dummyCount = existingTeams.filter((t) => t.isDummy).length;
  const preset = DUMMY_TEAM_PRESETS[dummyCount % DUMMY_TEAM_PRESETS.length];
  const usedColors = new Set(existingTeams.map((t) => t.color));
  const colorObj =
    TEAM_COLOR_PALETTE.find((c) => !usedColors.has(c.hex)) ||
    TEAM_COLOR_PALETTE[nextOrder % TEAM_COLOR_PALETTE.length];

  const teamId = `dummy_team_${Date.now().toString(36)}_${nextOrder + 1}`;
  const newTeam = {
    id: teamId,
    name: preset.name,
    color: colorObj.hex,
    order: nextOrder,
    score: 0,
    isDummy: true,
    roster: [...preset.players],
  };

  const nextTeams = { ...(room.teams || {}), [teamId]: newTeam };
  const nextPlayers = { ...(room.players || {}) };

  preset.players.forEach((nick, idx) => {
    const pid = `bot_${teamId}_${idx + 1}`;
    nextPlayers[pid] = {
      id: pid,
      nickname: nick,
      teamId,
      isDummy: true,
      joinedAt: Date.now() + idx,
    };
  });

  return updateRoomState(roomCode, {
    teams: nextTeams,
    players: nextPlayers,
  });
}

/**
 * Rimuove tutte le Squadre Manichino e i relativi bot (mantenendo almeno 2 squadre reali se restassero < 2).
 */
export async function removeDummyTeams(roomCode) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const allTeams = normalizeTeams(room);
  let remainingTeams = allTeams.filter((t) => !t.isDummy);
  if (remainingTeams.length < 2) {
    // Garantisce sempre almeno 2 squadre pulite
    for (let i = remainingTeams.length; i < 2; i += 1) {
      const preset = DEFAULT_TEAMS[i];
      remainingTeams.push({
        id: preset.id,
        name: preset.name,
        color: preset.color,
        order: i,
        score: 0,
        isDummy: false,
      });
    }
  }

  const validTeamIds = new Set(remainingTeams.map((t) => t.id));
  const fallbackTeamId = remainingTeams[0].id;

  const teamsMap = {};
  remainingTeams.forEach((t, idx) => {
    teamsMap[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      order: idx,
      score: Number(t.score || 0),
      isDummy: false,
      roster: normalizeRosterArray(t.roster),
    };
  });

  const nextPlayers = {};
  normalizePlayers(room).forEach((p) => {
    if (p.isDummy) return;
    nextPlayers[p.id] = {
      ...p,
      teamId: validTeamIds.has(p.teamId) ? p.teamId : fallbackTeamId,
    };
  });

  return updateRoomState(roomCode, {
    teams: teamsMap,
    players: nextPlayers,
  });
}

export async function setSandboxPhase(roomCode, phaseId) {
  const safePhase = Math.min(3, Math.max(1, Number(phaseId) || 1));
  return updateRoomState(roomCode, {
    sandboxPhaseOverride: safePhase,
    statusMessage: `Modalità Prova: Fase ${safePhase} attivata dal banco di controllo.`,
  });
}

export async function triggerTestPenalty(roomCode, phaseId = 1, severity = null) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const teams = normalizeTeams(room);
  if (teams.length === 0) return null;

  const pickedTeam = teams[Math.floor(Math.random() * teams.length)];
  const chosenSeverity = severity || (Math.random() < 0.5 ? 'light' : 'heavy');

  const pen = rollPenalty({
    team: pickedTeam,
    teamPlayers: pickedTeam.players || [],
    phaseId,
    severity: chosenSeverity,
    rank: teams.length,
  });

  return updateRoomState(roomCode, {
    activePenalties: [pen],
    statusMessage: `Test Penitenza (Fase ${phaseId}): tocca a ${pickedTeam.name}!`,
  });
}

export async function joinRoom({ roomCode, nickname, teamId, existingPlayerId = null }) {
  const code = roomCode.toUpperCase();
  const room = await getRoom(code);
  if (!room) {
    throw new Error(`Stanza "${code}" non trovata. Controlla il codice sul proiettore.`);
  }

  const trimmedName = nickname.trim().slice(0, 20);
  if (!trimmedName) {
    throw new Error('Inserisci un nickname valido.');
  }

  const playerId =
    existingPlayerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const playerObj = {
    id: playerId,
    nickname: trimmedName,
    teamId,
    isDummy: false,
    joinedAt: Date.now(),
  };

  // Aggiunge automaticamente il nickname al roster della squadra se non già presente
  const targetTeam = room.teams?.[teamId];
  const currentRoster = normalizeRosterArray(targetTeam?.roster);
  const alreadyInRoster = currentRoster.some(
    (name) => name.toLowerCase() === trimmedName.toLowerCase()
  );
  const nextRoster = alreadyInRoster ? currentRoster : [...currentRoster, trimmedName];

  if (!isFirebaseConfigured) {
    const nextPlayers = { ...(room.players || {}), [playerId]: playerObj };
    const nextTeams = targetTeam
      ? {
          ...(room.teams || {}),
          [teamId]: { ...targetTeam, roster: nextRoster },
        }
      : room.teams;
    writeLocalRoom(code, { ...room, players: nextPlayers, teams: nextTeams });
  } else {
    await set(ref(database, `rooms/${code}/players/${playerId}`), sanitize(playerObj));
    if (targetTeam && !alreadyInRoster) {
      await set(ref(database, `rooms/${code}/teams/${teamId}/roster`), sanitize(nextRoster));
    }
  }

  return playerObj;
}

export function subscribeToRoom(roomCode, callback, onError = null) {
  const code = roomCode.toUpperCase();

  if (!isFirebaseConfigured) {
    if (!localListenersByRoom.has(code)) {
      localListenersByRoom.set(code, new Set());
    }
    localListenersByRoom.get(code).add(callback);

    // Emit initial state immediately
    callback(readLocalRoom(code));

    const handleStorage = (e) => {
      if (e.key === `${LOCAL_STORAGE_PREFIX}${code}`) {
        callback(e.newValue ? JSON.parse(e.newValue) : null);
      }
    };

    const handleBroadcast = (event) => {
      if (event.data?.roomCode === code) {
        callback(event.data.data);
      }
    };

    window.addEventListener('storage', handleStorage);
    if (localChannel) {
      localChannel.addEventListener('message', handleBroadcast);
    }

    return () => {
      localListenersByRoom.get(code)?.delete(callback);
      window.removeEventListener('storage', handleStorage);
      if (localChannel) {
        localChannel.removeEventListener('message', handleBroadcast);
      }
    };
  }

  const roomRef = ref(database, `rooms/${code}`);
  const unsubscribe = onValue(
    roomRef,
    (snapshot) => {
      callback(snapshot.exists() ? snapshot.val() : null);
    },
    (err) => {
      console.error('[Firebase subscribeToRoom error]', err);
      if (typeof onError === 'function') onError(err);
    }
  );

  return () => unsubscribe();
}

export async function startGame(roomCode) {
  return updateRoomState(roomCode, {
    isSandbox: false,
    status: 'hub',
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    statusMessage: 'Si parte! Occhi sul proiettore: il barista sta preparando la prima sfida.',
  });
}

export async function applyPodiumResult(
  roomCode,
  { orderedTeamIds, isLongGame = false, gameName = 'Sfida al Bancone' }
) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const normalized = normalizeTeams(room);
  const normalizedById = {};
  const teamsMap = {};
  normalized.forEach((t) => {
    normalizedById[t.id] = t;
    teamsMap[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      order: t.order,
      score: t.score,
      isDummy: t.isDummy,
      roster: normalizeRosterArray(t.roster),
    };
  });

  const teamCount = orderedTeamIds.length;
  const table = getPodiumTable(teamCount, isLongGame);

  const currentMaxCl = Math.max(0, ...normalized.map((t) => t.score));
  const currentPhase = getPhaseFromProgress(
    currentMaxCl,
    room.targetCl,
    room.isSandbox ? room.sandboxPhaseOverride : null
  );
  const multiplier = room.doublePointsNextRound ? 2 : 1;

  const summaryRows = [];
  const penalties = [];

  orderedTeamIds.forEach((teamId, index) => {
    const team = teamsMap[teamId];
    if (!team) return;

    const ruleRow = table[index] || { rank: index + 1, points: 0, penalty: null };
    const awardedCl = ruleRow.points * multiplier;
    const newScore = Number(team.score || 0) + awardedCl;

    teamsMap[teamId] = {
      ...team,
      score: newScore,
    };

    summaryRows.push({
      rank: ruleRow.rank,
      teamId: team.id,
      teamName: team.name,
      teamColor: team.color,
      awardedCl,
      newScore,
      penaltySeverity: ruleRow.penalty,
    });

    if (ruleRow.penalty) {
      const teamPlayers = normalizedById[teamId]?.players || [];
      penalties.push(
        rollPenalty({
          team,
          teamPlayers,
          phaseId: currentPhase.id,
          severity: ruleRow.penalty,
          rank: ruleRow.rank,
        })
      );
    }
  });

  const sortedByScore = Object.values(teamsMap).sort((a, b) => b.score - a.score);
  const leader = sortedByScore[0];
  const hasWinner = !room.isSandbox && leader && leader.score >= room.targetCl;

  const nextRoundCount = (room.roundCount || 0) + 1;
  const nextRoundsSinceEvent = (room.roundsSinceLastEvent || 0) + 1;

  const winnerMsg = hasWinner
    ? `${leader.name} ha riempito la pinta e vinto la serata!`
    : penalties.length > 0
      ? `Fine "${gameName}"! ${summaryRows[0]?.teamName} vince il round — tempo di penitenze al bancone!`
      : `Fine "${gameName}"! ${summaryRows[0]?.teamName} guadagna +${summaryRows[0]?.awardedCl} cl!`;

  return updateRoomState(roomCode, {
    teams: teamsMap,
    status: hasWinner ? 'victory' : room.isSandbox ? 'sandbox' : 'hub',
    winnerTeamId: hasWinner ? leader.id : null,
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    roundCount: nextRoundCount,
    roundsSinceLastEvent: nextRoundsSinceEvent,
    doublePointsNextRound: false,
    activePenalties: hasWinner ? null : penalties.length > 0 ? penalties : null,
    lastPodiumSummary: {
      gameName,
      isLongGame,
      multiplier,
      rows: summaryRows,
      timestamp: Date.now(),
    },
    statusMessage: winnerMsg,
  });
}

export async function applyDirectPoints(
  roomCode,
  { deltasByTeamId = {}, gameName = 'Intermezzo del Barista', summary = '' }
) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const normalized = normalizeTeams(room);
  const teamsMap = {};
  const summaryRows = [];

  normalized.forEach((team, idx) => {
    const delta = Number(deltasByTeamId[team.id] || 0);
    const prevScore = Number(team.score || 0);
    const nextScore = Math.max(0, prevScore + delta);
    const actualDelta = nextScore - prevScore;

    teamsMap[team.id] = {
      id: team.id,
      name: team.name,
      color: team.color,
      order: team.order,
      score: nextScore,
      isDummy: team.isDummy,
      roster: normalizeRosterArray(team.roster),
    };

    summaryRows.push({
      rank: idx + 1,
      teamId: team.id,
      teamName: team.name,
      teamColor: team.color,
      awardedCl: actualDelta,
      newScore: nextScore,
      penaltySeverity: null,
      isDirect: true,
    });
  });

  const sortedByScore = Object.values(teamsMap).sort((a, b) => b.score - a.score);
  const leader = sortedByScore[0];
  const hasWinner = !room.isSandbox && leader && leader.score >= room.targetCl;

  const nextRoundCount = (room.roundCount || 0) + 1;
  const nextRoundsSinceEvent = (room.roundsSinceLastEvent || 0) + 1;

  return updateRoomState(roomCode, {
    teams: teamsMap,
    status: hasWinner ? 'victory' : room.isSandbox ? 'sandbox' : 'hub',
    winnerTeamId: hasWinner ? leader.id : null,
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    roundCount: nextRoundCount,
    roundsSinceLastEvent: nextRoundsSinceEvent,
    activePenalties: null,
    lastPodiumSummary: {
      gameName,
      isLongGame: false,
      isDirect: true,
      multiplier: 1,
      rows: summaryRows,
      timestamp: Date.now(),
    },
    statusMessage: hasWinner
      ? `${leader.name} ha riempito la pinta e vinto la serata!`
      : summary || `Fine "${gameName}"! Pinte aggiornate direttamente al bancone.`,
  });
}

export async function clearActivePenalties(roomCode) {
  return updateRoomState(roomCode, {
    activePenalties: null,
    statusMessage: 'Penitenze scontate! Tutti pronti per la prossima sfida al bancone.',
  });
}

export async function triggerBaristaEvent(roomCode, eventObj) {
  const nextDue = Math.random() < 0.5 ? 2 : 3;
  return updateRoomState(roomCode, {
    activeEvent: eventObj,
    lastEventId: eventObj.id,
    roundsSinceLastEvent: 0,
    nextEventDueIn: nextDue,
    mainRoundsSinceSpecial: 0,
    nextSpecialDueIn: nextDue,
    lastSpecialKind: 'event',
    statusMessage: `Evento del Barista: ${eventObj.title}!`,
  });
}

export async function applyBaristaEventEffect(roomCode) {
  const room = await getRoom(roomCode);
  if (!room || !room.activeEvent || room.activeEvent.applied) return null;

  const event = room.activeEvent;
  const normalized = normalizeTeams(room);
  const teamsMap = {};
  normalized.forEach((t) => {
    teamsMap[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      order: t.order,
      score: t.score,
      isDummy: t.isDummy,
      roster: normalizeRosterArray(t.roster),
    };
  });

  const sorted = Object.values(teamsMap).sort((a, b) => b.score - a.score);
  const leader = sorted[0];
  const last = sorted[sorted.length - 1];

  const updates = {
    activeEvent: { ...event, applied: true },
  };

  if (event.effectType === 'all_bonus_cl') {
    Object.keys(teamsMap).forEach((id) => {
      teamsMap[id] = {
        ...teamsMap[id],
        score: Number(teamsMap[id].score || 0) + (event.effectValue || 5),
      };
    });
    updates.teams = teamsMap;
  } else if (event.effectType === 'tax_leader_cl' && leader) {
    teamsMap[leader.id] = {
      ...leader,
      score: Math.max(0, Number(leader.score || 0) + (event.effectValue || -10)),
    };
    updates.teams = teamsMap;
  } else if (event.effectType === 'double_points_next') {
    updates.doublePointsNextRound = true;
  } else if (event.effectType === 'steal_from_leader' && leader && last && leader.id !== last.id) {
    const amount = Math.min(Number(leader.score || 0), event.effectValue || 15);
    teamsMap[leader.id] = {
      ...leader,
      score: Math.max(0, Number(leader.score || 0) - amount),
    };
    teamsMap[last.id] = {
      ...last,
      score: Number(last.score || 0) + amount,
    };
    updates.teams = teamsMap;
  } else if (event.effectType === 'boost_last_cl' && last) {
    teamsMap[last.id] = {
      ...last,
      score: Number(last.score || 0) + (event.effectValue || 15),
    };
    updates.teams = teamsMap;
  }

  const postTeams = updates.teams || teamsMap;
  const postLeader = Object.values(postTeams).sort((a, b) => b.score - a.score)[0];
  if (!room.isSandbox && postLeader && postLeader.score >= room.targetCl) {
    updates.status = 'victory';
    updates.winnerTeamId = postLeader.id;
    updates.activeEvent = null;
    updates.statusMessage = `${postLeader.name} ha raggiunto il traguardo con l'Evento del Barista!`;
  }

  return updateRoomState(roomCode, updates);
}

export async function clearActiveEvent(roomCode) {
  return updateRoomState(roomCode, {
    activeEvent: null,
    statusMessage: 'Il barista torna dietro al bancone. Pronti per la prossima sfida!',
  });
}

/**
 * ============================================================================
 * SYNC LIVE MINIGIOCHI CON TELEFONO (gameState & gameActions)
 * ============================================================================
 */

export async function setGameState(roomCode, stateObj) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(stateObj);
  if (!isFirebaseConfigured) {
    const current = readLocalRoom(code);
    if (!current) return null;
    writeLocalRoom(code, { ...current, gameState: clean });
    return clean;
  }
  await set(ref(database, `rooms/${code}/gameState`), clean);
  return clean;
}

export async function patchGameState(roomCode, partialObj) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(partialObj);
  if (!isFirebaseConfigured) {
    const current = readLocalRoom(code);
    if (!current) return null;
    const nextState = { ...(current.gameState || {}), ...clean };
    writeLocalRoom(code, { ...current, gameState: nextState });
    return nextState;
  }
  await update(ref(database, `rooms/${code}/gameState`), clean);
  return clean;
}

export async function submitGameAction(roomCode, actionKey, payload) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(payload);
  if (!isFirebaseConfigured) {
    const current = readLocalRoom(code);
    if (!current) return null;
    const nextActions = { ...(current.gameActions || {}), [actionKey]: clean };
    writeLocalRoom(code, { ...current, gameActions: nextActions });
    return clean;
  }
  await set(ref(database, `rooms/${code}/gameActions/${actionKey}`), clean);
  return clean;
}

export async function submitGameActionIfEmpty(roomCode, actionKey, payload) {
  const code = roomCode.toUpperCase();
  const clean = sanitize(payload);
  if (!isFirebaseConfigured) {
    const current = readLocalRoom(code);
    if (!current) return { committed: false, value: null };
    const existing = current.gameActions?.[actionKey];
    if (existing) return { committed: false, value: existing };
    const nextActions = { ...(current.gameActions || {}), [actionKey]: clean };
    writeLocalRoom(code, { ...current, gameActions: nextActions });
    return { committed: true, value: clean };
  }
  const actionRef = ref(database, `rooms/${code}/gameActions/${actionKey}`);
  const result = await runTransaction(actionRef, (currentValue) => {
    if (currentValue !== null && currentValue !== undefined) {
      return undefined;
    }
    return clean;
  });
  return {
    committed: Boolean(result.committed),
    value: result.snapshot.val(),
  };
}

export async function clearGameData(roomCode) {
  return updateRoomState(roomCode, {
    gameState: null,
    gameActions: null,
  });
}

export async function launchMinigame(roomCode, gameId, gameName, gameCategory = null) {
  const room = await getRoom(roomCode);
  const updates = {
    status: 'minigame',
    activeGame: gameId,
    activeGameId: gameId,
    gameState: null,
    gameActions: null,
    activePenalties: null,
    activeEvent: null,
    statusMessage: `Prova attiva: ${gameName}! Guarda il proiettore.`,
  };

  if (room && !room.isSandbox) {
    const prevCounts = { ...(room.gamePlayCounts || {}) };
    prevCounts[gameId] = Number(prevCounts[gameId] || 0) + 1;
    updates.gamePlayCounts = prevCounts;

    if (gameCategory === 'phone' || gameCategory === 'live') {
      updates.lastMainCategory = gameCategory;
      updates.mainRoundsSinceSpecial = Number(room.mainRoundsSinceSpecial || 0) + 1;
    } else if (gameCategory === 'intermezzo') {
      updates.mainRoundsSinceSpecial = 0;
      updates.nextSpecialDueIn = Math.random() < 0.5 ? 2 : 3;
      updates.lastSpecialKind = 'intermezzo';
    }
  }

  return updateRoomState(roomCode, updates);
}

export async function returnToHub(roomCode) {
  const room = await getRoom(roomCode);
  const isSandbox = Boolean(room?.isSandbox);
  return updateRoomState(roomCode, {
    status: isSandbox ? 'sandbox' : 'hub',
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    statusMessage: isSandbox
      ? 'Di nuovo nel Menu Prove (Sandbox). Scegli la prossima sfida da testare.'
      : 'Di nuovo al bancone! In attesa della prossima sfida.',
  });
}

export async function resetRoomForRematch(roomCode, returnToHome = false) {
  const room = await getRoom(roomCode);
  if (!room) return null;

  const teamsMap = {};
  normalizeTeams(room).forEach((t, idx) => {
    teamsMap[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      order: idx,
      score: 0,
      isDummy: t.isDummy,
      roster: normalizeRosterArray(t.roster),
    };
  });

  return updateRoomState(roomCode, {
    teams: teamsMap,
    status: returnToHome ? 'home' : 'hub',
    roundCount: 0,
    roundsSinceLastEvent: 0,
    nextEventDueIn: 2,
    doublePointsNextRound: false,
    gamePlayCounts: {},
    lastMainCategory: null,
    mainRoundsSinceSpecial: 0,
    nextSpecialDueIn: 2,
    lastSpecialKind: null,
    activeGame: null,
    activeGameId: null,
    gameState: null,
    gameActions: null,
    activeEvent: null,
    activePenalties: null,
    lastPodiumSummary: null,
    winnerTeamId: null,
    statusMessage: returnToHome
      ? 'Tornati alla Home del Bar. I dispositivi restano connessi!'
      : 'Nuova partita iniziata! Pinte vuote, si riparte da Happy Hour!',
  });
}
