/**
 * Motore Audio sintetizzato da Pub Vintage (Web Audio API nativa — zero file MP3 esterni).
 * Si sblocca automaticamente al primo click/tocco dell'utente.
 */

const STORAGE_KEY = 'al_bancone_audio_prefs_v1';

let audioCtx = null;
let noiseBuffer = null;

function loadPrefs() {
  if (typeof window === 'undefined') return { enabled: true, volume: 0.7 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { enabled: true, volume: 0.7 };
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed.enabled !== false,
      volume:
        typeof parsed.volume === 'number'
          ? Math.min(1, Math.max(0, parsed.volume))
          : 0.7,
    };
  } catch {
    return { enabled: true, volume: 0.7 };
  }
}

let state = loadPrefs();
const listeners = new Set();

function persistAndNotify() {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }
  listeners.forEach((cb) => {
    try {
      cb({ ...state });
    } catch {
      // ignore
    }
  });
}

export function getAudioSettings() {
  return { ...state };
}

export function setAudioEnabled(enabled) {
  state = { ...state, enabled: Boolean(enabled) };
  persistAndNotify();
  if (state.enabled) {
    unlockAudio();
  }
}

export function setAudioVolume(volume) {
  const clamped = Math.min(1, Math.max(0, Number(volume) || 0));
  state = { ...state, volume: clamped, enabled: clamped > 0 ? state.enabled : false };
  persistAndNotify();
}

export function subscribeAudioSettings(cb) {
  listeners.add(cb);
  cb({ ...state });
  return () => listeners.delete(cb);
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getContext();
}

// Sblocca automaticamente l'AudioContext al primo gesto dell'utente
if (typeof window !== 'undefined') {
  const autoUnlock = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', autoUnlock, true);
    window.removeEventListener('keydown', autoUnlock, true);
  };
  window.addEventListener('pointerdown', autoUnlock, true);
  window.addEventListener('keydown', autoUnlock, true);
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = ctx.sampleRate * 1.5;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function canPlay() {
  return state.enabled && state.volume > 0.001;
}

function masterGain(ctx, level = 1) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(level * state.volume, ctx.currentTime);
  g.connect(ctx.destination);
  return g;
}

function playTone(
  ctx,
  dest,
  {
    type = 'triangle',
    freq = 440,
    endFreq = null,
    startOffset = 0,
    duration = 0.12,
    gain = 0.3,
  }
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.25));
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(env);
  env.connect(dest);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * 1. Suono meccanico/legno discreto per bottoni principali
 */
export function playClick() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.35);
  playTone(ctx, out, {
    type: 'triangle',
    freq: 520,
    endFreq: 210,
    duration: 0.045,
    gain: 0.45,
  });
}

/**
 * 2. Versata birra + bollicine quando le pinte si riempiono
 */
export function playBeerPour() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.45);
  const now = ctx.currentTime;

  // Frizzo della schiuma (rumore filtrato bandpass)
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(3600, now + 0.75);
  filter.Q.value = 1.6;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.001, now);
  noiseGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

  src.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(out);
  src.start(now);
  src.stop(now + 0.9);

  // Bollicine allegre ascendenti
  const bubbleFreqs = [340, 420, 510, 620, 740, 880];
  bubbleFreqs.forEach((f, idx) => {
    playTone(ctx, out, {
      type: 'sine',
      freq: f,
      endFreq: f * 1.45,
      startOffset: 0.08 + idx * 0.1,
      duration: 0.09,
      gain: 0.22,
    });
  });
}

/**
 * 3. Ticchettio standard timer
 */
export function playTick() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.35);
  playTone(ctx, out, {
    type: 'triangle',
    freq: 760,
    endFreq: 420,
    duration: 0.04,
    gain: 0.4,
  });
}

/**
 * 4. Ticchettio urgente (ultimi 5 secondi)
 */
export function playUrgentTick() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.5);
  playTone(ctx, out, {
    type: 'square',
    freq: 1080,
    endFreq: 860,
    duration: 0.065,
    gain: 0.28,
  });
}

/**
 * 5. Buzzer fine tempo / errore / pacco negativo
 */
export function playBuzzer() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.5);
  playTone(ctx, out, {
    type: 'sawtooth',
    freq: 175,
    endFreq: 130,
    startOffset: 0,
    duration: 0.22,
    gain: 0.36,
  });
  playTone(ctx, out, {
    type: 'sawtooth',
    freq: 135,
    endFreq: 95,
    startOffset: 0.22,
    duration: 0.32,
    gain: 0.38,
  });
}

