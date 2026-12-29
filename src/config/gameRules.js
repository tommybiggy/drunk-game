/**
 * Regole centralizzate per "Al Bancone" — Party Game 18+ di Capodanno.
 * Palette e atmosfere di fase aggiornate al design system "Pub Vintage / Carta & Lavagna".
 */

export const DURATION_OPTIONS = [
  { id: '1h', label: '1 ora', targetCl: 100, subtitle: 'Giro rapido' },
  { id: '1h30', label: '1 ora e 30', targetCl: 150, subtitle: 'Classica da pub' },
  { id: '2h', label: '2 ore', targetCl: 200, subtitle: 'Serata piena' },
  { id: '2h30', label: '2 ore e 30', targetCl: 250, subtitle: 'Maratona Capodanno' },
];

export const TEAM_COLOR_PALETTE = [
  { id: 'amber', name: 'Ambra Birra', hex: '#d97706' },
  { id: 'stamp', name: 'Rosso Timbro', hex: '#c83e2b' },
  { id: 'teal', name: 'Ottanio Pub', hex: '#1e6f68' },
  { id: 'burgundy', name: 'Bordeaux Vino', hex: '#8b2942' },
  { id: 'forest', name: 'Verde Assenzio', hex: '#2f6f46' },
  { id: 'brass', name: 'Ottone Antico', hex: '#9f7234' },
  { id: 'navy', name: 'Blu Inchiostro', hex: '#2b4c7e' },
  { id: 'rust', name: 'Ruggine Negroni', hex: '#b84a1c' },
];

export const DEFAULT_TEAMS = [
  { id: 'team_1', name: 'Luppoli Selvaggi', color: '#d97706' },
  { id: 'team_2', name: 'Spritz Assassini', color: '#c83e2b' },
  { id: 'team_3', name: 'Gin Tonic Gang', color: '#1e6f68' },
  { id: 'team_4', name: 'Amaro del Capo', color: '#8b2942' },
];

/**
 * Fasi del gioco calcolate sulla % raggiunta dalla squadra in testa.
 * Atmosfera 100% Pub Vintage (mai cyberpunk/neon).
 */
export const GAME_PHASES = [
  {
    id: 1,
    key: 'happy_hour',
    name: 'Fase 1 – Happy Hour',
    shortName: 'Happy Hour',
    minPct: 0,
    maxPct: 33,
    tagline: 'Si scalda il bancone. Sorsi leggeri, risate grosse.',
    bgHex: '#111915',
    panelHex: '#1b2420',
    borderHex: '#d4c5a3',
    accentHex: '#d97706',
    secondaryHex: '#b08968',
    stampBg: '#f3e9d2',
    stampInk: '#92400e',
  },
  {
    id: 2,
    key: 'bancone_caldo',
    name: 'Fase 2 – Bancone Caldo',
    shortName: 'Bancone Caldo',
    minPct: 33,
    maxPct: 66,
    tagline: 'Il locale si scalda. Timbri rossi e penitenze più toste.',
    bgHex: '#191310',
    panelHex: '#251b16',
    borderHex: '#d89b72',
    accentHex: '#c83e2b',
    secondaryHex: '#d97706',
    stampBg: '#f3e9d2',
    stampInk: '#c83e2b',
  },
  {
    id: 3,
    key: 'afterhours',
    name: 'Fase 3 – Afterhours',
    shortName: 'Afterhours',
    minPct: 66,
    maxPct: 100,
    tagline: 'Antracite profondo, oro vecchio e timbri rosso sangue. Ultimo miglio!',
    bgHex: '#110e0e',
    panelHex: '#1d1717',
    borderHex: '#c99a2e',
    accentHex: '#c99a2e',
    secondaryHex: '#9e231b',
    stampBg: '#f3e9d2',
    stampInk: '#9e231b',
  },
];

export function getPhaseById(phaseId = 1) {
  const clamped = Math.min(3, Math.max(1, Number(phaseId) || 1));
  return GAME_PHASES[clamped - 1];
}

/**
 * Restituisce la fase attiva in base al punteggio massimo e al traguardo in cl,
 * oppure usa `overridePhaseId` in Modalità Prova (Sandbox).
 */
export function getPhaseFromProgress(maxCl = 0, targetCl = 150, overridePhaseId = null) {
  const safeTarget = Math.max(1, targetCl);
  const pct = Math.min(100, (maxCl / safeTarget) * 100);
  if (overridePhaseId) {
    return { ...getPhaseById(overridePhaseId), leaderPct: pct };
  }
  if (pct < 33) return { ...GAME_PHASES[0], leaderPct: pct };
  if (pct < 66) return { ...GAME_PHASES[1], leaderPct: pct };
  return { ...GAME_PHASES[2], leaderPct: pct };
}

/**
 * Tabelle punteggi podio e severità penitenze (null | 'light' | 'heavy').
 */
