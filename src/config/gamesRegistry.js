import CronometroCieco from '../games/live/CronometroCieco';
import MimoRetrobottega from '../games/live/MimoRetrobottega';
import TelepatiaHolySheep from '../games/live/TelepatiaHolySheep';
import CampoMinato from '../games/live/CampoMinato';
import StimaAssurda from '../games/live/StimaAssurda';
import ChiOffreDiPiu from '../games/intermezzi/ChiOffreDiPiu';
import RouletteBarista from '../games/intermezzi/RouletteBarista';
import FreccetteHost from '../games/phone/FreccetteHost';
import FreccettePlayer from '../games/phone/FreccettePlayer';
import KahootHost from '../games/phone/KahootHost';
import KahootPlayer from '../games/phone/KahootPlayer';

/**
 * Registro Centrale di tutte le 11 sfide di "Al Bancone".
 * Usato sia nel menu "Scegli Sfida" dell'Hub partita normale sia nella Modalità Prova (Sandbox).
 */

export const GAME_CATEGORIES = [
  {
    id: 'phone',
    title: 'Sfide Con Telefono',
    subtitle: 'Ogni smartphone diventa controller, lavagna o pulsante di voto',
    badge: 'CON TELEFONO',
  },
  {
    id: 'live',
    title: 'Sfide Dal Vivo',
    subtitle: 'Si gioca faccia a faccia attorno al tavolo e davanti al proiettore',
    badge: 'DAL VIVO',
  },
  {
    id: 'intermezzo',
    title: 'Intermezzi Speciali',
    subtitle: 'Round lampo ad alta tensione con cl diretti sulle pinte',
    badge: 'INTERMEZZO',
  },
];

