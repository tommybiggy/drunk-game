/**
 * Archivio Immagini Automatico + Mazzo Starter Trash/Vintage per "Bluff da Bancone: Meme 18+".
 *
 * Qualsiasi immagine (.png, .jpg, .jpeg, .webp, .gif) aggiunta in `src/assets/memes/`
 * viene caricata automaticamente tramite `import.meta.glob`.
 * Finché la cartella è vuota, vengono usate automaticamente le 16 card SVG illustrate qui sotto
 * (con opzione per mescolarle anche quando ci sono immagini caricate).
 */

const uploadedMemeModules = import.meta.glob(
  '/src/assets/memes/*.{png,jpg,jpeg,webp,gif}',
  { eager: true }
);

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function makeTrashPosterSvg({
  bg = '#f3e9d2',
  sky = '#d97706',
  bannerBg = '#c83e2b',
  badge = 'ARCHIVIO PROIBITO',
  topLine = '',
  bottomLine = '',
  sceneSvg = '',
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs>
      <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.4" fill="#1a1714" opacity="0.12"/>
      </pattern>
    </defs>
    <rect width="800" height="600" fill="${bg}"/>
    <rect x="20" y="20" width="760" height="560" rx="18" fill="${sky}" stroke="#1a1714" stroke-width="8"/>
    <rect x="20" y="20" width="760" height="560" rx="18" fill="url(#dots)"/>

    <!-- Raggi vintage dal centro -->
    <g opacity="0.16" fill="#f3e9d2">
      <polygon points="400,295 20,20 170,20"/>
      <polygon points="400,295 330,20 470,20"/>
      <polygon points="400,295 630,20 780,20"/>
      <polygon points="400,295 780,170 780,310"/>
      <polygon points="400,295 780,450 670,580"/>
      <polygon points="400,295 130,580 20,450"/>
      <polygon points="400,295 20,310 20,170"/>
    </g>

    <!-- Scena illustrata centrale -->
    <g>${sceneSvg}</g>

    <!-- Fascia superiore -->
    <rect x="44" y="38" width="712" height="56" rx="10" fill="#1a1714"/>
    <text x="400" y="75" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="30" fill="#f3e9d2" letter-spacing="2">${escapeXml(topLine)}</text>

    <!-- Timbro trash ruotato -->
    <g transform="translate(650 132) rotate(9)">
      <rect x="-112" y="-22" width="224" height="40" rx="6" fill="#f3e9d2" stroke="${bannerBg}" stroke-width="4"/>
      <text x="0" y="6" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="16" fill="${bannerBg}">${escapeXml(badge)}</text>
    </g>

    <!-- Fascia inferiore meme -->
    <rect x="44" y="486" width="712" height="74" rx="12" fill="${bannerBg}" stroke="#1a1714" stroke-width="5"/>
    <text x="400" y="534" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="27" fill="#f3e9d2" letter-spacing="1">${escapeXml(bottomLine)}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const BLUFF_STARTER_CARDS = [
  {
    id: 'starter_01_trex_balcone',
    title: 'T-Rex sul Balcone con Mussolini',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#c99a2e',
      bannerBg: '#9e231b',
      badge: 'REPERTO 1938',
      topLine: 'CRONACHE GIURASSICHE A PIAZZA VENEZIA',
      bottomLine: 'T-REX + IL DUCE SUL BALCONE A FARE UN SELFIE',
      sceneSvg: `
        <!-- Balcone di marmo -->
        <rect x="110" y="340" width="580" height="145" fill="#e5d5b5" stroke="#1a1714" stroke-width="6"/>
        <rect x="130" y="365" width="540" height="18" fill="#1a1714"/>
        <g fill="#f3e9d2" stroke="#1a1714" stroke-width="4">
          <rect x="155" y="383" width="28" height="82"/><rect x="235" y="383" width="28" height="82"/>
          <rect x="315" y="383" width="28" height="82"/><rect x="395" y="383" width="28" height="82"/>
          <rect x="475" y="383" width="28" height="82"/><rect x="555" y="383" width="28" height="82"/>
          <rect x="615" y="383" width="28" height="82"/>
        </g>
        <!-- T-Rex verde gigante -->
        <path d="M180 340 L215 180 L330 140 L375 185 L350 225 L295 225 L295 340 Z" fill="#2f6f46" stroke="#1a1714" stroke-width="6"/>
        <circle cx="322" cy="172" r="9" fill="#fbbf24" stroke="#1a1714" stroke-width="3"/>
        <circle cx="324" cy="172" r="4" fill="#1a1714"/>
        <polygon points="340,210 350,224 360,210" fill="#fff"/>
        <polygon points="318,212 328,224 338,212" fill="#fff"/>
        <!-- Braccine corte con selfie stick -->
        <line x1="295" y1="265" x2="365" y2="255" stroke="#2f6f46" stroke-width="14" stroke-linecap="round"/>
        <line x1="365" y1="255" x2="430" y2="175" stroke="#1a1714" stroke-width="5"/>
        <rect x="418" y="152" width="28" height="40" rx="4" fill="#1a1714" stroke="#f3e9d2" stroke-width="3"/>
        <!-- Figura caricaturale con fez sul balcone -->
        <ellipse cx="520" cy="245" rx="42" ry="48" fill="#f1c7a5" stroke="#1a1714" stroke-width="6"/>
        <path d="M478 212 L562 212 L550 168 L490 168 Z" fill="#1a1714" stroke="#1a1714" stroke-width="4"/>
        <line x1="552" y1="175" x2="574" y2="210" stroke="#c83e2b" stroke-width="6"/>
        <rect x="470" y="290" width="100" height="50" fill="#3a332a" stroke="#1a1714" stroke-width="5"/>
        <path d="M498 258 Q520 272 542 258" fill="none" stroke="#1a1714" stroke-width="5"/>
        <rect x="498" y="228" width="18" height="8" fill="#1a1714"/><rect x="526" y="228" width="18" height="8" fill="#1a1714"/>
        <rect x="575" y="218" width="145" height="46" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <text x="647" y="247" text-anchor="middle" font-family="Impact, sans-serif" font-size="22" fill="#1a1714">RAWWR! 🦖</text>
      `,
    }),
  },
  {
    id: 'starter_02_panda_fiat_minions',
    title: 'Panda su Fiat Panda con Ciambelle e Minions',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#2b6cb0',
      bannerBg: '#d97706',
      badge: 'INSEGUIMENTO',
      topLine: 'FAST & FURIOUS: TANGENZIALE DI MILANO',
      bottomLine: 'PANDA SU FIAT PANDA PIENA DI CIAMBELLE INSEGUITA DAI MINIONS',
      sceneSvg: `
        <!-- Strada -->
        <rect x="20" y="385" width="760" height="105" fill="#2d2a27"/>
        <line x1="40" y1="438" x2="760" y2="438" stroke="#fbbf24" stroke-width="8" stroke-dasharray="36 28"/>
        <!-- Fiat Panda squadrata rossa -->
        <rect x="330" y="280" width="320" height="115" rx="10" fill="#c83e2b" stroke="#1a1714" stroke-width="6"/>
        <polygon points="365,280 390,210 585,210 620,280" fill="#c83e2b" stroke="#1a1714" stroke-width="6"/>
        <rect x="400" y="224" width="85" height="52" fill="#cfe8f7" stroke="#1a1714" stroke-width="4"/>
        <rect x="498" y="224" width="85" height="52" fill="#cfe8f7" stroke="#1a1714" stroke-width="4"/>
        <circle cx="405" cy="398" r="36" fill="#1a1714" stroke="#f3e9d2" stroke-width="6"/>
        <circle cx="585" cy="398" r="36" fill="#1a1714" stroke="#f3e9d2" stroke-width="6"/>
        <text x="490" y="352" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="24" fill="#f3e9d2">FIAT PANDA 4x4</text>
        <!-- Panda al volante -->
        <circle cx="538" cy="248" r="24" fill="#fff" stroke="#1a1714" stroke-width="4"/>
        <circle cx="520" cy="228" r="8" fill="#1a1714"/><circle cx="556" cy="228" r="8" fill="#1a1714"/>
        <ellipse cx="529" cy="246" rx="6" ry="8" fill="#1a1714"/><ellipse cx="547" cy="246" rx="6" ry="8" fill="#1a1714"/>
        <!-- Montagna di ciambelle rosa sul tetto -->
        <g stroke="#1a1714" stroke-width="4">
          <circle cx="420" cy="195" r="22" fill="#f472b6"/><circle cx="420" cy="195" r="7" fill="#2b6cb0"/>
          <circle cx="465" cy="188" r="24" fill="#fbbf24"/><circle cx="465" cy="188" r="8" fill="#2b6cb0"/>
          <circle cx="510" cy="194" r="22" fill="#f472b6"/><circle cx="510" cy="194" r="7" fill="#2b6cb0"/>
          <circle cx="450" cy="158" r="20" fill="#fb7185"/><circle cx="450" cy="158" r="6" fill="#2b6cb0"/>
        </g>
        <!-- 3 Minions gialli furiosi che inseguono -->
        <g transform="translate(80,275)">
          <rect x="0" y="0" width="54" height="108" rx="27" fill="#facc15" stroke="#1a1714" stroke-width="5"/>
          <rect x="0" y="68" width="54" height="40" rx="8" fill="#1d4ed8" stroke="#1a1714" stroke-width="4"/>
          <circle cx="27" cy="36" r="14" fill="#fff" stroke="#71717a" stroke-width="6"/><circle cx="29" cy="36" r="5" fill="#1a1714"/>
        </g>
        <g transform="translate(155,295)">
          <rect x="0" y="0" width="50" height="96" rx="25" fill="#facc15" stroke="#1a1714" stroke-width="5"/>
          <rect x="0" y="60" width="50" height="36" rx="8" fill="#1d4ed8" stroke="#1a1714" stroke-width="4"/>
          <circle cx="17" cy="32" r="10" fill="#fff" stroke="#71717a" stroke-width="4"/><circle cx="35" cy="32" r="10" fill="#fff" stroke="#71717a" stroke-width="4"/>
          <circle cx="18" cy="32" r="4" fill="#1a1714"/><circle cx="36" cy="32" r="4" fill="#1a1714"/>
        </g>
        <g transform="translate(222,285)">
          <rect x="0" y="0" width="52" height="102" rx="26" fill="#facc15" stroke="#1a1714" stroke-width="5"/>
          <rect x="0" y="64" width="52" height="38" rx="8" fill="#1d4ed8" stroke="#1a1714" stroke-width="4"/>
          <circle cx="26" cy="34" r="13" fill="#fff" stroke="#71717a" stroke-width="5"/><circle cx="28" cy="34" r="5" fill="#1a1714"/>
        </g>
      `,
    }),
  },
  {
    id: 'starter_03_bossetti_deltaplano',
    title: 'Bossetti che Consegna Pizze in Deltaplano',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#38bdf8',
      bannerBg: '#1a1714',
      badge: 'FREE DELIVERY',
      topLine: 'JUST EAT EDIZIONE SPECIALE BERGAMO',
      bottomLine: 'BOSSETTI CONSEGNA PIZZE IN DELTAPLANO SOPRA IL DUOMO',
      sceneSvg: `
        <!-- Nuvole -->
        <ellipse cx="140" cy="180" rx="68" ry="28" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <ellipse cx="640" cy="210" rx="74" ry="30" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <!-- Silhouette Duomo in basso -->
        <path d="M120 485 L120 390 L165 340 L210 390 L260 325 L310 390 L400 295 L490 390 L540 325 L590 390 L635 340 L680 390 L680 485 Z" fill="#ebe0c5" stroke="#1a1714" stroke-width="5"/>
        <!-- Deltaplano gigantesco -->
        <polygon points="180,210 410,120 630,210 410,188" fill="#d97706" stroke="#1a1714" stroke-width="6"/>
        <line x1="330" y1="190" x2="395" y2="275" stroke="#1a1714" stroke-width="5"/>
        <line x1="490" y1="190" x2="425" y2="275" stroke="#1a1714" stroke-width="5"/>
        <!-- Pilota muratore con cazzuola e zaino pizza -->
        <circle cx="410" cy="265" r="26" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
        <path d="M384 252 Q410 226 436 252 Z" fill="#facc15" stroke="#1a1714" stroke-width="4"/>
        <rect x="372" y="290" width="76" height="58" rx="10" fill="#1e6f68" stroke="#1a1714" stroke-width="5"/>
        <!-- Cartoni pizza caldi -->
        <rect x="448" y="282" width="84" height="22" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <rect x="452" y="304" width="84" height="22" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <text x="492" y="320" text-anchor="middle" font-family="Impact, sans-serif" font-size="14" fill="#c83e2b">DIAVOLA HOT</text>
        <rect x="175" y="255" width="165" height="44" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <text x="257" y="283" text-anchor="middle" font-family="Impact, sans-serif" font-size="18" fill="#1a1714">SONO INNOCENTE!</text>
      `,
    }),
  },
  {
    id: 'starter_04_berlusconi_dj_rave',
    title: 'Berlusconi DJ al Rave con gli Alieni',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#4c1d95',
      bannerBg: '#c83e2b',
      badge: 'ARCORE RAVE',
      topLine: 'MI CONSENTA QUESTO DROP TECHNO!',
      bottomLine: 'SILVIO DJ AD AREA 51 CON ALIENI CHE BALLANO LA TECKTONIK',
      sceneSvg: `
        <!-- Console DJ -->
        <rect x="180" y="330" width="440" height="145" rx="12" fill="#1a1714" stroke="#d97706" stroke-width="6"/>
        <circle cx="290" cy="400" r="46" fill="#374151" stroke="#f3e9d2" stroke-width="4"/>
        <circle cx="290" cy="400" r="14" fill="#c83e2b"/>
        <circle cx="510" cy="400" r="46" fill="#374151" stroke="#f3e9d2" stroke-width="4"/>
        <circle cx="510" cy="400" r="14" fill="#d97706"/>
        <rect x="366" y="365" width="68" height="75" fill="#26382f" stroke="#d4c5a3" stroke-width="3"/>
        <!-- DJ Silvio con cuffie + sorriso smagliante -->
        <rect x="330" y="245" width="140" height="90" rx="12" fill="#1e3a8a" stroke="#1a1714" stroke-width="5"/>
        <polygon points="400,248 386,315 414,315" fill="#c83e2b"/>
        <circle cx="400" cy="196" r="46" fill="#f1b48c" stroke="#1a1714" stroke-width="5"/>
        <path d="M358 182 Q400 144 442 182" fill="none" stroke="#1a1714" stroke-width="14"/>
        <rect x="344" y="176" width="18" height="38" rx="6" fill="#d97706" stroke="#1a1714" stroke-width="4"/>
        <rect x="438" y="176" width="18" height="38" rx="6" fill="#d97706" stroke="#1a1714" stroke-width="4"/>
        <path d="M376 212 Q400 232 424 212 Z" fill="#ffffff" stroke="#1a1714" stroke-width="3"/>
        <circle cx="384" cy="192" r="5" fill="#1a1714"/><circle cx="416" cy="192" r="5" fill="#1a1714"/>
        <!-- 2 Alieni verdi che ballano ai lati -->
        <g transform="translate(105,235)">
          <ellipse cx="0" cy="0" rx="34" ry="44" fill="#4ade80" stroke="#1a1714" stroke-width="5"/>
          <ellipse cx="-12" cy="-4" rx="10" ry="16" transform="rotate(-18 -12 -4)" fill="#1a1714"/>
          <ellipse cx="12" cy="-4" rx="10" ry="16" transform="rotate(18 12 -4)" fill="#1a1714"/>
          <line x1="0" y1="44" x2="0" y2="115" stroke="#4ade80" stroke-width="16"/>
          <line x1="0" y1="70" x2="-45" y2="30" stroke="#4ade80" stroke-width="12" stroke-linecap="round"/>
          <line x1="0" y1="70" x2="45" y2="30" stroke="#4ade80" stroke-width="12" stroke-linecap="round"/>
        </g>
        <g transform="translate(695,235)">
          <ellipse cx="0" cy="0" rx="34" ry="44" fill="#4ade80" stroke="#1a1714" stroke-width="5"/>
          <ellipse cx="-12" cy="-4" rx="10" ry="16" transform="rotate(-18 -12 -4)" fill="#1a1714"/>
          <ellipse cx="12" cy="-4" rx="10" ry="16" transform="rotate(18 12 -4)" fill="#1a1714"/>
          <line x1="0" y1="44" x2="0" y2="115" stroke="#4ade80" stroke-width="16"/>
          <line x1="0" y1="70" x2="-45" y2="25" stroke="#4ade80" stroke-width="12" stroke-linecap="round"/>
          <line x1="0" y1="70" x2="45" y2="25" stroke="#4ade80" stroke-width="12" stroke-linecap="round"/>
        </g>
      `,
    }),
  },
  {
    id: 'starter_05_johnny_sins_cv',
    title: 'Johnny Sins con 14 Lauree Contemporaneamente',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#1e6f68',
      bannerBg: '#d97706',
      badge: 'CURRICULUM TOP',
      topLine: 'IL LAVORATORE DELL’ANNO — 14 MESTIERI IN UNO',
      bottomLine: 'MEDICO + IDRAULICO + ASTRONAUTA + POMPIERE + PROFESSORE',
      sceneSvg: `
        <!-- Figura pelata lucida al centro -->
        <rect x="295" y="275" width="210" height="205" rx="18" fill="#ffffff" stroke="#1a1714" stroke-width="6"/>
        <!-- Stetoscopio -->
        <path d="M350 280 Q350 365 400 365 Q450 365 450 280" fill="none" stroke="#1a1714" stroke-width="8"/>
        <circle cx="400" cy="378" r="14" fill="#9ca3af" stroke="#1a1714" stroke-width="4"/>
        <!-- Testa pelata con luccichio -->
        <ellipse cx="400" cy="202" rx="58" ry="68" fill="#f1c7a5" stroke="#1a1714" stroke-width="6"/>
        <ellipse cx="378" cy="158" rx="18" ry="8" transform="rotate(-22 378 158)" fill="#ffffff" opacity="0.85"/>
        <!-- Occhiali da sole fieri -->
        <rect x="355" y="188" width="38" height="20" rx="4" fill="#1a1714"/>
        <rect x="407" y="188" width="38" height="20" rx="4" fill="#1a1714"/>
        <line x1="393" y1="196" x2="407" y2="196" stroke="#1a1714" stroke-width="4"/>
        <path d="M376 232 Q400 248 424 232" fill="none" stroke="#1a1714" stroke-width="5"/>
        <!-- 4 Badge mestieri intorno -->
        <g font-family="Impact, sans-serif" font-size="22" text-anchor="middle">
          <rect x="65" y="145" width="190" height="58" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
          <text x="160" y="182" fill="#c83e2b">🔧 IDRAULICO</text>
          <rect x="65" y="240" width="190" height="58" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
          <text x="160" y="277" fill="#1e3a8a">🚀 ASTRONAUTA</text>
          <rect x="545" y="240" width="190" height="58" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
          <text x="640" y="277" fill="#2f6f46">🩺 PRIMARIO</text>
          <rect x="545" y="335" width="190" height="58" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
          <text x="640" y="372" fill="#b45309">🍕 FATTORINO</text>
        </g>
        <!-- Chiave inglese in mano -->
        <rect x="115" y="355" width="145" height="24" rx="8" fill="#9ca3af" stroke="#1a1714" stroke-width="5"/>
        <circle cx="115" cy="367" r="24" fill="#9ca3af" stroke="#1a1714" stroke-width="5"/>
        <rect x="92" y="357" width="22" height="20" fill="#1e6f68"/>
      `,
    }),
  },
  {
    id: 'starter_06_meme_67_rushmore',
    title: 'Il Meme del 67 Scolpito sul Monte Rushmore',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#b45309',
      bannerBg: '#1a1714',
      badge: 'SIXXX SEVENNN',
      topLine: 'PATRIMONIO UNESCO DEL BRAINROT 2026',
      bottomLine: 'IL NUMERO "6-7" SCOLPITO GIGANTE SUL MONTE RUSHMORE',
      sceneSvg: `
        <!-- Montagna rocciosa -->
        <polygon points="40,485 160,165 340,120 550,140 740,260 760,485" fill="#9a8c7a" stroke="#1a1714" stroke-width="6"/>
        <polygon points="160,165 340,120 420,250 230,290" fill="#b8aa96" stroke="#1a1714" stroke-width="4"/>
        <!-- Enorme 6 7 scolpito nella roccia -->
        <text x="395" y="365" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="220" fill="#f3e9d2" stroke="#1a1714" stroke-width="12">6 7</text>
        <!-- Mani che fanno il gesto su e giù -->
        <g transform="translate(135,345) rotate(-12)">
          <rect x="0" y="0" width="90" height="44" rx="18" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
          <text x="45" y="30" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#1a1714">SU ↕ GIÙ</text>
        </g>
        <g transform="translate(575,335) rotate(12)">
          <rect x="0" y="0" width="90" height="44" rx="18" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
          <text x="45" y="30" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#1a1714">6 - 7 !!</text>
        </g>
      `,
    }),
  },
  {
    id: 'starter_07_papa_skateboard_coccodrillo',
    title: 'Papa sullo Skateboard Sopra un Coccodrillo',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#0284c7',
      bannerBg: '#c83e2b',
      badge: 'TONY HAWK VATICANO',
      topLine: 'X-GAMES PIAZZA SAN PIETRO',
      bottomLine: 'KICKFLIP CON LA TUNICA SOPRA UN COCCODRILLO IN PISCINA',
      sceneSvg: `
        <!-- Piscina blu -->
        <ellipse cx="400" cy="420" rx="310" ry="62" fill="#38bdf8" stroke="#1a1714" stroke-width="6"/>
        <!-- Coccodrillo verde con denti -->
        <rect x="200" y="382" width="380" height="58" rx="28" fill="#2f6f46" stroke="#1a1714" stroke-width="6"/>
        <polygon points="550,388 640,362 630,418 550,418" fill="#2f6f46" stroke="#1a1714" stroke-width="5"/>
        <polygon points="575,402 586,386 598,402 610,386 622,402" fill="#fff"/>
        <circle cx="535" cy="384" r="10" fill="#fbbf24" stroke="#1a1714" stroke-width="3"/>
        <!-- Skateboard inclinato in aria -->
        <g transform="translate(400,275) rotate(-18)">
          <rect x="-110" y="20" width="220" height="22" rx="11" fill="#d97706" stroke="#1a1714" stroke-width="5"/>
          <circle cx="-68" cy="48" r="14" fill="#c83e2b" stroke="#1a1714" stroke-width="4"/>
          <circle cx="68" cy="48" r="14" fill="#c83e2b" stroke="#1a1714" stroke-width="4"/>
          <!-- Figura in tunica bianca + mitra -->
          <polygon points="0,-95 -52,20 52,20" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
          <circle cx="0" cy="-115" r="26" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
          <polygon points="-24,-132 0,-182 24,-132" fill="#fbbf24" stroke="#1a1714" stroke-width="5"/>
          <line x1="-28" y1="-55" x2="-92" y2="-88" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
          <line x1="28" y1="-55" x2="92" y2="-88" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
        </g>
      `,
    }),
  },
  {
    id: 'starter_08_shrek_cameriere_ramsay',
    title: 'Shrek Cameriere Serve uno Spritz a Gordon Ramsay',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#26382f',
      bannerBg: '#d97706',
      badge: 'CUCINE DA INCUBO',
      topLine: 'STELLA MICHELIN NELLA PALUDE',
      bottomLine: 'SHREK IN SMOKING SERVE UNO SPRITZ ANNACQUATO A GORDON RAMSAY',
      sceneSvg: `
        <!-- Tavolino con tovaglia -->
        <rect x="260" y="340" width="280" height="145" fill="#f3e9d2" stroke="#1a1714" stroke-width="6"/>
        <!-- Bicchiere Spritz arancione sul vassoio -->
        <ellipse cx="400" cy="312" rx="70" ry="14" fill="#9ca3af" stroke="#1a1714" stroke-width="4"/>
        <polygon points="376,228 424,228 412,308 388,308" fill="#fb923c" stroke="#1a1714" stroke-width="4"/>
        <circle cx="418" cy="238" r="14" fill="#f97316" stroke="#1a1714" stroke-width="3"/>
        <!-- Shrek cameriere a sinistra -->
        <rect x="115" y="270" width="130" height="190" rx="16" fill="#1a1714" stroke="#f3e9d2" stroke-width="4"/>
        <polygon points="180,275 160,315 200,315" fill="#ffffff"/>
        <circle cx="180" cy="210" r="52" fill="#84cc16" stroke="#1a1714" stroke-width="6"/>
        <!-- Orecchie a trombetta -->
        <path d="M132 195 L100 165 L112 152 L144 182 Z" fill="#84cc16" stroke="#1a1714" stroke-width="4"/>
        <path d="M228 195 L260 165 L248 152 L216 182 Z" fill="#84cc16" stroke="#1a1714" stroke-width="4"/>
        <circle cx="164" cy="202" r="7" fill="#1a1714"/><circle cx="196" cy="202" r="7" fill="#1a1714"/>
        <path d="M160 232 Q180 245 200 232" fill="none" stroke="#1a1714" stroke-width="5"/>
        <!-- Gordon Ramsay furioso rosso in faccia a destra -->
        <rect x="560" y="280" width="130" height="180" rx="14" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
        <circle cx="625" cy="214" r="48" fill="#fca5a5" stroke="#1a1714" stroke-width="6"/>
        <polygon points="578,175 598,142 620,166 644,138 666,174" fill="#fde047" stroke="#1a1714" stroke-width="4"/>
        <line x1="598" y1="196" x2="620" y2="206" stroke="#1a1714" stroke-width="6"/>
        <line x1="652" y1="196" x2="630" y2="206" stroke="#1a1714" stroke-width="6"/>
        <ellipse cx="625" cy="236" rx="22" ry="14" fill="#1a1714"/>
        <rect x="495" y="114" width="235" height="44" rx="10" fill="#c83e2b" stroke="#1a1714" stroke-width="4"/>
        <text x="612" y="143" text-anchor="middle" font-family="Impact, sans-serif" font-size="22" fill="#f3e9d2">IT'S F***ING RAW!!</text>
      `,
    }),
  },
  {
    id: 'starter_09_piccione_palestrato',
    title: 'Piccione Palestrato con Catena d’Oro che Riscuote il Pizzo',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#7c2d12',
      bannerBg: '#1a1714',
      badge: 'BOSS DI PIAZZA',
      topLine: 'IL PADRINO DI PIAZZA SAN MARCO',
      bottomLine: 'PICCIONE PALESTRATO CON CATENA D’ORO TI CHIEDE LE BRICIOLE',
      sceneSvg: `
        <!-- Corpo muscolosissimo -->
        <ellipse cx="400" cy="330" rx="155" ry="125" fill="#94a3b8" stroke="#1a1714" stroke-width="7"/>
        <!-- Bicipiti giganti -->
        <circle cx="215" cy="295" r="64" fill="#94a3b8" stroke="#1a1714" stroke-width="6"/>
        <circle cx="585" cy="295" r="64" fill="#94a3b8" stroke="#1a1714" stroke-width="6"/>
        <!-- Testa da piccione minuscola ma cattivissima -->
        <circle cx="400" cy="182" r="46" fill="#64748b" stroke="#1a1714" stroke-width="6"/>
        <polygon points="440,180 488,192 438,204" fill="#f59e0b" stroke="#1a1714" stroke-width="4"/>
        <circle cx="414" cy="176" r="8" fill="#ef4444" stroke="#1a1714" stroke-width="3"/>
        <line x1="398" y1="162" x2="430" y2="172" stroke="#1a1714" stroke-width="6"/>
        <!-- Catena d'oro gigante con medaglione $ -->
        <path d="M325 232 Q400 320 475 232" fill="none" stroke="#facc15" stroke-width="14" stroke-dasharray="14 6"/>
        <circle cx="400" cy="316" r="34" fill="#facc15" stroke="#1a1714" stroke-width="5"/>
        <text x="400" y="330" text-anchor="middle" font-family="Impact, sans-serif" font-size="40" fill="#1a1714">$</text>
        <!-- Addominali scolpiti -->
        <rect x="355" y="366" width="40" height="32" rx="6" fill="#cbd5e1" stroke="#1a1714" stroke-width="4"/>
        <rect x="405" y="366" width="40" height="32" rx="6" fill="#cbd5e1" stroke="#1a1714" stroke-width="4"/>
        <rect x="355" y="406" width="40" height="32" rx="6" fill="#cbd5e1" stroke="#1a1714" stroke-width="4"/>
        <rect x="405" y="406" width="40" height="32" rx="6" fill="#cbd5e1" stroke="#1a1714" stroke-width="4"/>
      `,
    }),
  },
  {
    id: 'starter_10_gerry_scotti_muro',
    title: 'Gerry Scotti Sfonda il Muro Urlando BUONASERA',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#b91c1c',
      bannerBg: '#d97706',
      badge: 'CADUTA LIBERA',
      topLine: 'ORE 18:45 — IL MURO DEL SALOTTO NON REGGE',
      bottomLine: 'GERRY SCOTTI SFONDA I MATTONI URLANDO "BUONASERAAA!"',
      sceneSvg: `
        <!-- Muro di mattoni sfondato -->
        <g fill="#92400e" stroke="#1a1714" stroke-width="4">
          <rect x="40" y="130" width="120" height="55"/><rect x="40" y="195" width="95" height="55"/>
          <rect x="40" y="260" width="130" height="55"/><rect x="40" y="325" width="105" height="55"/>
          <rect x="640" y="130" width="120" height="55"/><rect x="665" y="195" width="95" height="55"/>
          <rect x="630" y="260" width="130" height="55"/><rect x="655" y="325" width="105" height="55"/>
        </g>
        <!-- Esplosione gialla al centro -->
        <polygon points="400,115 470,185 595,155 545,260 645,320 535,375 565,465 445,425 400,480 355,425 235,465 265,375 155,320 255,260 205,155 330,185" fill="#fbbf24" stroke="#1a1714" stroke-width="6"/>
        <!-- Zio Gerry sorridente che sbuca -->
        <rect x="295" y="320" width="210" height="150" rx="20" fill="#1e293b" stroke="#1a1714" stroke-width="6"/>
        <circle cx="400" cy="245" r="76" fill="#f1c7a5" stroke="#1a1714" stroke-width="6"/>
        <!-- Occhiali da vista -->
        <rect x="348" y="224" width="44" height="28" rx="8" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
        <rect x="408" y="224" width="44" height="28" rx="8" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
        <circle cx="370" cy="238" r="7" fill="#1a1714"/><circle cx="430" cy="238" r="7" fill="#1a1714"/>
        <path d="M358 272 Q400 310 442 272 Z" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
        <rect x="240" y="108" width="320" height="50" rx="12" fill="#f3e9d2" stroke="#1a1714" stroke-width="5"/>
        <text x="400" y="143" text-anchor="middle" font-family="Impact, sans-serif" font-size="32" fill="#c83e2b">BUONASERAAA!!</text>
      `,
    }),
  },
  {
    id: 'starter_11_alberto_angela_kebab',
    title: 'Alberto Angela Analizza un Kebab alle 4 di Notte',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#1e293b',
      bannerBg: '#b45309',
      badge: 'ULISSE 04:12',
      topLine: 'DOCUMENTARIO RAI 1 — SPECIE NOTTURNE',
      bottomLine: 'ALBERTO ANGELA STUDIA UN KEBAB CON CIPOLLE CON LA LENTE',
      sceneSvg: `
        <!-- Bancone luminoso kebab -->
        <rect x="90" y="340" width="620" height="145" fill="#d4c5a3" stroke="#1a1714" stroke-width="6"/>
        <!-- Kebab gigante avvolto in stagnola -->
        <g transform="translate(530,270) rotate(12)">
          <rect x="-48" y="-82" width="96" height="165" rx="34" fill="#d97706" stroke="#1a1714" stroke-width="6"/>
          <rect x="-52" y="12" width="104" height="78" rx="10" fill="#cbd5e1" stroke="#1a1714" stroke-width="5"/>
          <circle cx="-18" cy="-42" r="14" fill="#ef4444"/><circle cx="16" cy="-35" r="15" fill="#22c55e"/>
          <circle cx="0" cy="-58" r="12" fill="#f3e9d2"/>
        </g>
        <!-- Alberto Angela con giacca elegante e lente -->
        <rect x="175" y="285" width="145" height="185" rx="14" fill="#334155" stroke="#1a1714" stroke-width="6"/>
        <polygon points="248,290 226,365 270,365" fill="#f3e9d2"/>
        <circle cx="248" cy="222" r="50" fill="#f1c7a5" stroke="#1a1714" stroke-width="6"/>
        <path d="M202 204 Q248 162 296 204" fill="#78716c" stroke="#1a1714" stroke-width="4"/>
        <circle cx="234" cy="220" r="6" fill="#1a1714"/><circle cx="266" cy="220" r="6" fill="#1a1714"/>
        <!-- Lente di ingrandimento verso il kebab -->
        <line x1="315" y1="330" x2="395" y2="275" stroke="#7c2d12" stroke-width="14" stroke-linecap="round"/>
        <circle cx="430" cy="252" r="54" fill="#bae6fd" fill-opacity="0.45" stroke="#1a1714" stroke-width="8"/>
        <rect x="95" y="114" width="335" height="44" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <text x="262" y="143" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#1a1714">"STRAORDINARIA SALSA PICCANTE..."</text>
      `,
    }),
  },
  {
    id: 'starter_12_gatto_vespa_polizia',
    title: 'Gatto con Occhiali da Sole in Fuga su Vespa Truccata',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#0f766e',
      bannerBg: '#c83e2b',
      badge: 'GTA NAPOLI',
      topLine: '5 STELLE DI RICERCATO PER FURTO DI TONNO',
      bottomLine: 'GATTO CON OCCHIALI DA SOLE IMPENNA SU UNA VESPA 50 TRUCCATA',
      sceneSvg: `
        <!-- Asfalto -->
        <rect x="20" y="405" width="760" height="80" fill="#1f2937"/>
        <!-- Sirene polizia dietro -->
        <rect x="65" y="330" width="165" height="80" rx="12" fill="#2563eb" stroke="#1a1714" stroke-width="5"/>
        <rect x="118" y="310" width="54" height="20" rx="5" fill="#ef4444" stroke="#1a1714" stroke-width="4"/>
        <circle cx="105" cy="412" r="24" fill="#1a1714" stroke="#f3e9d2" stroke-width="4"/>
        <circle cx="195" cy="412" r="24" fill="#1a1714" stroke="#f3e9d2" stroke-width="4"/>
        <!-- Vespa gialla in impennata -->
        <g transform="translate(490,340) rotate(-24)">
          <rect x="-95" y="10" width="190" height="44" rx="22" fill="#facc15" stroke="#1a1714" stroke-width="6"/>
          <rect x="52" y="-65" width="28" height="90" rx="8" fill="#facc15" stroke="#1a1714" stroke-width="5"/>
          <circle cx="-68" cy="58" r="32" fill="#1a1714" stroke="#f3e9d2" stroke-width="6"/>
          <circle cx="72" cy="58" r="32" fill="#1a1714" stroke="#f3e9d2" stroke-width="6"/>
          <!-- Gatto arancione cool alla guida -->
          <circle cx="-5" cy="-58" r="42" fill="#fb923c" stroke="#1a1714" stroke-width="5"/>
          <polygon points="-38,-82 -44,-120 -12,-94" fill="#fb923c" stroke="#1a1714" stroke-width="5"/>
          <polygon points="28,-82 34,-120 2,-94" fill="#fb923c" stroke="#1a1714" stroke-width="5"/>
          <rect x="-34" y="-70" width="28" height="16" fill="#1a1714"/>
          <rect x="4" y="-70" width="28" height="16" fill="#1a1714"/>
          <line x1="-6" y1="-64" x2="4" y2="-64" stroke="#1a1714" stroke-width="4"/>
        </g>
        <!-- Fiamme dallo scarico -->
        <polygon points="355,412 275,392 308,422 252,438 355,442" fill="#f97316" stroke="#1a1714" stroke-width="4"/>
      `,
    }),
  },
  {
    id: 'starter_13_cthulhu_briscola',
    title: 'Cthulhu al Bar di Paese che Gioca a Briscola',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#14532d',
      bannerBg: '#9e231b',
      badge: 'CIRCOLO ARCI',
      topLine: 'TORNEO DI BRISCOLA — BAR SPORT',
      bottomLine: 'CTHULHU CON TENTACOLI E BIANCHINO CHE BARA CON L’ASSO DI BASTONI',
      sceneSvg: `
        <!-- Tavolo verde da carte -->
        <ellipse cx="400" cy="405" rx="285" ry="72" fill="#15803d" stroke="#7c2d12" stroke-width="12"/>
        <!-- Cthulhu gigante dietro al tavolo -->
        <ellipse cx="400" cy="215" rx="78" ry="86" fill="#22c55e" stroke="#1a1714" stroke-width="6"/>
        <!-- Tentacoli -->
        <path d="M342 265 Q315 335 345 360" fill="none" stroke="#16a34a" stroke-width="18" stroke-linecap="round"/>
        <path d="M375 275 Q370 350 390 368" fill="none" stroke="#16a34a" stroke-width="18" stroke-linecap="round"/>
        <path d="M415 275 Q425 350 405 368" fill="none" stroke="#16a34a" stroke-width="18" stroke-linecap="round"/>
        <path d="M452 265 Q485 335 455 360" fill="none" stroke="#1a1714" stroke-width="22" stroke-linecap="round"/>
        <path d="M452 265 Q485 335 455 360" fill="none" stroke="#16a34a" stroke-width="14" stroke-linecap="round"/>
        <!-- 4 occhi rossi -->
        <circle cx="370" cy="195" r="10" fill="#ef4444" stroke="#1a1714" stroke-width="3"/>
        <circle cx="430" cy="195" r="10" fill="#ef4444" stroke="#1a1714" stroke-width="3"/>
        <circle cx="386" cy="222" r="7" fill="#fbbf24"/><circle cx="414" cy="222" r="7" fill="#fbbf24"/>
        <!-- Carte da briscola + bicchiere vino -->
        <rect x="260" y="340" width="54" height="82" rx="6" fill="#f3e9d2" stroke="#1a1714" stroke-width="4" transform="rotate(-14 287 381)"/>
        <rect x="490" y="335" width="54" height="82" rx="6" fill="#f3e9d2" stroke="#1a1714" stroke-width="4" transform="rotate(14 517 376)"/>
        <text x="285" y="390" text-anchor="middle" font-family="Impact, sans-serif" font-size="26" fill="#c83e2b">A♦</text>
        <text x="518" y="388" text-anchor="middle" font-family="Impact, sans-serif" font-size="26" fill="#1a1714">3♠</text>
        <!-- Bicchiere di rosso -->
        <rect x="575" y="342" width="38" height="52" rx="6" fill="#9e231b" stroke="#1a1714" stroke-width="4"/>
      `,
    }),
  },
  {
    id: 'starter_14_musk_razzo_doppia_fila',
    title: 'Elon Musk in Mutande Parcheggia un Razzo in Doppia Fila',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#312e81',
      bannerBg: '#d97706',
      badge: 'MULTA 42€',
      topLine: 'SPACEX IN ZTL SENZA PERMESSO',
      bottomLine: 'ELON MUSK IN MUTANDE PARCHEGGIA UN RAZZO IN DOPPIA FILA',
      sceneSvg: `
        <!-- Strada -->
        <rect x="20" y="405" width="760" height="80" fill="#374151"/>
        <!-- Cartello Divieto di Sosta -->
        <line x1="135" y1="245" x2="135" y2="410" stroke="#9ca3af" stroke-width="10"/>
        <circle cx="135" cy="215" r="46" fill="#1d4ed8" stroke="#ef4444" stroke-width="12"/>
        <line x1="104" y1="184" x2="166" y2="246" stroke="#ef4444" stroke-width="10"/>
        <!-- Razzo gigante parcheggiato storto -->
        <g transform="translate(510,275) rotate(14)">
          <path d="M-45 130 L-45 -110 Q0 -185 45 -110 L45 130 Z" fill="#f3e9d2" stroke="#1a1714" stroke-width="6"/>
          <polygon points="-45,60 -88,130 -45,130" fill="#c83e2b" stroke="#1a1714" stroke-width="5"/>
          <polygon points="45,60 88,130 45,130" fill="#c83e2b" stroke="#1a1714" stroke-width="5"/>
          <text x="0" y="15" text-anchor="middle" font-family="Impact, sans-serif" font-size="24" fill="#1a1714">SPACEX</text>
        </g>
        <!-- Omino in boxer a cuoricini con telecamera/chiavi -->
        <circle cx="290" cy="260" r="34" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
        <rect x="255" y="295" width="70" height="65" rx="10" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
        <rect x="252" y="346" width="76" height="44" rx="8" fill="#ffffff" stroke="#1a1714" stroke-width="5"/>
        <circle cx="274" cy="368" r="7" fill="#ef4444"/><circle cx="306" cy="368" r="7" fill="#ef4444"/>
        <rect x="195" y="128" width="210" height="46" rx="10" fill="#f3e9d2" stroke="#1a1714" stroke-width="4"/>
        <text x="300" y="158" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#1a1714">"SCENDO 2 MINUTI!"</text>
      `,
    }),
  },
  {
    id: 'starter_15_babbo_natale_carabinieri',
    title: 'Babbo Natale Fermato dai Carabinieri con l’Etilometro',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#0f172a',
      bannerBg: '#c83e2b',
      badge: 'PATENTE RITIRATA',
      topLine: 'POSTO DI BLOCCO — 25 DICEMBRE ORE 03:30',
      bottomLine: 'BABBO NATALE FERMATO CON LA SLITTA PER ETILOMETRO POSITIVO',
      sceneSvg: `
        <!-- Neve -->
        <rect x="20" y="390" width="760" height="95" fill="#e2e8f0"/>
        <!-- Slitta rossa -->
        <path d="M85 335 L285 335 L255 412 L105 412 Z" fill="#c83e2b" stroke="#1a1714" stroke-width="6"/>
        <line x1="70" y1="428" x2="310" y2="428" stroke="#d97706" stroke-width="10" stroke-linecap="round"/>
        <!-- Babbo Natale rosso in faccia con bottiglia -->
        <circle cx="215" cy="242" r="46" fill="#fca5a5" stroke="#1a1714" stroke-width="5"/>
        <path d="M168 258 Q215 322 262 258 Z" fill="#ffffff" stroke="#1a1714" stroke-width="4"/>
        <polygon points="172,218 215,152 264,218" fill="#c83e2b" stroke="#1a1714" stroke-width="5"/>
        <circle cx="215" cy="152" r="14" fill="#ffffff" stroke="#1a1714" stroke-width="4"/>
        <!-- Carabiniere con paletta rossa -->
        <rect x="520" y="275" width="96" height="135" rx="12" fill="#111827" stroke="#1a1714" stroke-width="5"/>
        <line x1="520" y1="305" x2="616" y2="305" stroke="#ef4444" stroke-width="6"/>
        <circle cx="568" cy="222" r="36" fill="#f1c7a5" stroke="#1a1714" stroke-width="5"/>
        <rect x="526" y="180" width="84" height="22" rx="6" fill="#111827" stroke="#1a1714" stroke-width="4"/>
        <!-- Paletta ALT -->
        <line x1="520" y1="322" x2="430" y2="275" stroke="#1a1714" stroke-width="10"/>
        <circle cx="420" cy="268" r="34" fill="#ef4444" stroke="#ffffff" stroke-width="6"/>
        <text x="420" y="276" text-anchor="middle" font-family="Impact, sans-serif" font-size="22" fill="#ffffff">ALT</text>
      `,
    }),
  },
  {
    id: 'starter_16_fenicottero_karaoke_autogrill',
    title: 'Fenicottero con Parrucca Anni 80 al Karaoke dell’Autogrill',
    source: 'starter',
    src: makeTrashPosterSvg({
      sky: '#831843',
      bannerBg: '#d97706',
      badge: 'AUTOGRILL A1',
      topLine: 'SERATA KARAOKE TRA CAMOGLI E BRIOCHE',
      bottomLine: 'FENICOTTERO CON PARRUCCA ANNI 80 CANTA "ALBA CHIARA"',
      sceneSvg: `
        <!-- Palco legno -->
        <rect x="90" y="405" width="620" height="80" fill="#78350f" stroke="#1a1714" stroke-width="6"/>
        <!-- Corpo fenicottero rosa -->
        <line x1="365" y1="330" x2="365" y2="435" stroke="#fb7185" stroke-width="12"/>
        <line x1="405" y1="330" x2="438" y2="388" stroke="#fb7185" stroke-width="12"/>
        <ellipse cx="385" cy="315" rx="82" ry="52" fill="#f472b6" stroke="#1a1714" stroke-width="6"/>
        <!-- Collo a S + testa -->
        <path d="M420 278 Q465 205 405 178" fill="none" stroke="#f472b6" stroke-width="26" stroke-linecap="round"/>
        <circle cx="392" cy="175" r="32" fill="#f472b6" stroke="#1a1714" stroke-width="5"/>
        <!-- Parrucca riccia anni 80 gigantesca -->
        <g fill="#facc15" stroke="#1a1714" stroke-width="4">
          <circle cx="362" cy="145" r="24"/><circle cx="395" cy="134" r="26"/>
          <circle cx="428" cy="148" r="24"/><circle cx="436" cy="180" r="20"/>
        </g>
        <!-- Becco aperto che canta -->
        <polygon points="362,174 316,184 360,196" fill="#1a1714"/>
        <!-- Microfono su asta -->
        <line x1="285" y1="225" x2="285" y2="435" stroke="#9ca3af" stroke-width="8"/>
        <circle cx="285" cy="212" r="20" fill="#374151" stroke="#f3e9d2" stroke-width="4"/>
        <!-- Note musicali -->
        <text x="195" y="195" font-size="54" fill="#fbbf24">🎵</text>
        <text x="535" y="210" font-size="54" fill="#38bdf8">🎶</text>
      `,
    }),
  },
];

