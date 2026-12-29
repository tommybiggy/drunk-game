import React, { useState, useEffect, useRef } from 'react';
import {
  Gavel,
  Package,
  Play,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { playReveal, playBuzzer } from '../../utils/soundEngine';

const ANIMATION_DURATION_MS = 18000;

/**
 * Icone SVG stile illustrazione pub per la Legenda (Fase 1).
 */
function BeerMugIcon({ className = 'w-14 h-14' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="14" y="18" width="28" height="36" rx="4" fill="#d97706" stroke="#1a1714" strokeWidth="3" />
      <path d="M 42 24 H 50 Q 54 24 54 30 V 40 Q 54 46 50 46 H 42" fill="none" stroke="#1a1714" strokeWidth="3.5" />
      <path d="M 12 20 Q 18 10 26 16 Q 34 8 44 18 V 24 H 12 Z" fill="#fffaf0" stroke="#1a1714" strokeWidth="2.5" />
      <line x1="22" y1="28" x2="22" y2="48" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function SkullBrokenIcon({ className = 'w-14 h-14' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M 16 30 C 16 17 24 10 32 10 C 40 10 48 17 48 30 C 48 37 44 41 42 44 V 52 H 22 V 44 C 20 41 16 37 16 30 Z"
        fill="#c83e2b"
        stroke="#1a1714"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="30" r="4.5" fill="#1a1714" />
      <circle cx="39" cy="30" r="4.5" fill="#1a1714" />
      <path d="M 30 39 L 32 35 L 34 39 Z" fill="#1a1714" />
      <line x1="27" y1="45" x2="27" y2="52" stroke="#1a1714" strokeWidth="2.5" />
      <line x1="32" y1="45" x2="32" y2="52" stroke="#1a1714" strokeWidth="2.5" />
      <line x1="37" y1="45" x2="37" y2="52" stroke="#1a1714" strokeWidth="2.5" />
    </svg>
  );
}

function DistractorIcon({ className = 'w-14 h-14' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Fetta di limone */}
      <circle cx="24" cy="34" r="14" fill="#eab308" stroke="#1a1714" strokeWidth="2.8" />
      <circle cx="24" cy="34" r="10" fill="#fef08a" stroke="#1a1714" strokeWidth="1.5" />
      <line x1="24" y1="24" x2="24" y2="44" stroke="#1a1714" strokeWidth="1.4" />
      <line x1="14" y1="34" x2="34" y2="34" stroke="#1a1714" strokeWidth="1.4" />
      {/* Tappo a corona */}
      <circle cx="44" cy="24" r="11" fill="#b08968" stroke="#1a1714" strokeWidth="2.8" strokeDasharray="4 2" />
      <circle cx="44" cy="24" r="6" fill="#ebe0c5" stroke="#1a1714" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * Genera proceduralmente il contenuto segreto del pacco:
 * saldo netto intero tra -10 cl e +15 cl (~33% negativo [-10..-1], ~67% [0..+15]),
 * con 30–45 oggetti totali tra Boccali (+1) e Teschi (-1) più i distrattori (0 cl).
 */
function generateMysteryCrate() {
  const isNegative = Math.random() < 0.33;
  const netCl = isNegative
    ? -(Math.floor(Math.random() * 10) + 1) // -10 .. -1
    : Math.floor(Math.random() * 16); // 0 .. +15

  // Totale oggetti utili (Boccali + Teschi) tra 30 e 45, con stessa parità di netCl
  let totalCount = 30 + Math.floor(Math.random() * 16); // 30..45
  if (Math.abs(totalCount - netCl) % 2 !== 0) {
    totalCount = totalCount < 45 ? totalCount + 1 : totalCount - 1;
  }

  const positives = (totalCount + netCl) / 2;
  const negatives = (totalCount - netCl) / 2;
  const distractors = 14 + Math.floor(Math.random() * 6); // 14..19

  const items = [];
  for (let i = 0; i < positives; i += 1) {
    items.push({ kind: 'beer' });
  }
  for (let i = 0; i < negatives; i += 1) {
    items.push({ kind: 'skull' });
  }
  const distractorTypes = ['lemon', 'cap', 'coaster'];
  for (let i = 0; i < distractors; i += 1) {
    items.push({ kind: distractorTypes[i % distractorTypes.length] });
  }

  // Shuffle Fisher-Yates
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  return {
    netCl,
    positives,
    negatives,
    distractors,
    items,
  };
}

function drawCanvasItem(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.angle);
  const s = item.size;

  if (item.kind === 'beer') {
    // Boccale pieno (+1 cl)
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-s * 0.45, -s * 0.4, s * 0.78, s * 0.88, 5);
    ctx.fill();
    ctx.stroke();

    // Manico
    ctx.beginPath();
    ctx.arc(s * 0.36, 0, s * 0.24, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Schiuma
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(-s * 0.26, -s * 0.42, s * 0.22, 0, Math.PI * 2);
    ctx.arc(0, -s * 0.46, s * 0.24, 0, Math.PI * 2);
    ctx.arc(s * 0.2, -s * 0.4, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'skull') {
    // Teschio / Bicchiere rotto (-1 cl)
    ctx.fillStyle = '#c83e2b';
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(-s * 0.26, s * 0.15, s * 0.52, s * 0.32);
    ctx.strokeRect(-s * 0.26, s * 0.15, s * 0.52, s * 0.32);

    ctx.fillStyle = '#1a1714';
    ctx.beginPath();
    ctx.arc(-s * 0.17, -s * 0.1, s * 0.12, 0, Math.PI * 2);
    ctx.arc(s * 0.17, -s * 0.1, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'lemon') {
    // Distrattore: fetta di limone (0 cl)
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'cap') {
    // Distrattore: tappo (0 cl)
    ctx.fillStyle = '#b08968';
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ebe0c5';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Distrattore: sottobicchiere (0 cl)
    ctx.fillStyle = '#ebe0c5';
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7c5a37';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-s * 0.28, -s * 0.28, s * 0.56, s * 0.56);
  }

  ctx.restore();
}

export default function ChiOffreDiPiu({
  teams = [],
  onCompleteDirectPoints,
}) {
  const [stage, setStage] = useState('legend'); // 'legend' | 'chaos' | 'auction' | 'opened'
  const [crate, setCrate] = useState(() => generateMysteryCrate());
  const [timeLeftMs, setTimeLeftMs] = useState(ANIMATION_DURATION_MS);
  const [selectedWinnerId, setSelectedWinnerId] = useState(''); // teamId | 'discard'

  const canvasRef = useRef(null);

  const startChaos = () => {
    const freshCrate = generateMysteryCrate();
    setCrate(freshCrate);
    setTimeLeftMs(ANIMATION_DURATION_MS);
    setStage('chaos');
  };

  // Animazione Canvas procedurale caotica di 18 secondi
  useEffect(() => {
    if (stage !== 'chaos') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // Prepara ogni singolo oggetto con tempo di spawn distribuito nei primi 14.5s
    // così tutti gli oggetti del pacco compaiono, sfrecciano e rimbalzano entro i 18s!
    const total = crate.items.length;
    const particles = crate.items.map((item, idx) => {
      const spawnMs = (idx / total) * (ANIMATION_DURATION_MS - 3600) + Math.random() * 450;
      const fromSide = idx % 3; // 0: sinistra, 1: destra, 2: alto
      let x = Math.random() * (W - 90) + 45;
      let y = -40;
      let vx = (Math.random() - 0.5) * 440;
      let vy = 160 + Math.random() * 230;

      if (fromSide === 0) {
        x = -35;
        y = 60 + Math.random() * (H - 120);
        vx = 250 + Math.random() * 260;
        vy = (Math.random() - 0.5) * 280;
      } else if (fromSide === 1) {
        x = W + 35;
        y = 60 + Math.random() * (H - 120);
        vx = -(250 + Math.random() * 260);
        vy = (Math.random() - 0.5) * 280;
      }

      return {
        kind: item.kind,
        spawnMs,
        lifeMs: 2600 + Math.random() * 1400,
        x,
        y,
        vx,
        vy,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 6.5,
        size: 46 + Math.random() * 10,
        bouncesLeft: 1 + (idx % 2),
      };
    });

    let rafId = null;
    const startTs = performance.now();
    let prevTs = startTs;

    const frame = (now) => {
      const elapsed = now - startTs;
      const dt = Math.min(0.05, (now - prevTs) / 1000);
      prevTs = now;

      const remaining = Math.max(0, ANIMATION_DURATION_MS - elapsed);
      setTimeLeftMs(remaining);

      // Sfondo lavagna pub pulito
      ctx.fillStyle = '#111915';
      ctx.fillRect(0, 0, W, H);

      // Griglia sottile da lavagna
      ctx.strokeStyle = 'rgba(212, 197, 163, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Aggiorna e disegna gli oggetti attivi
      particles.forEach((p) => {
        if (elapsed < p.spawnMs || elapsed > p.spawnMs + p.lifeMs) return;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt; // leggera gravità
        p.angle += p.vAngle * dt;

        // Rimbalzo sui bordi
        if (p.bouncesLeft > 0) {
          if (p.y > H - 30 && p.vy > 0) {
            p.y = H - 30;
            p.vy = -Math.abs(p.vy) * 0.82;
            p.bouncesLeft -= 1;
          } else if (p.y < 30 && p.vy < 0) {
            p.y = 30;
            p.vy = Math.abs(p.vy) * 0.85;
            p.bouncesLeft -= 1;
          }
          if (p.x < 30 && p.vx < 0) {
            p.x = 30;
            p.vx = Math.abs(p.vx);
            p.bouncesLeft -= 1;
          } else if (p.x > W - 30 && p.vx > 0) {
            p.x = W - 30;
            p.vx = -Math.abs(p.vx);
            p.bouncesLeft -= 1;
          }
        }

        drawCanvasItem(ctx, p);
      });

      if (elapsed >= ANIMATION_DURATION_MS) {
        setStage('auction');
        return;
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stage, crate]);

  const winningTeam = teams.find((t) => t.id === selectedWinnerId) || null;

  const handleConfirmDirect = () => {
    const deltas = {};
    if (winningTeam) {
      deltas[winningTeam.id] = crate.netCl;
    }
    const summary = winningTeam
      ? `Chi Offre di Più: ${winningTeam.name} ha aperto il pacco (${crate.netCl >= 0 ? `+${crate.netCl}` : crate.netCl} cl)`
      : `Chi Offre di Più: pacco scartato (valeva ${crate.netCl >= 0 ? `+${crate.netCl}` : crate.netCl} cl)`;

    onCompleteDirectPoints(deltas, summary);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
            <Gavel className="w-3.5 h-3.5" />
            INTERMEZZO &bull; CHI OFFRE DI PIÙ
          </span>
          <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#d97706] px-3 py-1 rounded">
            PUNTI DIRETTI IN PINTA
          </span>
        </div>

        {/* FASE 1: LEGENDA & COUNTDOWN */}
        {stage === 'legend' && (
          <div>
            <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] mb-2">
              Occhi Aperti sul Pacco Misterioso!
            </h2>
            <p className="text-sm sm:text-base text-[#1a1714]/80 max-w-2xl mx-auto mb-6">
              Per <strong>18 secondi</strong> vedrete volare sullo schermo tutto ciò che finisce dentro il pacco. Tenete il conto a mente: poi si va all&apos;asta al rialzo!
            </p>

            {/* Legenda delle 3 icone */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 flex flex-col items-center">
                <BeerMugIcon className="w-16 h-16 mb-2" />
                <div className="font-pub-title font-black text-xl text-[#1a1714]">Boccale Pieno</div>
                <div className="font-pub-mono font-bold text-2xl text-[#2f6f46] mt-1">+1 cl</div>
              </div>

              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 flex flex-col items-center">
                <SkullBrokenIcon className="w-16 h-16 mb-2" />
                <div className="font-pub-title font-black text-xl text-[#1a1714]">Teschio / Rotto</div>
                <div className="font-pub-mono font-bold text-2xl text-[#c83e2b] mt-1">-1 cl</div>
              </div>

              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 flex flex-col items-center">
                <DistractorIcon className="w-16 h-16 mb-2" />
                <div className="font-pub-title font-black text-xl text-[#1a1714]">Distrattori</div>
                <div className="font-pub-mono font-bold text-2xl text-[#7c5a37] mt-1">0 cl</div>
                <div className="text-[11px] text-[#1a1714]/70">Limone, tappo, sottobicchiere</div>
              </div>
            </div>

            {/* Avviso negativo */}
            <div className="mb-6 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-5 py-3 inline-flex items-center gap-2.5 shadow-print-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span className="font-pub-label text-lg sm:text-xl uppercase font-bold">
                Attenzione: il pacco può anche essere IN NEGATIVO!
              </span>
            </div>

            <div>
              <button
                type="button"
                onClick={startChaos}
                className="btn-print px-10 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-3xl font-bold inline-flex items-center gap-3"
              >
                <Play className="w-8 h-8 fill-current" />
                AVVIA ANIMAZIONE (18s)
              </button>
            </div>
          </div>
        )}

        {/* FASE 2: ANIMAZIONE CAOTICA 18s */}
        {stage === 'chaos' && (
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="font-pub-label text-xl uppercase font-bold text-[#1a1714]">
                Conta bene cosa entra nel pacco!
              </span>
              <span className="font-pub-mono font-bold text-2xl px-4 py-1 rounded-lg bg-[#1a1714] text-[#d97706]">
                {(timeLeftMs / 1000).toFixed(1)}s
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-[#ebe0c5] border-2 border-[#1a1714] overflow-hidden mb-4">
              <div
                className="h-full bg-[#c83e2b] transition-all duration-100"
                style={{ width: `${(timeLeftMs / ANIMATION_DURATION_MS) * 100}%` }}
              />
            </div>

            <div className="rounded-2xl overflow-hidden border-[3px] border-[#1a1714] shadow-print-sm bg-[#111915]">
              <canvas
                ref={canvasRef}
                width={920}
                height={440}
                className="w-full h-auto block"
              />
            </div>
          </div>
        )}

        {/* FASE 3: ASTA AL RIALZO DAL VIVO */}
        {stage === 'auction' && (
          <div className="max-w-3xl mx-auto">
            <div className="w-24 h-24 mx-auto rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-4">
              <Package className="w-12 h-12" />
            </div>

            <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-tight mb-2">
              ASTA AL RIALZO DAL VIVO!
            </h2>
            <p className="font-pub-label text-xl uppercase text-[#7c5a37] mb-4">
              Offrite shot / sorsi al tavolo per aggiudicarvi il Pacco Misterioso
            </p>

            <div className="rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-5 py-3 mb-6 shadow-print-sm">
              <p className="font-pub-label text-lg sm:text-xl uppercase font-bold">
                ⚠️ La squadra vincitrice DEVE BERE quanto offerto prima di aprire!
              </p>
            </div>

            {/* Scelta vincitore asta */}
            <div className="text-left mb-6">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714]/75 mb-2.5">
                Seleziona chi si aggiudica il pacco:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teams.map((t) => {
                  const selected = selectedWinnerId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedWinnerId(t.id)}
                      className={`p-4 rounded-xl border-[3px] text-left flex items-center justify-between transition ${
                        selected
                          ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                          : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/70 hover:bg-[#e1d1ae]'
                      }`}
                    >
                      <span className="font-pub-title font-black text-xl">{t.name}</span>
                      <span
                        className="w-4 h-4 rounded-full border-2 border-[#f3e9d2]"
                        style={{ backgroundColor: t.color }}
                      />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedWinnerId('discard')}
                  className={`sm:col-span-2 p-3.5 rounded-xl border-2 font-pub-mono text-sm font-bold uppercase transition ${
                    selectedWinnerId === 'discard'
                      ? 'bg-[#7c5a37] text-[#f3e9d2] border-[#1a1714]'
                      : 'bg-[#ebe0c5] text-[#1a1714] border-dashed border-[#1a1714]/60'
                  }`}
                >
                  Nessuno offre / Pacco scartato (vediamo comunque cosa c&apos;era dentro!)
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedWinnerId}
              onClick={() => {
                if (crate.netCl < 0) playBuzzer();
                else playReveal();
                setStage('opened');
              }}
              className="btn-print px-10 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] disabled:opacity-45 text-[#1a1714] text-3xl font-bold inline-flex items-center gap-3"
            >
              <Package className="w-8 h-8" />
              APRI IL PACCO!
            </button>
          </div>
        )}

        {/* FASE 4: APERTURA E CONTEGGIO ESATTO */}
        {stage === 'opened' && (
          <div className="max-w-2xl mx-auto py-2">
            <div className="mb-4">
              {crate.netCl < 0 ? (
                <span className="vintage-stamp bg-[#c83e2b] text-[#f3e9d2] px-5 py-1.5 text-xl sm:text-2xl">
                  <XCircle className="w-6 h-6" />
                  FREGATURA! {crate.netCl} cl
                </span>
              ) : (
                <span className="vintage-stamp bg-[#2f6f46] text-[#f3e9d2] px-5 py-1.5 text-xl sm:text-2xl">
                  <CheckCircle2 className="w-6 h-6" />
                  AFFARE FATTO! +{crate.netCl} cl
                </span>
              )}
            </div>

            <h2 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] mb-5">
              Contenuto del Pacco
            </h2>

            {/* Scontrino conteggio esatto */}
            <div className="grid grid-cols-3 gap-3 mb-5 font-pub-mono">
              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4">
                <div className="text-xs font-bold uppercase text-[#1a1714]/70">Boccali (+1)</div>
                <div className="text-3xl sm:text-4xl font-bold text-[#2f6f46] mt-1">
                  {crate.positives}
                </div>
              </div>
              <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4">
                <div className="text-xs font-bold uppercase text-[#1a1714]/70">Teschi (-1)</div>
                <div className="text-3xl sm:text-4xl font-bold text-[#c83e2b] mt-1">
                  {crate.negatives}
                </div>
              </div>
              <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] border-2 border-[#1a1714] p-4">
                <div className="text-xs font-bold uppercase text-[#d4c5a3]">Valore Finale</div>
                <div
                  className={`text-3xl sm:text-4xl font-bold mt-1 ${
                    crate.netCl >= 0 ? 'text-[#d97706]' : 'text-[#c83e2b]'
                  }`}
                >
                  {crate.netCl >= 0 ? `+${crate.netCl}` : crate.netCl} cl
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/40 p-4 mb-6 text-base font-bold text-[#1a1714]">
              {winningTeam ? (
                <>
                  Assegnazione diretta a{' '}
                  <span style={{ color: winningTeam.color }}>{winningTeam.name}</span>:{' '}
                  <span className="font-pub-mono">
                    {crate.netCl >= 0 ? `+${crate.netCl} cl` : `${crate.netCl} cl`}
                  </span>{' '}
                  (minimo 0 cl).
                </>
              ) : (
                <>Nessuna squadra ha comprato il pacco: nessun cl modificato!</>
              )}
            </div>

            <button
              type="button"
              onClick={handleConfirmDirect}
              className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5"
            >
              <CheckCircle2 className="w-6 h-6" />
              CONFERMA E AGGIORNA PINTA
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
