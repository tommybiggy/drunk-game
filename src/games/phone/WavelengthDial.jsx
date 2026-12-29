import React, { useRef, useId } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Fasce bersaglio ufficiali (in gradi rispetto al centro `targetAngle`):
 * - ±4°  => 4 PT (Centro perfetto — oro/ambra)
 * - ±11° => 3 PT (Fascia intermedia — arancione/ruggine)
 * - ±19° => 2 PT (Fascia esterna — verde salvia/crema scuro)
 * - altro => 0 PT
 */
export function scoreWavelength(needleAngle, targetAngle) {
  const diff = Math.abs(Number(needleAngle) - Number(targetAngle));
  if (diff <= 4) {
    return {
      points: 4,
      diff: Number(diff.toFixed(1)),
      label: 'CENTRO PERFETTO!',
      tier: 'bullseye',
    };
  }
  if (diff <= 11) {
    return {
      points: 3,
      diff: Number(diff.toFixed(1)),
      label: 'QUASI CENTRO!',
      tier: 'mid',
    };
  }
  if (diff <= 19) {
    return {
      points: 2,
      diff: Number(diff.toFixed(1)),
      label: 'PRESO!',
      tier: 'outer',
    };
  }
  return {
    points: 0,
    diff: Number(diff.toFixed(1)),
    label: 'FUORI ONDA!',
    tier: 'miss',
  };
}

const CX = 300;
const CY = 286;
const OUTER_R = 238;
const INNER_R = 216;

function polarToXY(cx, cy, r, angleDeg) {
  // 0° = sinistra, 90° = alto, 180° = destra
  const rad = ((180 - angleDeg) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  };
}