/**
 * 6. Lancio freccetta + tonfo sul bersaglio in sughero
 */
export function playDartThrow() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.5);
  const now = ctx.currentTime;

  // Whoosh veloce
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(1800, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.22, now + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  src.connect(filter);
  filter.connect(g);
  g.connect(out);
  src.start(now);
  src.stop(now + 0.13);

  // Thud nel sughero
  playTone(ctx, out, {
    type: 'sine',
    freq: 185,
    endFreq: 68,
    startOffset: 0.08,
    duration: 0.09,
    gain: 0.6,
  });
}

/**
 * 7. Scoppio palloncino ('red' = acuto festoso, 'black' = tonfo grave)
 */
export function playBalloonPop(type = 'red') {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.55);
  const now = ctx.currentTime;

  // Scoppio secco
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(type === 'red' ? 2200 : 750, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.55, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  src.connect(filter);
  filter.connect(g);
  g.connect(out);
  src.start(now);
  src.stop(now + 0.11);

  if (type === 'red') {
    playTone(ctx, out, { type: 'triangle', freq: 587, startOffset: 0.05, duration: 0.12, gain: 0.35 });
    playTone(ctx, out, { type: 'triangle', freq: 880, startOffset: 0.13, duration: 0.2, gain: 0.38 });
  } else {
    playTone(ctx, out, { type: 'sawtooth', freq: 210, endFreq: 85, startOffset: 0.06, duration: 0.32, gain: 0.36 });
  }
}

/**
 * 8. Esplosione mina in Campo Minato
 */
export function playExplosion() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.65);
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(120, now + 0.65);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.65, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  src.connect(filter);
  filter.connect(g);
  g.connect(out);
  src.start(now);
  src.stop(now + 0.75);

  playTone(ctx, out, {
    type: 'sine',
    freq: 130,
    endFreq: 34,
    startOffset: 0,
    duration: 0.55,
    gain: 0.7,
  });
}

/**
 * 9. Allarme ironico per Sabotaggi / Superpoteri
 */
export function playSabotage() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.45);
  playTone(ctx, out, {
    type: 'sawtooth',
    freq: 520,
    endFreq: 820,
    startOffset: 0,
    duration: 0.14,
    gain: 0.28,
  });
  playTone(ctx, out, {
    type: 'sawtooth',
    freq: 820,
    endFreq: 420,
    startOffset: 0.14,
    duration: 0.16,
    gain: 0.28,
  });
  playTone(ctx, out, {
    type: 'sawtooth',
    freq: 460,
    endFreq: 900,
    startOffset: 0.3,
    duration: 0.18,
    gain: 0.26,
  });
}

/**
 * 10. Scatto ruota Roulette del Barista
 */
export function playRouletteTick() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.38);
  playTone(ctx, out, {
    type: 'triangle',
    freq: 1180,
    endFreq: 390,
    duration: 0.032,
    gain: 0.48,
  });
}

/**
 * 11. Accordo vintage di Reveal (Bluff, Stima, Chi Offre di Più, Eventi)
 */
export function playReveal() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.5);
  const notes = [392.0, 493.88, 587.33, 783.99]; // Sol maggiore
  notes.forEach((freq, idx) => {
    playTone(ctx, out, {
      type: 'triangle',
      freq,
      startOffset: idx * 0.075,
      duration: 0.34,
      gain: 0.32,
    });
  });
}

/**
 * 12. Fanfara di Vittoria & Brindisi di Mezzanotte
 */
export function playVictory() {
  if (!canPlay()) return;
  const ctx = getContext();
  if (!ctx) return;
  const out = masterGain(ctx, 0.58);
  const melody = [
    { f: 523.25, t: 0.0, d: 0.14 },
    { f: 659.25, t: 0.13, d: 0.14 },
    { f: 783.99, t: 0.26, d: 0.14 },
    { f: 1046.5, t: 0.4, d: 0.45 },
    { f: 783.99, t: 0.62, d: 0.14 },
    { f: 1046.5, t: 0.78, d: 0.75 },
  ];
  melody.forEach((n) => {
    playTone(ctx, out, {
      type: 'triangle',
      freq: n.f,
      startOffset: n.t,
      duration: n.d,
      gain: 0.36,
    });
    playTone(ctx, out, {
      type: 'sine',
      freq: n.f * 0.5,
      startOffset: n.t,
      duration: n.d,
      gain: 0.18,
    });
  });
}