export const PODIUM_TABLES = {
  standard: {
    4: [
      { rank: 1, points: 25, penalty: null },
      { rank: 2, points: 15, penalty: null },
      { rank: 3, points: 5, penalty: 'light' },
      { rank: 4, points: 0, penalty: 'heavy' },
    ],
    3: [
      { rank: 1, points: 25, penalty: null },
      { rank: 2, points: 12, penalty: null },
      { rank: 3, points: 0, penalty: 'heavy' },
    ],
    2: [
      { rank: 1, points: 25, penalty: null },
      { rank: 2, points: 5, penalty: 'light' },
    ],
  },
  long: {
    4: [
      { rank: 1, points: 35, penalty: null },
      { rank: 2, points: 20, penalty: null },
      { rank: 3, points: 10, penalty: 'light' },
      { rank: 4, points: 0, penalty: 'heavy' },
    ],
    3: [
      { rank: 1, points: 35, penalty: null },
      { rank: 2, points: 18, penalty: null },
      { rank: 3, points: 0, penalty: 'heavy' },
    ],
    2: [
      { rank: 1, points: 35, penalty: null },
      { rank: 2, points: 10, penalty: 'light' },
    ],
  },
};

export function getPodiumTable(teamCount, isLongGame = false) {
  const mode = isLongGame ? 'long' : 'standard';
  const clampedCount = Math.min(4, Math.max(2, teamCount));
  return PODIUM_TABLES[mode][clampedCount];
}

/**
 * Intensità penitenze scalata per fase (1-3) e severità ('light' | 'heavy').
 * Equivalenza fissa: 1 shot = 2 sorsi, ½ shot = 1 sorso.
 */
export const PENALTY_DOSAGES = {
  1: {
    light: {
      all: { shots: '½ shot', sips: '1 sorso' },
      single: { shots: '1 shot', sips: '2 sorsi' },
    },
    heavy: {
      all: { shots: '1 shot', sips: '2 sorsi' },
      single: { shots: '1 shot e ½', sips: '3 sorsi' },
    },
  },
  2: {
    light: {
      all: { shots: '1 shot', sips: '2 sorsi' },
      single: { shots: '1 shot e ½', sips: '3 sorsi' },
    },
    heavy: {
      all: { shots: '1 shot e ½', sips: '3 sorsi' },
      single: { shots: '2 shot', sips: '4 sorsi' },
    },
  },
  3: {
    light: {
      all: { shots: '1 shot e ½', sips: '3 sorsi' },
      single: { shots: '2 shot', sips: '4 sorsi' },
    },
    heavy: {
      all: { shots: '2 shot', sips: '4 sorsi' },
      single: { shots: '2 shot e ½', sips: '5 sorsi' },
    },
  },
};

/**
 * Estrae una penitenza completa per una squadra:
 * sceglie casualmente 1 dei 3 bersagli e calcola sia Shot che Sorsi.
 */