function describeWedge(cx, cy, r, startDeg, endDeg) {
  const a1 = Math.max(0, Math.min(180, startDeg));
  const a2 = Math.max(0, Math.min(180, endDeg));
  if (a2 <= a1) return '';
  const p1 = polarToXY(cx, cy, r, a1);
  const p2 = polarToXY(cx, cy, r, a2);
  const largeArc = a2 - a1 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

/**
 * Quadrante "Barometro / Radio Vintage da Pub" condiviso tra Host e Smartphone.
 */
export default function WavelengthDial({
  leftLabel = 'SINISTRA',
  rightLabel = 'DESTRA',
  targetAngle = 90,
  needleAngle = 90,
  shutterOpen = false,
  showNeedle = true,
  interactive = false,
  compact = false,
  onChangeAngle = null,
  onCommitAngle = null,
}) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef(null);
  const draggingRef = useRef(false);

  const clampedNeedle = Math.max(0, Math.min(180, Number(needleAngle) || 0));
  const clampedTarget = Math.max(12, Math.min(168, Number(targetAngle) || 90));

  const computeAngleFromPointer = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return clampedNeedle;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return clampedNeedle;

    const svgX = ((clientX - rect.left) / rect.width) * 600;
    const svgY = ((clientY - rect.top) / rect.height) * 324;
    const dx = svgX - CX;
    const dy = CY - svgY; // positivo verso l'alto

    // Se il dito scende leggermente sotto l'asse orizzontale, aggancia a 0° o 180°
    if (dy <= 0) {
      return dx < 0 ? 0 : 180;
    }
    const rad = Math.atan2(dy, dx); // 0 = destra, PI = sinistra
    const deg = 180 - (rad * 180) / Math.PI;
    return Math.max(0, Math.min(180, Math.round(deg * 2) / 2));
  };

  const handlePointerDown = (e) => {
    if (!interactive || !onChangeAngle) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    const nextAngle = computeAngleFromPointer(e.clientX, e.clientY);
    onChangeAngle(nextAngle);
  };

  const handlePointerMove = (e) => {
    if (!interactive || !draggingRef.current || !onChangeAngle) return;
    e.preventDefault();
    const nextAngle = computeAngleFromPointer(e.clientX, e.clientY);
    onChangeAngle(nextAngle);
  };

  const handlePointerUp = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (onCommitAngle) {
      const nextAngle = computeAngleFromPointer(e.clientX, e.clientY);
      onCommitAngle(nextAngle);
    }
  };

  const nudgeAngle = (delta) => {
    if (!interactive || !onChangeAngle) return;
    const next = Math.max(0, Math.min(180, Math.round((clampedNeedle + delta) * 2) / 2));
    onChangeAngle(next);
    if (onCommitAngle) onCommitAngle(next);
  };

  // Spicchi colorati del bersaglio nascosto
  const wedges = [
    { start: clampedTarget - 19, end: clampedTarget - 11, fill: '#4b7a5b', pts: '2', textColor: '#f3e9d2' },
    { start: clampedTarget + 11, end: clampedTarget + 19, fill: '#4b7a5b', pts: '2', textColor: '#f3e9d2' },
    { start: clampedTarget - 11, end: clampedTarget - 4, fill: '#c85a2b', pts: '3', textColor: '#f3e9d2' },
    { start: clampedTarget + 4, end: clampedTarget + 11, fill: '#c85a2b', pts: '3', textColor: '#f3e9d2' },
    { start: clampedTarget - 4, end: clampedTarget + 4, fill: '#d97706', pts: '4', textColor: '#1a1714' },
  ];

  // Tacche di precisione lungo l'arco (ogni 5°)
  const ticks = [];
  for (let d = 0; d <= 180; d += 5) {
    const isMajor = d % 15 === 0;
    const pOut = polarToXY(CX, CY, INNER_R, d);
    const pIn = polarToXY(CX, CY, isMajor ? INNER_R - 14 : INNER_R - 7, d);
    ticks.push({ d, isMajor, pOut, pIn });
  }

  // Punta della lancetta
  const needleTip = polarToXY(CX, CY, INNER_R - 6, clampedNeedle);

  return (
    <div className="w-full select-none">
      {/* Quadrante Analogico SVG */}
      <div className={`w-full mx-auto ${compact ? 'max-w-[420px]' : 'max-w-[580px]'}`}>
        <svg
          ref={svgRef}
          viewBox="0 0 600 324"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={interactive ? { touchAction: 'none' } : undefined}
          className={`w-full h-auto block ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
          aria-label="Quadrante Lunghezza d'Onda"
        >
          <defs>
            <clipPath id={`wl-semi-clip-${uid}`}>
              <path
                d={`M ${CX - INNER_R} ${CY} A ${INNER_R} ${INNER_R} 0 0 1 ${CX + INNER_R} ${CY} Z`}
              />
            </clipPath>
          </defs>

          {/* Cornice esterna ottone + legno scuro stile radio vintage da pub */}
          <path
            d={`M ${CX - OUTER_R} ${CY} A ${OUTER_R} ${OUTER_R} 0 0 1 ${CX + OUTER_R} ${CY} L ${CX + OUTER_R} ${CY + 24} L ${CX - OUTER_R} ${CY + 24} Z`}
            fill="#1a1714"
            stroke="#b08968"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d={`M ${CX - (INNER_R + 10)} ${CY} A ${INNER_R + 10} ${INNER_R + 10} 0 0 1 ${CX + (INNER_R + 10)} ${CY} Z`}
            fill="none"
            stroke="#d97706"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            opacity="0.7"
          />

          {/* Sfondo carta crema interno */}
          <path
            d={`M ${CX - INNER_R} ${CY} A ${INNER_R} ${INNER_R} 0 0 1 ${CX + INNER_R} ${CY} Z`}
            fill="#fbf5e6"
            stroke="#1a1714"
            strokeWidth="3"
          />

          {/* Bersaglio a spicchi colorati (visibile quando la saracinesca si apre) */}
          <g clipPath={`url(#wl-semi-clip-${uid})`}>
            {wedges.map((w, idx) => {
              const path = describeWedge(CX, CY, INNER_R, w.start, w.end);
              if (!path) return null;
              const midDeg = (Math.max(0, w.start) + Math.min(180, w.end)) / 2;
              const lblPt = polarToXY(CX, CY, INNER_R - 28, midDeg);
              return (
                <g key={idx}>
                  <path d={path} fill={w.fill} stroke="#1a1714" strokeWidth="2.2" />
                  <text
                    x={lblPt.x}
                    y={lblPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={w.textColor}
                    fontFamily="'Space Mono', monospace"
                    fontWeight="700"
                    fontSize={w.pts === '4' ? '18' : '15'}
                  >
                    {w.pts}
                  </text>
                </g>
              );
            })}

            {/* Tacche di precisione lungo l'arco interno */}
            {ticks.map((t) => (
              <line
                key={t.d}
                x1={t.pOut.x}
                y1={t.pOut.y}
                x2={t.pIn.x}
                y2={t.pIn.y}
                stroke="#1a1714"
                strokeWidth={t.isMajor ? '2.4' : '1.2'}
                opacity={t.isMajor ? '0.65' : '0.35'}
              />
            ))}

            {/* Saracinesca metallica/lavagna che copre il bersaglio quando chiuso */}
            <g
              style={{
                transformOrigin: `${CX}px ${CY}px`,
                transform: shutterOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d={`M ${CX - INNER_R - 4} ${CY + 4} A ${INNER_R + 4} ${INNER_R + 4} 0 0 1 ${CX + INNER_R + 4} ${CY + 4} Z`}
                fill="#1b2420"
                stroke="#b08968"
                strokeWidth="4"
              />
              {/* Nervature stile saracinesca vintage */}
              <path
                d={`M ${CX - 165} ${CY} A 165 165 0 0 1 ${CX + 165} ${CY}`}
                fill="none"
                stroke="#d4c5a3"
                strokeWidth="1.5"
                strokeDasharray="8 6"
                opacity="0.35"
              />
              <path
                d={`M ${CX - 115} ${CY} A 115 115 0 0 1 ${CX + 115} ${CY}`}
                fill="none"
                stroke="#d4c5a3"
                strokeWidth="1.5"
                opacity="0.25"
              />
              {/* Rivetti decorativi */}
              {[24, 58, 90, 122, 156].map((deg) => {
                const pt = polarToXY(CX, CY, INNER_R - 22, deg);
                return (
                  <circle
                    key={deg}
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#b08968"
                    stroke="#1a1714"
                    strokeWidth="1.5"
                  />
                );
              })}
              {/* Scritta timbrata */}
              <text
                x={CX}
                y={CY - 122}
                textAnchor="middle"
                fill="#d4c5a3"
                fontFamily="'Space Mono', monospace"
                fontWeight="700"
                fontSize="15"
                letterSpacing="3"
              >
                SCHERMO CHIUSO
              </text>
              <text
                x={CX}
                y={CY - 96}
                textAnchor="middle"
                fill="#d97706"
                fontFamily="'Oswald', sans-serif"
                fontWeight="700"
                fontSize="18"
                letterSpacing="2"
              >
                BERSAGLIO SEGRETO
              </text>
            </g>
          </g>

          {/* Arco esterno di contorno sopra alla saracinesca */}
          <path
            d={`M ${CX - INNER_R} ${CY} A ${INNER_R} ${INNER_R} 0 0 1 ${CX + INNER_R} ${CY}`}
            fill="none"
            stroke="#1a1714"
            strokeWidth="4"
          />

          {/* Base orizzontale della radio vintage */}
          <rect
            x={CX - OUTER_R}
            y={CY}
            width={OUTER_R * 2}
            height="24"
            rx="4"
            fill="#1a1714"
            stroke="#b08968"
            strokeWidth="3"
          />

          {/* Lancetta rossa/ottone con perno centrale */}
          {showNeedle && (
            <g>
              {/* Ombra lancetta */}
              <line
                x1={CX}
                y1={CY}
                x2={needleTip.x + 3}
                y2={needleTip.y + 3}
                stroke="rgba(10,13,11,0.4)"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Corpo lancetta */}
              <line
                x1={CX}
                y1={CY}
                x2={needleTip.x}
                y2={needleTip.y}
                stroke="#1a1714"
                strokeWidth="11"
                strokeLinecap="round"
              />
              <line
                x1={CX}
                y1={CY}
                x2={needleTip.x}
                y2={needleTip.y}
                stroke="#c83e2b"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              {/* Punta ottone */}
              <circle
                cx={needleTip.x}
                cy={needleTip.y}
                r="6.5"
                fill="#fbbf24"
                stroke="#1a1714"
                strokeWidth="2.5"
              />
              {/* Perno centrale */}
              <circle
                cx={CX}
                cy={CY}
                r="22"
                fill="#c83e2b"
                stroke="#1a1714"
                strokeWidth="4"
              />
              <circle
                cx={CX}
                cy={CY}
                r="9"
                fill="#fbbf24"
                stroke="#1a1714"
                strokeWidth="2.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Controlli di precisione (slider + frecce) quando interattivo */}
      {interactive && onChangeAngle && (
        <div className="max-w-[520px] mx-auto mt-2 mb-3 flex items-center gap-2 bg-[#ebe0c5] border-2 border-[#1a1714] rounded-xl px-3 py-2">
          <button
            type="button"
            onClick={() => nudgeAngle(-3)}
            className="btn-print px-2 py-1 rounded-lg bg-[#f3e9d2] text-[#1a1714] font-pub-mono text-xs font-bold inline-flex items-center"
            title="Sposta a sinistra"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <input
            type="range"
            min="0"
            max="180"
            step="0.5"
            value={clampedNeedle}
            onChange={(e) => onChangeAngle(Number(e.target.value))}
            onMouseUp={(e) => onCommitAngle?.(Number(e.currentTarget.value))}
            onTouchEnd={(e) => onCommitAngle?.(Number(e.currentTarget.value))}
            aria-label="Posizione lancetta"
            className="flex-1 accent-[#c83e2b] cursor-pointer"
          />

          <button
            type="button"
            onClick={() => nudgeAngle(3)}
            className="btn-print px-2 py-1 rounded-lg bg-[#f3e9d2] text-[#1a1714] font-pub-mono text-xs font-bold inline-flex items-center"
            title="Sposta a destra"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cartellini Estremi Opposti (Sinistra ↔ Destra) */}
      <div className="grid grid-cols-2 gap-3 max-w-[680px] mx-auto mt-2">
        <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print-sm px-3.5 py-2.5 text-left flex flex-col justify-center">
          <span className="font-pub-mono text-[10px] font-bold uppercase tracking-widest text-[#d97706]">
            ← ESTREMO SINISTRO
          </span>
          <span
            className={`font-pub-label font-bold uppercase tracking-wide leading-tight mt-0.5 ${
              compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl lg:text-3xl'
            }`}
          >
            {leftLabel}
          </span>
        </div>

        <div className="rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print-sm px-3.5 py-2.5 text-right flex flex-col justify-center">
          <span className="font-pub-mono text-[10px] font-bold uppercase tracking-widest text-[#fbbf24]">
            ESTREMO DESTRO →
          </span>
          <span
            className={`font-pub-label font-bold uppercase tracking-wide leading-tight mt-0.5 ${
              compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl lg:text-3xl'
            }`}
          >
            {rightLabel}
          </span>
        </div>
      </div>

      {/* Freccia bidirezionale vintage */}
      <div className="max-w-[680px] mx-auto mt-1.5 flex items-center gap-2 px-2 text-[#7c5a37]">
        <span className="font-pub-mono text-xs font-bold">◄</span>
        <div className="flex-1 border-t-2 border-dashed border-[#1a1714]/35" />
        <span className="font-pub-mono text-[10px] font-bold uppercase tracking-widest">
          SPETTRO LUNGHEZZA D&apos;ONDA
        </span>
        <div className="flex-1 border-t-2 border-dashed border-[#1a1714]/35" />
        <span className="font-pub-mono text-xs font-bold">►</span>
      </div>
    </div>
  );
}
