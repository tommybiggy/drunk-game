import React, { useId } from 'react';
import { Crown, Users } from 'lucide-react';

const BUBBLES = [
  { cx: 64, r: 2.2, dur: '3.2s', delay: '0s' },
  { cx: 82, r: 2.8, dur: '3.9s', delay: '0.8s' },
  { cx: 99, r: 2.0, dur: '2.9s', delay: '1.5s' },
  { cx: 112, r: 2.6, dur: '4.1s', delay: '0.4s' },
  { cx: 73, r: 1.8, dur: '3.5s', delay: '2.1s' },
  { cx: 91, r: 2.4, dur: '3.1s', delay: '2.7s' },
];

const GRADUATION_MARKS = [
  { pct: 100, label: '100%' },
  { pct: 75, label: '75%' },
  { pct: 50, label: '50%' },
  { pct: 25, label: '25%' },
];

/**
 * Pinta di Birra SVG in stile illustrazione pub vintage:
 * - base di vetro spessa con contorno a inchiostro
 * - tacche graduate incise sul bicchiere (25%, 50%, 75%, 100%)
 * - birra ambrata, bollicine leggere e testa di schiuma cremosa ben definita
 */
export default function BeerPint({
  team,
  players = [],
  targetCl = 150,
  isLeader = false,
  rank = 1,
  compact = false,
}) {
  const uid = useId().replace(/:/g, '');
  const score = Number(team.score || 0);
  const rawPct = targetCl > 0 ? (score / targetCl) * 100 : 0;
  const clampedPct = Math.max(0, Math.min(100, rawPct));

  // Interno utile della pinta nel viewBox 0 0 200 270
  // top liquido 100%: y = 34, bottom liquido 0%: y = 222 -> altezza utile = 188
  const innerTop = 34;
  const innerBottom = 222;
  const innerHeight = innerBottom - innerTop;
  const liquidHeight = (clampedPct / 100) * innerHeight;
  const liquidY = innerBottom - liquidHeight;

  const foamHeight = clampedPct > 2 ? Math.min(28, 14 + (clampedPct / 100) * 14) : 0;

  return (
    <div
      className={`paper-card coaster-frame rounded-2xl flex flex-col items-center relative ${
        compact ? 'p-3.5' : 'p-4 lg:p-5'
      }`}
      style={{
        borderTopWidth: '8px',
        borderTopColor: team.color,
      }}
    >
      {/* Posizione & Timbro Leader */}
      <div className="w-full flex items-center justify-between gap-2 mb-2 relative z-10">
        <span
          className="font-pub-mono text-xs font-bold uppercase px-2.5 py-0.5 rounded border-2 border-[#1a1714]"
          style={{
            backgroundColor: team.color,
            color: '#f3e9d2',
          }}
        >
          #{rank} POSTO
        </span>

        {isLeader && score > 0 && (
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-2 py-0.5 text-[10px]">
            <Crown className="w-3 h-3" />
            IN TESTA
          </span>
        )}
      </div>

      {/* Nome Squadra */}
      <h3
        className={`font-pub-title font-black text-center leading-tight truncate w-full relative z-10 ${
          compact ? 'text-2xl mb-1' : 'text-2xl xl:text-3xl mb-2'
        }`}
        style={{ color: '#1a1714' }}
        title={team.name}
      >
        {team.name}
      </h3>

      {/* Illustrazione SVG Pinta Pub Vintage */}
      <div
        className={`relative flex items-center justify-center z-10 ${
          compact ? 'w-32 h-44' : 'w-40 h-52 xl:w-48 xl:h-64'
        }`}
      >
        <svg
          viewBox="0 0 200 270"
          className="w-full h-full"
          aria-label={`Pinta di ${team.name}: ${score} cl su ${targetCl} cl`}
        >
          <defs>
            {/* Forma interna del boccale rastremato da pub inglese */}
            <clipPath id={`vintage-pint-clip-${uid}`}>
              <path d="M 38 26 L 146 26 L 132 222 Q 131 226 126 226 L 58 226 Q 53 226 52 222 Z" />
            </clipPath>

            {/* Birra ambrata calda stile stampa */}
            <linearGradient id={`vintage-beer-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#a84e07" />
              <stop offset="22%" stopColor="#d97706" />
              <stop offset="52%" stopColor="#ee9b1d" />
              <stop offset="82%" stopColor="#c96a08" />
              <stop offset="100%" stopColor="#8c3f06" />
            </linearGradient>

            {/* Base vetro spessa tinta fredda/crema */}
            <linearGradient id={`vintage-base-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c9bfa7" />
              <stop offset="35%" stopColor="#f5efe0" />
              <stop offset="70%" stopColor="#dfd5be" />
              <stop offset="100%" stopColor="#b5aa91" />
            </linearGradient>
          </defs>

          {/* Ombra a terra sotto il bicchiere */}
          <ellipse cx="92" cy="256" rx="46" ry="6" fill="rgba(26,23,20,0.22)" />

          {/* Corpo vetro vuoto (tono carta vetro leggermente più scuro) */}
          <path
            d="M 33 22 L 151 22 L 136 224 Q 135 230 128 230 L 56 230 Q 49 230 48 224 Z"
            fill="#e4d9be"
            stroke="#1a1714"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Liquido birra + bollicine + schiuma */}
          <g clipPath={`url(#vintage-pint-clip-${uid})`}>
            {/* Corpo liquido birra */}
            <rect
              x="30"
              y={liquidY}
              width="124"
              height={Math.max(0, liquidHeight + 16)}
              fill={`url(#vintage-beer-${uid})`}
              style={{
                transition: 'y 850ms cubic-bezier(0.22, 1, 0.36, 1), height 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Banda riflesso illustrata a sinistra */}
            {clampedPct > 2 && (
              <rect
                x="56"
                y={liquidY}
                width="11"
                height={Math.max(0, liquidHeight + 10)}
                fill="rgba(255, 248, 225, 0.28)"
                style={{
                  transition: 'y 850ms cubic-bezier(0.22, 1, 0.36, 1), height 850ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}

            {/* Bollicine leggere */}
            {clampedPct > 6 && (
              <g>
                {BUBBLES.map((b, i) => (
                  <circle
                    key={i}
                    cx={b.cx}
                    cy={innerBottom - 6}
                    r={b.r}
                    fill="#fffbeb"
                    stroke="#92400e"
                    strokeWidth="0.6"
                    className="vintage-bubble"
                    style={{
                      '--dur': b.dur,
                      '--delay': b.delay,
                    }}
                  />
                ))}
              </g>
            )}

            {/* Testa di schiuma cremosa ben definita con contorno inchiostro */}
            {foamHeight > 0 && (
              <g
                style={{
                  transform: `translateY(${Math.max(innerTop - 12, liquidY - foamHeight + 7)}px)`,
                  transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <g className="vintage-foam">
                  <path
                    d={`M 30 12 Q 44 0 58 9 Q 72 -2 90 8 Q 108 -1 124 9 Q 138 2 154 12 L 154 ${foamHeight + 6} L 30 ${foamHeight + 6} Z`}
                    fill="#fffaf0"
                    stroke="#1a1714"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  {/* Ombreggiatura crema alla base della schiuma */}
                  <rect
                    x="30"
                    y={foamHeight}
                    width="124"
                    height="6"
                    fill="#eadcc0"
                  />
                  {/* Piccole bollicine disegnate nella schiuma */}
                  <circle cx="62" cy="14" r="2.2" fill="#d4c5a3" />
                  <circle cx="96" cy="16" r="2.8" fill="#d4c5a3" />
                  <circle cx="116" cy="13" r="1.9" fill="#d4c5a3" />
                </g>
              </g>
            )}
          </g>

          {/* Linea verticale brillante incisa sul vetro */}
          <path
            d="M 46 38 L 54 206"
            stroke="#fffdf7"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Base spessa pesante di vetro da pub */}
          <path
            d="M 49 224 L 135 224 L 132 246 Q 131 253 123 253 L 61 253 Q 53 253 52 246 Z"
            fill={`url(#vintage-base-${uid})`}
            stroke="#1a1714"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Linea interna della base spessa */}
          <line
            x1="56"
            y1="236"
            x2="128"
            y2="236"
            stroke="#1a1714"
            strokeWidth="1.6"
            opacity="0.35"
          />

          {/* Contorno esterno pulito del bicchiere sopra il liquido */}
          <path
            d="M 33 22 L 151 22 L 136 224 L 48 224 Z"
            fill="none"
            stroke="#1a1714"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Orlo superiore ovale */}
          <ellipse
            cx="92"
            cy="22"
            rx="59"
            ry="5"
            fill="#f3e9d2"
            fillOpacity="0.35"
            stroke="#1a1714"
            strokeWidth="3"
          />

          {/* Tacche graduate incise sul bicchiere: 25%, 50%, 75%, 100% */}
          {GRADUATION_MARKS.map((mark) => {
            const y = innerBottom - (mark.pct / 100) * innerHeight;
            // Interpolazione x bordo destro del bicchiere rastremato
            const t = (y - 22) / (224 - 22);
            const rightEdgeX = 151 - t * (151 - 136);
            return (
              <g key={mark.pct}>
                <line
                  x1={rightEdgeX - 16}
                  y1={y}
                  x2={rightEdgeX + 4}
                  y2={y}
                  stroke="#1a1714"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <text
                  x={rightEdgeX + 8}
                  y={y + 3.5}
                  fill="#1a1714"
                  fontSize="10.5"
                  fontFamily="Space Mono, monospace"
                  fontWeight="700"
                >
                  {mark.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Contatore scontrino cl / targetCl */}
      <div className="mt-1 w-full rounded-xl bg-[#1a1714] text-[#f3e9d2] px-3 py-2 text-center relative z-10 border-2 border-[#1a1714]">
        <div className="flex items-baseline justify-center gap-1.5 font-pub-mono">
          <span className="text-3xl xl:text-4xl font-bold text-[#f3e9d2] leading-none">
            {score}
          </span>
          <span className="text-sm xl:text-base font-bold text-[#d97706]">
            / {targetCl} cl
          </span>
        </div>
        <div className="font-pub-mono text-[11px] uppercase tracking-widest text-[#d4c5a3] mt-0.5">
          RIEMPIMENTO {Math.round(clampedPct)}%
        </div>
      </div>

      {/* Lista giocatori connessi */}
      {!compact && (
        <div className="mt-3.5 w-full pt-3 border-t-2 border-dashed border-[#1a1714]/25 relative z-10">
          <div className="flex items-center justify-center gap-1.5 font-pub-mono text-[11px] font-bold uppercase text-[#1a1714]/70 mb-2">
            <Users className="w-3.5 h-3.5" />
            <span>
              {players.length === 0
                ? 'Nessun giocatore connesso'
                : `${players.length} ${players.length === 1 ? 'giocatore' : 'giocatori'}`}
            </span>
          </div>
          {players.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {players.map((p) => (
                <span
                  key={p.id}
                  className="px-2 py-0.5 rounded font-pub-mono text-xs font-bold bg-[#ebe0c5] border border-[#1a1714] text-[#1a1714]"
                >
                  {p.nickname}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
