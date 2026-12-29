/**
 * Utility unica di normalizzazione dati Firebase Realtime Database.
 * In Firebase gli oggetti vuoti e gli array vuoti diventano `undefined` o mappe `{ id: {...} }`.
 * Questa funzione garantisce che ogni schermata e minigioco riceva SEMPRE un array valido
 * di squadre con `players: []` (mai undefined) e `score` numerico.
 */

export function normalizePlayers(roomData) {
  if (!roomData || !roomData.players || typeof roomData.players !== 'object') {
    return [];
  }
  return Object.entries(roomData.players)
    .filter(([, p]) => p && typeof p === 'object')
    .map(([key, p]) => ({
      ...p,
      id: p.id || key,
      nickname: p.nickname || 'Giocatore',
      teamId: p.teamId || '',
      isDummy: Boolean(p.isDummy),
    }));
}

export function normalizeTeams(roomData) {
  if (!roomData || !roomData.teams || typeof roomData.teams !== 'object') {
    return [];
  }

  const allPlayers = normalizePlayers(roomData);

  return Object.entries(roomData.teams)
    .filter(([, t]) => t && typeof t === 'object')
    .map(([key, t], fallbackIdx) => {
      const id = t.id || key;
      const teamPlayers = allPlayers.filter((p) => p.teamId === id);
      return {
        ...t,
        id,
        name: t.name || `Squadra ${fallbackIdx + 1}`,
        color: t.color || '#d97706',
        order: typeof t.order === 'number' ? t.order : fallbackIdx,
        score: Number(t.score || 0),
        isDummy: Boolean(t.isDummy),
        players: teamPlayers,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function getRealPlayersCount(roomData) {
  return normalizePlayers(roomData).filter((p) => !p.isDummy).length;
}
