/**
 * Utility unica di normalizzazione dati Firebase Realtime Database.
 * Supporta la modalità "1 telefono per squadra" con anagrafica giocatori (`roster`)
 * gestibile manualmente dal PC centrale, separata dai dispositivi reali connessi (`connectedDevices`).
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

export function normalizeRosterArray(rawRoster) {
  if (!rawRoster) return [];
  const arr = Array.isArray(rawRoster) ? rawRoster : Object.values(rawRoster);
  return arr
    .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
    .filter(Boolean);
}

export function normalizeTeams(roomData) {
  if (!roomData || !roomData.teams || typeof roomData.teams !== 'object') {
    return [];
  }

  const allDevices = normalizePlayers(roomData);

  return Object.entries(roomData.teams)
    .filter(([, t]) => t && typeof t === 'object')
    .map(([key, t], fallbackIdx) => {
      const id = t.id || key;
      const connectedDevices = allDevices.filter((p) => p.teamId === id);
      const realDevices = connectedDevices.filter((p) => !p.isDummy);
      const storedRoster = normalizeRosterArray(t.roster);

      // Costruisce l'elenco unificato dei nomi:
      // 1) tutti i nomi nel roster manuale del PC (mantenendo ordine)
      // 2) eventuali dispositivi connessi il cui nickname non è ancora nel roster
      // 3) fallback ['Giocatore 1'] se sia roster che dispositivi sono vuoti
      const combinedNames = [...storedRoster];
      const lowerSet = new Set(combinedNames.map((n) => n.toLowerCase()));

      connectedDevices.forEach((dev) => {
        const nick = dev.nickname.trim();
        if (nick && !lowerSet.has(nick.toLowerCase())) {
          combinedNames.push(nick);
          lowerSet.add(nick.toLowerCase());
        }
      });

      const effectiveNames =
        combinedNames.length > 0 ? combinedNames : ['Giocatore 1'];

      const players = effectiveNames.map((name, idx) => {
        const matchedDevice = connectedDevices.find(
          (d) => d.nickname.trim().toLowerCase() === name.toLowerCase()
        );
        return {
          id: matchedDevice ? matchedDevice.id : `roster_${id}_${idx}`,
          nickname: name,
          teamId: id,
          isDummy: Boolean(t.isDummy),
          isRosterOnly: !matchedDevice,
          deviceId: matchedDevice ? matchedDevice.id : null,
        };
      });

      return {
        ...t,
        id,
        name: t.name || `Squadra ${fallbackIdx + 1}`,
        color: t.color || '#d97706',
        order: typeof t.order === 'number' ? t.order : fallbackIdx,
        score: Number(t.score || 0),
        isDummy: Boolean(t.isDummy),
        roster: storedRoster,
        rosterNames: effectiveNames,
        connectedDevices,
        deviceCount: realDevices.length,
        players,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function getRealPlayersCount(roomData) {
  return normalizePlayers(roomData).filter((p) => !p.isDummy).length;
}
