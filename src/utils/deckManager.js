/**
 * Gestore di pescaggio casuale senza ripetizioni nella sessione corrente.
 * Mantiene in memoria gli indici già estratti per ciascun mazzo (`deckId`)
 * e rimescola automaticamente solo quando tutte le voci sono state usate.
 */

const usedIndicesByDeck = new Map();

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Pesca 1 elemento casuale da `items` senza ripetizioni nella sessione.
 */
export function drawUnique(deckId, items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;

  let used = usedIndicesByDeck.get(deckId);
  if (!used || used.size >= items.length) {
    used = new Set();
    usedIndicesByDeck.set(deckId, used);
  }

  const availableIndices = [];
  for (let i = 0; i < items.length; i += 1) {
    if (!used.has(i)) availableIndices.push(i);
  }

  const pickedIdx =
    availableIndices[Math.floor(Math.random() * availableIndices.length)];
  used.add(pickedIdx);
  return items[pickedIdx];
}

/**
 * Pesca `count` elementi distinti da `items` senza ripetizioni nella sessione.
 */
export function drawMultipleUnique(deckId, items = [], count = 1) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const targetCount = Math.min(count, items.length);
  const results = [];
  const batchPicked = new Set();

  for (let i = 0; i < targetCount; i += 1) {
    let candidate = drawUnique(deckId, items);
    let safety = 0;
    while (batchPicked.has(candidate) && safety < items.length) {
      candidate = drawUnique(deckId, items);
      safety += 1;
    }
    batchPicked.add(candidate);
    results.push(candidate);
  }

  return shuffleArray(results);
}

/**
 * Resetta un singolo mazzo (o tutti se deckId è omesso).
 */
export function resetDeck(deckId = null) {
  if (deckId) {
    usedIndicesByDeck.delete(deckId);
  } else {
    usedIndicesByDeck.clear();
  }
}