/**
 * Ritorna tutte le immagini caricate dall'utente in `src/assets/memes/`.
 */
export function getUploadedMemeCards() {
  return Object.entries(uploadedMemeModules)
    .map(([filePath, mod], idx) => {
      const src = typeof mod === 'string' ? mod : mod?.default;
      if (!src) return null;
      const baseName = filePath.split('/').pop() || `meme_${idx + 1}`;
      const cleanTitle = baseName
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      return {
        id: `upload_${baseName}`,
        title: cleanTitle || `Meme #${idx + 1}`,
        source: 'upload',
        src,
      };
    })
    .filter(Boolean);
}

export const CUSTOM_ONLY_THRESHOLD = 10;

/**
 * Costruisce il mazzo attivo per Bluff da Bancone:
 * - Se ci sono almeno 10 immagini custom in `src/assets/memes/`: usa di default solo quelle
 *   (con opzione `includeStartersWithUploads` per mescolare anche le 16 card starter).
 * - Se ci sono 1..9 immagini custom: le mescola automaticamente con le 16 card starter.
 * - Se la cartella è vuota: usa le 16 card starter SVG integrate.
 */
export function getBluffDeck({ includeStartersWithUploads = false } = {}) {
  const uploaded = getUploadedMemeCards();
  if (uploaded.length >= CUSTOM_ONLY_THRESHOLD) {
    return includeStartersWithUploads
      ? [...uploaded, ...BLUFF_STARTER_CARDS]
      : uploaded;
  }
  if (uploaded.length > 0) {
    return [...uploaded, ...BLUFF_STARTER_CARDS];
  }
  return BLUFF_STARTER_CARDS;
}

/**
 * Trova una card per `cardId` fra tutte le card conosciute (caricate o starter).
 * Così su Firebase sincronizziamo solo il piccolissimo `cardId` invece di immagini pesanti!
 */
export function getBluffCardById(cardId) {
  if (!cardId) return null;
  const all = [...getUploadedMemeCards(), ...BLUFF_STARTER_CARDS];
  return all.find((c) => c.id === cardId) || null;
}