export function rollPenalty({ team, teamPlayers = [], phaseId = 1, severity = 'light', rank = 4 }) {
  const safePhase = Math.min(3, Math.max(1, phaseId));
  const targetTypes = ['all', 'chosen', 'random'];
  const pickedType = targetTypes[Math.floor(Math.random() * targetTypes.length)];

  let targetLabel = 'Tutta la squadra';
  let targetPlayerId = null;
  let targetPlayerName = null;
  let dosageBucket = 'all';

  if (pickedType === 'chosen') {
    targetLabel = '1 giocatore scelto dalla squadra';
    dosageBucket = 'single';
  } else if (pickedType === 'random') {
    dosageBucket = 'single';
    if (teamPlayers.length > 0) {
      const victim = teamPlayers[Math.floor(Math.random() * teamPlayers.length)];
      targetPlayerId = victim.id;
      targetPlayerName = victim.nickname;
      targetLabel = `Estratto a sorte: ${victim.nickname}`;
    } else {
      targetLabel = 'Estratto a sorte: (nessun telefono connesso — decide la sorte al tavolo!)';
    }
  }

  const dosage = PENALTY_DOSAGES[safePhase][severity][dosageBucket];

  return {
    id: `pen_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    teamId: team.id,
    teamName: team.name,
    teamColor: team.color,
    rank,
    phaseId: safePhase,
    severity,
    severityLabel: severity === 'heavy' ? 'Penitenza Pesante' : 'Penitenza Leggera',
    targetType: pickedType,
    targetLabel,
    targetPlayerId,
    targetPlayerName,
    shots: dosage.shots,
    sips: dosage.sips,
  };
}

const FORBIDDEN_WORDS = [
  'CAPODANNO',
  'BERE',
  'SHOT',
  'BIRRA',
  'NO',
  'IO',
  'MEZZANOTTE',
  'BRINDISI',
];

/**
 * Set di 8 Eventi Casuali del Barista.
 */
export const BARISTA_EVENTS = [
  {
    id: 'giro_casa',
    title: 'Giro Offre la Casa!',
    badge: 'BRINDISI COLLETTIVO',
    icon: 'Beer',
    accent: '#d97706',
    description:
      'Il barista stappa una bottiglia speciale! Tutti i giocatori alzano il bicchiere e bevono 1 sorso insieme per festeggiare. In più, ogni squadra guadagna +5 cl nella propria pinta!',
    dosageNote: '½ shot / 1 sorso per TUTTI i giocatori',
    effectType: 'all_bonus_cl',
    effectValue: 5,
    actionLabel: 'Applica +5 cl a tutte le squadre',
  },
  {
    id: 'parola_vietata',
    title: 'Parola Vietata al Bancone',
    badge: 'REGOLA ATTIVA',
    icon: 'Ban',
    accent: '#c83e2b',
    description:
      'Da questo momento fino al prossimo Evento del Barista, chiunque pronunci la parola vietata qui sotto paga subito pegno!',
    dosageNote: '½ shot / 1 sorso ogni volta che scappa la parola',
    effectType: 'forbidden_word',
    actionLabel: null,
  },
  {
    id: 'tassa_primo',
    title: 'Tassa sul Primo',
    badge: 'COLPO AL LEADER',
    icon: 'Crown',
    accent: '#b84a1c',
    description:
      'Chi comanda il bancone paga il conto! La squadra attualmente in 1ª posizione deve bere un giro punitivo... oppure pagare una tassa di -10 cl dalla propria pinta.',
    dosageNote: '1 shot / 2 sorsi per tutta la squadra in testa (oppure -10 cl)',
    effectType: 'tax_leader_cl',
    effectValue: -10,
    actionLabel: 'Riscuoti tassa (-10 cl al 1° posto)',
  },
  {
    id: 'all_in_x2',
    title: 'All-In: Punti Doppi!',
    badge: 'MOLTIPLICATORE x2',
    icon: 'Flame',
    accent: '#9e231b',
    description:
      'Il barista alza la posta! La prossima sfida assegnerà PUNTI DOPPI (x2) a tutte le posizioni sul podio. Preparatevi a ribaltare la classifica!',
    dosageNote: 'Prossimo podio: cl raddoppiati automaticamente',
    effectType: 'double_points_next',
    actionLabel: 'Attiva Punti Doppi (x2) sul prossimo round',
  },
  {
    id: 'scambio_boccale',
    title: 'Scambio di Boccale',
    badge: 'FURTO AL BANCONE',
    icon: 'ArrowLeftRight',
    accent: '#1e6f68',
    description:
      'Colpo di mano mentre il barista è girato! La squadra attualmente ultima ruba 15 cl direttamente dalla pinta della squadra in 1ª posizione.',
    dosageNote: 'Ultima squadra +15 cl | Prima squadra -15 cl',
    effectType: 'steal_from_leader',
    effectValue: 15,
    actionLabel: "Esegui furto (15 cl dal 1° all'ultimo)",
  },
  {
    id: 'mano_debole',
    title: 'Mano Debole Obbligatoria',
    badge: 'SFIDA DI DESTREZZA',
    icon: 'Hand',
    accent: '#8b2942',
    description:
      'Per i prossimi 2 round tutti possono toccare e sollevare il bicchiere SOLO con la mano non dominante (sinistra per i destri, destra per i mancini). Chi viene beccato beve!',
    dosageNote: '½ shot / 1 sorso per ogni distrazione',
    effectType: 'social_rule',
    actionLabel: null,
  },
  {
    id: 'shot_rimonta',
    title: 'Shot di Rimonta',
    badge: 'AIUTO DALLA CASA',
    icon: 'Sparkles',
    accent: '#2f6f46',
    description:
      'Nessuno resta a secco a Capodanno! La squadra attualmente ultima può fare un brindisi di coraggio (½ shot / 1 sorso a testa) per ricevere subito un boost di +15 cl!',
    dosageNote: '½ shot / 1 sorso → +15 cl alla squadra ultima',
    effectType: 'boost_last_cl',
    effectValue: 15,
    actionLabel: "Assegna +15 cl all'ultima squadra",
  },
  {
    id: 'sguardo_ghiaccio',
    title: 'Brindisi Sguardo di Ghiaccio',
    badge: 'DUELLO DI COPPIA',
    icon: 'Eye',
    accent: '#2b4c7e',
    description:
      'Prima del prossimo round fate un brindisi fissando negli occhi il giocatore alla vostra destra senza ridere né distogliere lo sguardo per 10 secondi. Chi cede per primo paga!',
    dosageNote: '½ shot / 1 sorso a chi ride o abbassa lo sguardo',
    effectType: 'social_rule',
    actionLabel: null,
  },
];

export function drawRandomBaristaEvent(lastEventId = null) {
  const pool = BARISTA_EVENTS.filter((e) => e.id !== lastEventId);
  const picked = pool[Math.floor(Math.random() * pool.length)] || BARISTA_EVENTS[0];

  const eventPayload = {
    ...picked,
    drawnAt: Date.now(),
    applied: false,
    extraDetail: null,
  };

  if (picked.effectType === 'forbidden_word') {
    const word = FORBIDDEN_WORDS[Math.floor(Math.random() * FORBIDDEN_WORDS.length)];
    eventPayload.extraDetail = `Parola vietata: "${word}"`;
  }

  return eventPayload;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
