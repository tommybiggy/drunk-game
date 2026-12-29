import { GAMES_REGISTRY, getGamesByCategory } from '../config/gamesRegistry';

/**
 * Regia Automatica della Serata ("🎲 PROSSIMA SFIDA CONSIGLIATA"):
 * - Alterna automaticamente tra una sfida Con Telefono ('phone') e una Dal Vivo ('live') (50/50).
 * - Non ripete sfide già giocate finché non sono uscite tutte nella stessa categoria.
 * - Ogni 2–3 sfide principali propone automaticamente uno slot speciale
 *   (Intermezzo oppure Evento del Barista).
 */
export function pickRecommendedNextAction(room) {
  const playCounts = room?.gamePlayCounts || {};
  const lastMainCategory = room?.lastMainCategory || null;
  const mainSinceSpecial = Number(room?.mainRoundsSinceSpecial || 0);
  const nextSpecialDueIn = Number(room?.nextSpecialDueIn || 2);
  const lastSpecialKind = room?.lastSpecialKind || null; // 'intermezzo' | 'event'

  // 1. Slot speciale ogni 2–3 sfide principali (se è già stato giocato almeno 1 round)
  if ((room?.roundCount || 0) >= 2 && mainSinceSpecial >= nextSpecialDueIn) {
    const preferIntermezzo =
      lastSpecialKind === 'event'
        ? true
        : lastSpecialKind === 'intermezzo'
          ? false
          : Math.random() < 0.55;

    if (preferIntermezzo) {
      const intermezzi = getGamesByCategory('intermezzo').filter((g) => g.status === 'ready');
      if (intermezzi.length > 0) {
        const minCount = Math.min(...intermezzi.map((g) => Number(playCounts[g.id] || 0)));
        const freshPool = intermezzi.filter((g) => Number(playCounts[g.id] || 0) === minCount);
        const picked = freshPool[Math.floor(Math.random() * freshPool.length)] || intermezzi[0];
        if (picked) {
          return {
            kind: 'game',
            game: picked,
            slotLabel: 'SLOT SPECIALE • INTERMEZZO',
            reason: 'Dopo 2–3 sfide principali, tocca a Chi Offre di Più!',
          };
        }
      }
    }

    return {
      kind: 'event',
      game: null,
      slotLabel: 'SLOT SPECIALE • EVENTO BARISTA',
      reason: 'È il momento perfetto per un Evento Casuale del Barista!',
    };
  }

  // 2. Alternanza 50/50 tra Con Telefono ('phone') e Dal Vivo ('live')
  let targetCategory;
  if (lastMainCategory === 'phone') {
    targetCategory = 'live';
  } else if (lastMainCategory === 'live') {
    targetCategory = 'phone';
  } else {
    targetCategory = Math.random() < 0.5 ? 'phone' : 'live';
  }

  const candidates = getGamesByCategory(targetCategory).filter((g) => g.status === 'ready');
  const pool =
    candidates.length > 0
      ? candidates
      : GAMES_REGISTRY.filter((g) => g.status === 'ready' && g.category !== 'intermezzo');

  const minPlayed = Math.min(...pool.map((g) => Number(playCounts[g.id] || 0)));
  const leastPlayed = pool.filter((g) => Number(playCounts[g.id] || 0) === minPlayed);
  const pickedGame = leastPlayed[Math.floor(Math.random() * leastPlayed.length)] || pool[0];

  return {
    kind: 'game',
    game: pickedGame,
    slotLabel:
      targetCategory === 'phone'
        ? 'CONSIGLIATA • CON TELEFONO'
        : 'CONSIGLIATA • DAL VIVO',
    reason:
      minPlayed === 0
        ? `Alternanza 50/50 (${targetCategory === 'phone' ? 'Telefono' : 'Dal Vivo'}) • Mai giocata stasera`
        : `Alternanza 50/50 • Nuovo giro completo`,
  };
}
