import React, { useState, useEffect, useRef } from 'react';
import {
  PenTool,
  Undo2,
  Trash2,
  Clock,
  Zap,
  CheckCircle2,
  Eye,
  Trophy,
  AlertTriangle,
} from 'lucide-react';
import { submitGameAction, submitGameActionIfEmpty } from '../../firebase/roomService';
import {
  INK_COLORS,
  BRUSH_SIZES,
  SABOTAGE_LIST,
  renderStrokesToCanvas,
} from './scarabocchioShared';

const DRAW_CANVAS_W = 640;
const DRAW_CANVAS_H = 480;
const THROTTLE_MS = 100;

export default function ScarabocchioPlayer({ room, roomCode, session, teams = [] }) {
  const gs = room?.gameState;

  const [selectedColor, setSelectedColor] = useState(INK_COLORS[0].hex);
  const [selectedSize, setSelectedSize] = useState(BRUSH_SIZES[0].normWidth);
  const [strokes, setStrokes] = useState([]);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [sabSending, setSabSending] = useState(false);
  const [localSabSentForTurn, setLocalSabSentForTurn] = useState('');

  const canvasRef = useRef(null);
  const ghostCanvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const strokesRef = useRef([]);
  const throttleTimerRef = useRef(null);
  const seqRef = useRef(0);
  const lastTurnIdRef = useRef('');

  const myTeam = teams.find((t) => t.id === session.teamId);

  const isMyTeamDrawing = gs?.activeTeamId === session.teamId;
  // Modalità 1 telefono per squadra: qualsiasi telefono della squadra di turno si sblocca
  // mostrando "Passa il telefono a: [Nome Giocatore]"
  const isDrawer = isMyTeamDrawing;

  const turnId = gs?.turnId || '';

  // Reset tela quando cambia turno
  useEffect(() => {
    if (turnId && turnId !== lastTurnIdRef.current) {
      lastTurnIdRef.current = turnId;
      strokesRef.current = [];
      setStrokes([]);
      isDrawingRef.current = false;
      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }
      renderStrokesToCanvas(canvasRef.current, []);
      renderStrokesToCanvas(ghostCanvasRef.current, []);
    }
  }, [turnId]);

  // Pulizia timer unmount
  useEffect(() => {
    return () => {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
    };
  }, []);

  // Tick timer + cooldown sabotaggi
  useEffect(() => {
    if (gs?.stage !== 'drawing') return undefined;
    const id = setInterval(() => setNowTick(Date.now()), 200);
    return () => clearInterval(id);
  }, [gs?.stage, turnId]);

  const isSabotageLive = Boolean(
    gs?.activeSabotage && nowTick < (gs.activeSabotage.endsAt || 0)
  );
  const isDrunkOnDrawer =
    isSabotageLive && gs?.activeSabotage?.type === 'drunk';

  // Ridisegna canvas locale e ghost
  useEffect(() => {
    renderStrokesToCanvas(canvasRef.current, strokes);
    if (isDrunkOnDrawer && ghostCanvasRef.current) {
      renderStrokesToCanvas(ghostCanvasRef.current, strokes, { ghostAlpha: 0.45 });
    } else if (ghostCanvasRef.current) {
      const ctx = ghostCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, DRAW_CANVAS_W, DRAW_CANVAS_H);
    }
  }, [strokes, isDrunkOnDrawer]);

  // Invio leggero dei tratti normalizzati a Firebase (throttled ~100ms)
  const flushStrokesToFirebase = (targetTurnId, currentStrokes) => {
    if (!targetTurnId) return;
    seqRef.current += 1;
    submitGameAction(roomCode, `draw_${targetTurnId}`, {
      turnId: targetTurnId,
      seq: seqRef.current,
      strokes: currentStrokes.length > 0 ? currentStrokes : null,
    });
  };

  const scheduleSync = (targetTurnId) => {
    if (throttleTimerRef.current) return;
    throttleTimerRef.current = setTimeout(() => {
      throttleTimerRef.current = null;
      flushStrokesToFirebase(targetTurnId, strokesRef.current);
    }, THROTTLE_MS);
  };

  const getNormalizedPoint = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
  };

  const handlePointerDown = (e) => {
    if (!isDrawer || gs?.stage !== 'drawing') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    isDrawingRef.current = true;
    const newStroke = {
      id: `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      c: selectedColor,
      w: selectedSize,
      pts: [pt],
    };
    const next = [...strokesRef.current, newStroke];
    strokesRef.current = next;
    setStrokes(next);
    scheduleSync(turnId);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || !isDrawer || gs?.stage !== 'drawing') return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const currentList = strokesRef.current;
    if (currentList.length === 0) return;

    const lastStroke = currentList[currentList.length - 1];
    const prevPt = lastStroke.pts[lastStroke.pts.length - 1];
    if (prevPt) {
      const dist = Math.hypot(pt[0] - prevPt[0], pt[1] - prevPt[1]);
      if (dist < 0.0045) return; // Evita punti ridondanti per tenere leggero Firebase
    }

    const updatedStroke = {
      ...lastStroke,
      pts: [...lastStroke.pts, pt],
    };
    const next = [...currentList.slice(0, -1), updatedStroke];
    strokesRef.current = next;
    setStrokes(next);
    scheduleSync(turnId);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (throttleTimerRef.current) {
      clearTimeout(throttleTimerRef.current);
      throttleTimerRef.current = null;
    }
    flushStrokesToFirebase(turnId, strokesRef.current);
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    const next = strokesRef.current.slice(0, -1);
    strokesRef.current = next;
    setStrokes(next);
    flushStrokesToFirebase(turnId, next);
  };

  const handleClear = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = [];
    setStrokes([]);
    flushStrokesToFirebase(turnId, []);
  };

  // Invio sabotaggio da squadra avversaria (1 per turno)
  const handleSendSabotage = async (sabType) => {
    if (!turnId || gs?.stage !== 'drawing' || sabSending) return;
    if (nowTick < (gs.sabotageCooldownUntil || 0)) return;
    const usedList = Array.isArray(gs.usedSabotageTeams) ? gs.usedSabotageTeams : [];
    if (usedList.includes(session.teamId) || localSabSentForTurn === turnId) return;

    setSabSending(true);
    try {
      const actionKey = `sab_${turnId}_${session.teamId}`;
      const res = await submitGameActionIfEmpty(roomCode, actionKey, {
        type: sabType,
        teamId: session.teamId,
        teamName: myTeam?.name || 'Avversari',
        playerName: session.nickname,
        turnId,
        timestamp: Date.now(),
      });
      if (res.committed || res.value) {
        setLocalSabSentForTurn(turnId);
      }
    } finally {
      setSabSending(false);
    }
  };

  // =========================================================================
  // ATTESA AVVIO DA PARTE DELL'HOST
  // =========================================================================
  if (!gs || gs.gameId !== 'scarabocchio-tovagliolo' || gs.stage === 'setup') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <PenTool className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Scarabocchio sul Tovagliolo
          </h1>
          <p className="text-sm font-semibold text-[#1a1714]/75">
            In attesa che il barista prepari i tovaglioli sul proiettore...
          </p>
        </div>
      </div>
    );
  }

  const secondsLeft = gs.timerEndsAt
    ? Math.max(0, Math.ceil((gs.timerEndsAt - nowTick) / 1000))
    : 60;

  // =========================================================================
  // RIEPILOGO TURNO / FINE GIOCO
  // =========================================================================
  if (gs.stage === 'turn_result' || gs.stage === 'review') {
    return (
      <div className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto gap-4">
        <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs mb-2">
            {gs.stage === 'review' ? 'FINE PROVA' : `FINE TURNO • GIRO ${gs.roundNum}/${gs.roundsTotal}`}
          </span>

          {gs.lastTurnResult ? (
            <>
              <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mt-2">
                La frase era:
              </div>
              <h2 className="font-pub-title font-black text-2xl text-[#1a1714] mt-1 mb-2">
                &ldquo;{gs.lastTurnResult.secretWord}&rdquo;
              </h2>
              <div
                className={`inline-block font-pub-mono text-sm font-bold px-3 py-1 rounded-lg border-2 border-[#1a1714] ${
                  gs.lastTurnResult.guessed
                    ? 'bg-[#2f6f46] text-[#f3e9d2]'
                    : 'bg-[#c83e2b] text-[#f3e9d2]'
                }`}
              >
                {gs.lastTurnResult.guessed
                  ? `Indovinato! +${gs.lastTurnResult.gained} pt a ${gs.lastTurnResult.teamName}`
                  : 'Tempo scaduto / Saltato (0 pt)'}
              </div>
            </>
          ) : (
            <h2 className="font-pub-title font-black text-2xl text-[#1a1714] mt-2">
              Guarda il podio sul proiettore!
            </h2>
          )}
        </div>

        {Array.isArray(gs.scoreboard) && (
          <div className="board-panel rounded-2xl p-4">
            <div className="flex items-center gap-2 font-pub-title font-bold text-lg text-[#f3e9d2] mb-2.5">
              <Trophy className="w-4 h-4 text-[#d97706]" />
              Classifica Scarabocchio
            </div>
            <div className="space-y-1.5">
              {gs.scoreboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`rounded-lg px-3 py-2 border-2 flex items-center justify-between ${
                    row.id === session.teamId
                      ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                      : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                  }`}
                >
                  <span className="font-bold text-sm">
                    {idx + 1}° {row.name}
                  </span>
                  <span className="font-pub-mono font-bold text-sm text-[#d97706]">
                    {row.points} pt
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VISTA DISEGNATORE (PAROLA SEGRETA + TOVAGLIOLO TOUCH + STRUMENTI)
  // =========================================================================
  if (isDrawer) {
    const isReadyOnly = gs.stage === 'ready_turn';

    return (
      <div className="min-h-screen flex flex-col px-3 py-3 max-w-md mx-auto gap-2.5 select-none">
        {/* Header Parola Segreta */}
        <div className="paper-card rounded-2xl p-3 text-center">
          <div className="flex items-center justify-between font-pub-mono text-[11px] font-bold text-[#7c5a37] mb-1">
            <span>📱 Passa il telefono a: <strong className="text-[#c83e2b]">{gs.activePlayerName || session.nickname}</strong></span>
            <span
              className={`px-2 py-0.5 rounded font-bold ${
                secondsLeft <= 10 && !isReadyOnly
                  ? 'bg-[#c83e2b] text-[#f3e9d2]'
                  : 'bg-[#1a1714] text-[#fbbf24]'
              }`}
            >
              {isReadyOnly ? 'PRONTO' : `${secondsLeft}s`}
            </span>
          </div>
          <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] px-3 py-2 border-2 border-[#d97706]">
            <div className="font-pub-mono text-[10px] uppercase tracking-widest text-[#d97706]">
              PAROLA SEGRETA (NON FARLA VEDERE!)
            </div>
            <div className="font-pub-title font-black text-xl leading-snug mt-0.5">
              {gs.secretWord}
            </div>
          </div>
        </div>

        {/* Avviso Sabotaggio Vista Sbronza sul telefono del disegnatore */}
        {isDrunkOnDrawer && (
          <div className="rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-3 py-2 text-center font-pub-mono text-xs font-bold flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#fbbf24] shrink-0" />
            🍺 VISTA SBRONZA DA {gs.activeSabotage.byTeamName}!
          </div>
        )}

        {/* Tela Tovagliolo Touch */}
        <div className="pub-napkin rounded-2xl border-[3px] border-[#1a1714] shadow-print p-2 relative overflow-hidden">
          <div
            className={`relative w-full aspect-[4/3] border-2 border-dashed border-[#b08968]/80 rounded-xl overflow-hidden bg-[#fbf5e6] ${
              isDrunkOnDrawer ? 'drunk-sway-main' : ''
            }`}
          >
            <canvas
              ref={canvasRef}
              width={DRAW_CANVAS_W}
              height={DRAW_CANVAS_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ touchAction: 'none' }}
              className="w-full h-full block cursor-crosshair"
            />
            {isDrunkOnDrawer && (
              <canvas
                ref={ghostCanvasRef}
                width={DRAW_CANVAS_W}
                height={DRAW_CANVAS_H}
                className="w-full h-full block absolute inset-0 pointer-events-none drunk-sway-ghost"
              />
            )}

            {isReadyOnly && (
              <div className="absolute inset-0 bg-[#1a1714]/75 flex flex-col items-center justify-center p-4 text-center text-[#f3e9d2]">
                <Clock className="w-10 h-10 text-[#d97706] mb-2" />
                <div className="font-pub-title font-black text-2xl">
                  Leggi la frase sopra!
                </div>
                <p className="font-pub-mono text-xs text-[#d4c5a3] mt-1">
                  La tela si sblocca appena l&apos;Host fa partire i 60 secondi.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Barra Strumenti da Bar: 4 Inchiostri, 2 Spessori, Annulla, Pulisci */}
        <div className="board-panel rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* 4 Colori Inchiostro */}
            <div className="flex items-center gap-2">
              {INK_COLORS.map((ink) => {
                const active = selectedColor === ink.hex;
                return (
                  <button
                    key={ink.id}
                    type="button"
                    onClick={() => setSelectedColor(ink.hex)}
                    title={ink.label}
                    aria-label={ink.label}
                    className={`w-10 h-10 rounded-full border-[3px] transition-transform ${
                      active
                        ? 'border-[#fbbf24] scale-110'
                        : 'border-[#f3e9d2]/60'
                    }`}
                    style={{ backgroundColor: ink.hex }}
                  />
                );
              })}
            </div>

            {/* 2 Spessori */}
            <div className="flex items-center gap-1.5 bg-[#111915] p-1 rounded-xl border border-[#d4c5a3]/40">
              {BRUSH_SIZES.map((sz) => {
                const active = selectedSize === sz.normWidth;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setSelectedSize(sz.normWidth)}
                    className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 font-pub-mono text-[11px] font-bold ${
                      active
                        ? 'bg-[#d97706] text-[#1a1714]'
                        : 'text-[#d4c5a3]'
                    }`}
                  >
                    <span
                      className="rounded-full bg-current inline-block"
                      style={{ width: sz.previewPx, height: sz.previewPx }}
                    />
                    {sz.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Annulla & Pulisci */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokes.length === 0 || isReadyOnly}
              className="btn-print py-2.5 rounded-xl bg-[#f3e9d2] text-[#1a1714] text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Undo2 className="w-4 h-4" />
              ANNULLA TRATTO
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={strokes.length === 0 || isReadyOnly}
              className="btn-print py-2.5 rounded-xl bg-[#c83e2b] text-[#f3e9d2] text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Trash2 className="w-4 h-4" />
              PULISCI / GOMMA
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA COMPAGNI DI SQUADRA DEL DISEGNATORE (DEVONO INDOVINARE!)
  // =========================================================================
  if (isMyTeamDrawing) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 max-w-md mx-auto">
        <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center">
          <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-2">
            GIRO {gs.roundNum}/{gs.roundsTotal} &bull; LA TUA SQUADRA DISEGNA!
          </div>

          <Eye className="w-14 h-14 text-[#d97706] mx-auto mb-3" />

          <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight mb-2">
            Occhi sul Proiettore!
          </h2>
          <p className="text-sm font-semibold text-[#1a1714]/80 mb-5">
            <strong>{gs.activePlayerName}</strong> sta disegnando per{' '}
            <strong>{myTeam?.name}</strong>. Urla a voce alta cosa vedi sul tovagliolo prima che
            scada il tempo!
          </p>

          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1a1714] text-[#fbbf24] font-pub-mono font-bold text-3xl">
            <Clock className="w-6 h-6" />
            {gs.stage === 'ready_turn' ? 'PRONTI...' : `${secondsLeft}s`}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA SQUADRE AVVERSARIE — TIMBRI SABOTAGGIO LIVE (1 PER TURNO)
  // =========================================================================
  const usedList = Array.isArray(gs.usedSabotageTeams) ? gs.usedSabotageTeams : [];
  const teamAlreadyUsed =
    usedList.includes(session.teamId) || localSabSentForTurn === turnId;
  const cooldownRemSec = gs.sabotageCooldownUntil
    ? Math.max(0, Math.ceil((gs.sabotageCooldownUntil - nowTick) / 1000))
    : 0;
  const canSabotageNow =
    gs.stage === 'drawing' && !teamAlreadyUsed && cooldownRemSec === 0 && !sabSending;

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto gap-4">
      <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
        <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-2">
          <span>SABOTA {gs.activeTeamName}</span>
          <span>{gs.stage === 'ready_turn' ? 'ATTESA' : `${secondsLeft}s`}</span>
        </div>

        <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs mb-2">
          <Zap className="w-3.5 h-3.5" />
          SABOTAGGI DAL BANCONE
        </span>

        <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight mt-1">
          Disturba {gs.activePlayerName}!
        </h2>

        <p className="text-xs font-semibold text-[#1a1714]/75 mt-1 mb-4">
          Ogni squadra avversaria ha <strong>1 solo sabotaggio</strong> in questo turno. Scegli il
          momento perfetto!
        </p>

        {teamAlreadyUsed ? (
          <div className="rounded-xl bg-[#2f6f46] text-[#f3e9d2] border-2 border-[#1a1714] p-4">
            <CheckCircle2 className="w-9 h-9 mx-auto mb-1.5" />
            <div className="font-pub-label font-bold text-xl uppercase">
              SABOTAGGIO LANCIATO!
            </div>
            <p className="font-pub-mono text-xs opacity-90 mt-1">
              La tua squadra ha già giocato la sua carta in questo turno. Goditi il caos sul
              proiettore!
            </p>
          </div>
        ) : gs.stage === 'ready_turn' ? (
          <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 font-pub-mono text-xs font-bold text-[#7c5a37]">
            I timbri sabotaggio si attivano appena parte il timer da 60 secondi!
          </div>
        ) : (
          <div className="space-y-3">
            {cooldownRemSec > 0 && (
              <div className="rounded-xl bg-[#1a1714] text-[#fbbf24] px-3 py-2 font-pub-mono text-xs font-bold">
                {isSabotageLive
                  ? `${gs.activeSabotage.emoji} Sabotaggio attivo! Attendi ${cooldownRemSec}s...`
                  : `Cooldown sabotaggi: pronto tra ${cooldownRemSec}s...`}
              </div>
            )}

            {SABOTAGE_LIST.map((sab) => (
              <button
                key={sab.id}
                type="button"
                disabled={!canSabotageNow}
                onClick={() => handleSendSabotage(sab.id)}
                className="btn-print w-full p-4 rounded-xl bg-[#ebe0c5] hover:bg-[#d97706]/25 disabled:opacity-45 text-left flex items-center justify-between gap-3"
                style={{ borderLeftWidth: '8px', borderLeftColor: sab.color }}
              >
                <div>
                  <div className="font-pub-label font-bold text-xl uppercase text-[#1a1714] leading-tight">
                    {sab.emoji} {sab.name}
                  </div>
                  <div className="text-xs font-semibold text-[#1a1714]/75 mt-0.5">
                    {sab.short}
                  </div>
                </div>
                <span
                  className="vintage-stamp px-2.5 py-1 text-[11px] bg-[#f3e9d2] shrink-0"
                  style={{ color: sab.color }}
                >
                  LANCIA
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
