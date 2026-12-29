/**
 * Gestore di pescaggio casuale senza ripetizioni nella sessione corrente.
 * Mantiene gli indici già estratti per ciascun mazzo (`deckId`) sia in memoria
 * sia in `sessionStorage` così nulla si ripete durante tutta la serata
 * (anche in caso di ricaricamento accidentale del browser!).
 */

const STORAGE_KEY = 'al_bancone_used_decks_v1';
const usedIndicesByDeck = new Map();

function hydrateFromSession() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.entries(parsed).forEach(([deckId, arr]) => {
        if (Array.isArray(arr)) {
          usedIndicesByDeck.set(deckId, new Set(arr));
        }
      });
    }
  } catch {
    // Fallback silenzioso in memoria
  }
}

function persistToSession() {
  if (typeof window === 'undefined') return;
  try {
    const serialized = {};
    usedIndicesByDeck.forEach((setVal, deckId) => {
      serialized[deckId] = Array.from(setVal);
    });
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
  } catch {
    // Ignora errori quota/private mode
  }
}

hydrateFromSession();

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
  persistToSession();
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
  persistToSession();
}