export const GAMES_REGISTRY = [
  // =========================================================================
  // DAL VIVO (5) — PRONTE!
  // =========================================================================
  {
    id: 'cronometro-cieco',
    name: 'Il Cronometro Cieco',
    category: 'live',
    badge: 'DAL VIVO',
    format: 'Uno alla volta',
    shortRule: 'Il timer sparisce a 3 secondi: conta a mente mentre gli altri ti disturbano e urla STOP!',
    description:
      'Ferma il cronometro invisibile il più vicino possibile al bersaglio segreto mentre gli altri ti distraggono.',
    isLongGame: false,
    status: 'ready',
    component: CronometroCieco,
  },
  {
    id: 'mimo-retrobottega',
    name: 'Scena da Retrobottega (Mimo 18+)',
    category: 'live',
    badge: 'DAL VIVO',
    format: 'Tutta la squadra',
    shortRule: '60 secondi a squadra: solo il mimo guarda il proiettore, i compagni indovinano più scene possibili.',
    description:
      'Mimo scorretto e situazioni da bar a mezzanotte: la squadra indovina prima che scada il tempo.',
    isLongGame: false,
    status: 'ready',
    component: MimoRetrobottega,
  },
  {
    id: 'telepatia-holy-sheep',
    name: 'Telepatia da Sbronzi (Holy Sheep)',
    category: 'live',
    badge: 'DAL VIVO',
    format: 'Coppia della squadra',
    shortRule: 'Guardatevi negli occhi, contate 3-2-1 e urlate la stessa parola allo spunto del proiettore.',
    description:
      'Una coppia per squadra prova a dire la stessa parola all’unisono in massimo 3 tentativi.',
    isLongGame: false,
    status: 'ready',
    component: TelepatiaHolySheep,
  },
  {
    id: 'campo-minato',
    name: 'Campo Minato al Bancone',
    category: 'live',
    badge: 'DAL VIVO',
    format: 'Tutta la squadra',
    shortRule: 'Scrivete 1 parola trappola segreta sul foglio, poi nominate voci della categoria senza farla esplodere!',
    description:
      'Scegli risposte sicure nella categoria evitando le parole trappola nascoste dalle altre squadre.',
    isLongGame: false,
    status: 'ready',
    component: CampoMinato,
  },
  {
    id: 'stima-assurda',
    name: 'Stima Assurda',
    category: 'live',
    badge: 'DAL VIVO',
    format: 'Tutta la squadra',
    shortRule: '5 domande numeriche folli: dite la vostra stima al tavolo, chi si avvicina di più incassa punti.',
    description:
      'Numeri folli, statistiche improbabili e curiosità da bar: vince chi si avvicina di più al numero esatto.',
    isLongGame: false,
    status: 'ready',
    component: StimaAssurda,
  },

  // =========================================================================
  // INTERMEZZI SPECIALI (2) — PRONTI!
  // =========================================================================
  {
    id: 'chi-offre-di-piu',
    name: 'Chi Offre di Più',
    category: 'intermezzo',
    badge: 'INTERMEZZO',
    format: 'Asta dal vivo',
    shortRule: 'Conta boccali (+1) e teschi (-1) in 18 secondi caotici, poi offrite shot/sorsi all’asta per il pacco!',
    description:
      'Animazione caotica di 18 secondi e asta al rialzo per un pacco misterioso che può essere positivo… o negativo!',
    isLongGame: false,
    status: 'ready',
    component: ChiOffreDiPiu,
  },
  {
    id: 'roulette-barista',
    name: 'La Roulette del Barista',
    category: 'intermezzo',
    badge: 'INTERMEZZO',
    format: 'Scommessa al buio',
    shortRule: 'Scommettete al buio 10 o 15 cl prima che giri la roulette, poi superate la micro-sfida in 15 secondi!',
    description:
      'Scommessa al buio prima di girare la ruota delle micro-sfide lampo da 15 secondi: vinta o persa subito sulle pinte.',
    isLongGame: false,
    status: 'ready',
    component: RouletteBarista,
  },

  // =========================================================================
  // CON TELEFONO (4) — 2 PRONTE, 2 PROSSIMO STEP
  // =========================================================================
  {
    id: 'freccette-palloncini',
    name: 'Freccette con Palloncini',
    category: 'phone',
    badge: 'CON TELEFONO',
    format: '1 telefono/squadra',
    shortRule: 'Ferma linea X e linea Y dal telefono sul bersaglio: i palloncini rossi sono bonus, i neri malus!',
    description:
      'Mira e lancia freccette dal telefono verso la lavagna dei palloncini sul proiettore tra bonus e trappole.',
    isLongGame: false,
    status: 'ready',
    component: FreccetteHost,
    playerComponent: FreccettePlayer,
  },
  {
    id: 'kahoot-infame',
    name: 'Kahoot Infame',
    category: 'phone',
    badge: 'CON TELEFONO',
    format: '1 telefono/squadra',
    shortRule: '10 domande di cultura generale: il primo tocco blocca la squadra. Cerca le Anomalie Infami per rubare Superpoteri!',
    description:
      'Quiz cattivissimo di cultura generale con Anomalie Infami, Superpoteri, Domande al Contrario e punti da Sfida Lunga!',
    isLongGame: true,
    status: 'ready',
    component: KahootHost,
    playerComponent: KahootPlayer,
  },
  {
    id: 'scarabocchio-tovagliolo',
    name: 'Scarabocchio sul Tovagliolo',
    category: 'phone',
    badge: 'CON TELEFONO',
    format: '1 telefono/squadra',
    shortRule: 'Disegna col dito sul telefono mentre gli altri indovinano sul proiettore.',
    description:
      'Disegna col dito sul tovagliolo del pub in pochi secondi: il disegno appare live sul proiettore.',
    isLongGame: false,
    status: 'placeholder',
    component: null,
  },
  {
    id: 'bluff-bancone',
    name: 'Bluff da Bancone (Meme 18+)',
    category: 'phone',
    badge: 'CON TELEFONO',
    format: 'Tutti i telefoni',
    shortRule: 'Scrivi la didascalia più scorretta dal telefono e vota la migliore.',
    description:
      'Inventa la didascalia più scorretta dal telefono e vota la più geniale sul grande schermo.',
    isLongGame: false,
    status: 'placeholder',
    component: null,
  },
];

export function getGameById(gameId) {
  if (!gameId) return null;
  return GAMES_REGISTRY.find((g) => g.id === gameId) || null;
}

export function getGamesByCategory(categoryId) {
  return GAMES_REGISTRY.filter((g) => g.category === categoryId);
}
