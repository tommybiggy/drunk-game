import CronometroCieco from '../games/live/CronometroCieco';
import MimoRetrobottega from '../games/live/MimoRetrobottega';
import TelepatiaHolySheep from '../games/live/TelepatiaHolySheep';
import CampoMinato from '../games/live/CampoMinato';
import StimaAssurda from '../games/live/StimaAssurda';
import ChiOffreDiPiu from '../games/intermezzi/ChiOffreDiPiu';
import FreccetteHost from '../games/phone/FreccetteHost';
import FreccettePlayer from '../games/phone/FreccettePlayer';
import KahootHost from '../games/phone/KahootHost';
import KahootPlayer from '../games/phone/KahootPlayer';
import ScarabocchioHost from '../games/phone/ScarabocchioHost';
import ScarabocchioPlayer from '../games/phone/ScarabocchioPlayer';
import BluffHost from '../games/phone/BluffHost';
import BluffPlayer from '../games/phone/BluffPlayer';
import LunghezzaOndaHost from '../games/phone/LunghezzaOndaHost';
import LunghezzaOndaPlayer from '../games/phone/LunghezzaOndaPlayer';

/**
 * Registro Centrale di tutte le 11 sfide di "Al Bancone" (5 Con Telefono, 5 Dal Vivo, 1 Intermezzo).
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
    title: 'Intermezzo Speciale',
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
  // INTERMEZZO SPECIALE (1) — PRONTO!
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

  // =========================================================================
  // CON TELEFONO (5) — TUTTE PRONTE!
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
    format: '1 disegnatore + sabotaggi',
    shortRule: 'Disegna in 60s col dito sul tovagliolo mentre gli avversari lanciano sabotaggi live dai loro telefoni!',
    description:
      'Tela tovagliolo da bar sincronizzata in tempo reale con Vista Sbronza, Inchiostro Invisibile e Tavolo Capovolto.',
    isLongGame: false,
    status: 'ready',
    component: ScarabocchioHost,
    playerComponent: ScarabocchioPlayer,
  },
  {
    id: 'bluff-bancone',
    name: 'Bluff da Bancone (Meme 18+)',
    category: 'phone',
    badge: 'CON TELEFONO',
    format: 'Narratore + voto squadre',
    shortRule: 'Ricevi un meme assurdo sul telefono: decidi in segreto se descriverlo davvero o scartarlo e bluffare!',
    description:
      'Archivio automatico meme 18+, scelta segreta Vero o Bluff, 30s di racconto dal vivo, voto squadre e gran reveal.',
    isLongGame: false,
    status: 'ready',
    component: BluffHost,
    playerComponent: BluffPlayer,
  },
  {
    id: 'lunghezza-onda',
    name: "Lunghezza d'Onda",
    category: 'phone',
    badge: 'CON TELEFONO',
    format: 'Medium + squadra',
    shortRule: 'Il Medium vede il bersaglio segreto tra due estremi e dà 1 indizio: regolate la lancetta sul quadrante radio!',
    description:
      'Barometro vintage stile Wavelength: indovina dove si trova il bersaglio nascosto tra due estremi opposti (+4/+3/+2 pt).',
    isLongGame: false,
    status: 'ready',
    component: LunghezzaOndaHost,
    playerComponent: LunghezzaOndaPlayer,
  },
];

export function getGameById(gameId) {
  if (!gameId) return null;
  return GAMES_REGISTRY.find((g) => g.id === gameId) || null;
}

export function getGamesByCategory(categoryId) {
  return GAMES_REGISTRY.filter((g) => g.category === categoryId);
}
