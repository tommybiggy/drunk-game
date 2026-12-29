import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  EyeOff,
  Target,
  Trophy,
  Sparkles,
  GlassWater,
  MessageSquare,
} from 'lucide-react';
import { submitGameAction } from '../../firebase/roomService';
import WavelengthDial from './WavelengthDial';

const THROTTLE_MS = 80;

export default function LunghezzaOndaPlayer({ room, roomCode, session, teams = [] }) {
  const gs = room?.gameState;

  const [localClue, setLocalClue] = useState('');
  const [localNeedle, setLocalNeedle] = useState(90);
  const [submitting, setSubmitting] = useState(false);

  const lastTurnIdRef = useRef('');
  const seqRef = useRef(0);
  const throttleTimerRef = useRef(null);
  const latestAngleRef = useRef(90);

  const myTeam = teams.find((t) => t.id === session.teamId);
  const isMyTeamTurn = gs?.activeTeamId === session.teamId;
  const turnId = gs?.turnId || '';

  // Reset stato locale a ogni nuovo turno
  useEffect(() => {
    if (turnId && turnId !== lastTurnIdRef.current) {
      lastTurnIdRef.current = turnId;
      setLocalClue('');
      setLocalNeedle(90);
      latestAngleRef.current = 90;
      setSubmitting(false);
    }
  }, [turnId]);

  // Allinea lancetta con il server quando non stiamo trascinando o per gli spettatori
  useEffect(() => {
    if (typeof gs?.needleAngle === 'number' && !throttleTimerRef.current) {
      setLocalNeedle(gs.needleAngle);
      latestAngleRef.current = gs.needleAngle;
    }
  }, [gs?.needleAngle, gs?.stage]);

  useEffect(() => {
    return () => {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
    };
  }, []);

  if (!gs || gs.gameId !== 'lunghezza-onda' || gs.stage === 'setup') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <Radio className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Lunghezza d&apos;Onda
          </h1>
          <p className="text-sm font-semibold text-[#1a1714]/75">
            In attesa che il barista sintonizzi il quadrante sul proiettore...
          </p>
        </div>
      </div>
    );
  }

  // Invio throttled ~80ms della lancetta su Firebase
  const pushNeedleToFirebase = (angle) => {
    if (!turnId) return;
    seqRef.current += 1;
    submitGameAction(roomCode, `wl_needle_${turnId}`, {
      angle,
      seq: seqRef.current,
      timestamp: Date.now(),
    });
  };

  const handleNeedleChange = (angle) => {
    setLocalNeedle(angle);
    latestAngleRef.current = angle;
    if (!throttleTimerRef.current) {
      throttleTimerRef.current = setTimeout(() => {
        throttleTimerRef.current = null;
        pushNeedleToFirebase(latestAngleRef.current);
      }, THROTTLE_MS);
    }
  };

  const handleNeedleCommit = (angle) => {
    setLocalNeedle(angle);
    latestAngleRef.current = angle;
    if (throttleTimerRef.current) {
      clearTimeout(throttleTimerRef.current);
      throttleTimerRef.current = null;
    }
    pushNeedleToFirebase(angle);
  };

  const handleHideTargetAndGiveClue = async () => {
    if (!turnId || submitting) return;
    setSubmitting(true);
    try {
      await submitGameAction(roomCode, `wl_ready_${turnId}`, {
        clue: localClue.trim(),
        by: session.nickname,
        timestamp: Date.now(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLockAndReveal = async () => {
    if (!turnId || submitting) return;
    setSubmitting(true);
    try {
      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }
      await submitGameAction(roomCode, `wl_lock_${turnId}`, {
        angle: latestAngleRef.current,
        by: session.nickname,
        timestamp: Date.now(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // STEP 1 — MEDIUM GUARDA IL BERSAGLIO SEGRETO (SQUADRA DI TURNO)
  // =========================================================================
  if (isMyTeamTurn && gs.stage === 'medium_peek') {
    return (
      <div className="min-h-screen flex flex-col justify-between p-3.5 max-w-md mx-auto gap-3">
        <div className="paper-card rounded-2xl p-4 text-center">
          <div className="rounded-xl bg-[#1a1714] text-[#fbbf24] px-3 py-1.5 font-pub-mono text-xs font-bold uppercase mb-2">
            📱 Passa il telefono a:{' '}
            <span className="text-[#f3e9d2] text-sm">{gs.activePlayerName}</span>
          </div>

          <div className="font-pub-mono text-[11px] font-bold uppercase text-[#c83e2b] mb-2">
            SEGRETO &bull; SOLO IL MEDIUM PUÒ GUARDARE!
          </div>

          <WavelengthDial
            leftLabel={gs.leftLabel}
            rightLabel={gs.rightLabel}
            targetAngle={gs.targetAngle}
            needleAngle={90}
            shutterOpen={true}
            showNeedle={false}
            interactive={false}
            compact={true}
          />
        </div>

        <div className="paper-card-soft rounded-2xl p-3.5 space-y-2.5">
          <input
            type="text"
            maxLength={40}
            value={localClue}
            onChange={(e) => setLocalClue(e.target.value)}
            placeholder="Scrivi indizio (opzionale, o dillo a voce)..."
            className="w-full bg-white border-2 border-[#1a1714] rounded-xl px-3 py-2.5 font-pub-mono text-xs font-bold text-[#1a1714] focus:outline-none focus:border-[#d97706]"
          />

          <button
            type="button"
            disabled={submitting}
            onClick={handleHideTargetAndGiveClue}
            className="btn-print w-full py-4 px-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-lg font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <EyeOff className="w-5 h-5 shrink-0" />
            🙈 NASCONDI BERSAGLIO &amp; DAI L&apos;INDIZIO
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2 — REGOLAZIONE LANCETTA (SQUADRA DI TURNO)
  // =========================================================================
  if (isMyTeamTurn && gs.stage === 'dialing') {
    return (
      <div className="min-h-screen flex flex-col justify-between p-3.5 max-w-md mx-auto gap-3">
        <div className="paper-card rounded-2xl p-4 text-center">
          <div className="flex items-center justify-between font-pub-mono text-[11px] font-bold text-[#7c5a37] mb-1.5">
            <span>GIRO {gs.roundNum}/{gs.roundsTotal}</span>
            <span className="text-[#c83e2b] uppercase">{myTeam?.name}</span>
          </div>

          <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] px-3 py-2 mb-3 text-xs font-bold inline-flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#d97706] shrink-0" />
            {gs.clueText ? (
              <span>
                Indizio: <strong className="text-[#fbbf24]">&ldquo;{gs.clueText}&rdquo;</strong>
              </span>
            ) : (
              <span>Ascolta {gs.activePlayerName} e trascina la lancetta!</span>
            )}
          </div>

          <WavelengthDial
            leftLabel={gs.leftLabel}
            rightLabel={gs.rightLabel}
            targetAngle={gs.targetAngle}
            needleAngle={localNeedle}
            shutterOpen={false}
            showNeedle={true}
            interactive={true}
            compact={true}
            onChangeAngle={handleNeedleChange}
            onCommitAngle={handleNeedleCommit}
          />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleLockAndReveal}
          className="btn-print w-full py-4 px-4 rounded-2xl bg-[#c83e2b] hover:bg-[#ad3221] text-[#f3e9d2] text-xl font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Target className="w-6 h-6 text-[#fbbf24]" />
          🎯 BLOCCA LANCETTA E SVELA!
        </button>
      </div>
    );
  }

  // =========================================================================
  // VISTA SPETTATORE / SQUADRE AVVERSARIE / SVELAMENTO / FINE PROVA
  // =========================================================================
  const rev = gs.lastOutcome;
  const isRevealed = gs.stage === 'revealed';

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto gap-3.5">
      <div className="paper-card coaster-frame rounded-2xl p-4 text-center">
        <div className="flex items-center justify-between font-pub-mono text-[11px] font-bold text-[#7c5a37] mb-2">
          <span>LUNGHEZZA D&apos;ONDA</span>
          <span>
            GIRO {gs.roundNum}/{gs.roundsTotal}
          </span>
        </div>

        {gs.stage === 'review' ? (
          <div className="py-4">
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714]">
              Fine Lunghezza d&apos;Onda!
            </h2>
            <p className="text-sm text-[#1a1714]/75 mt-1">
              Guarda il podio finale sul proiettore!
            </p>
          </div>
        ) : (
          <>
            <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714] mb-1">
              Sta giocando{' '}
              <span style={{ color: gs.activeTeamColor }}>{gs.activeTeamName}</span> &bull; Medium:{' '}
              <strong>{gs.activePlayerName}</strong>
            </div>

            {isRevealed && rev && (
              <div className="my-2 flex flex-col items-center gap-1.5">
                <span
                  className={`vintage-stamp px-4 py-1 text-base bg-[#f3e9d2] ${
                    rev.points > 0 ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {rev.points > 0 ? `+${rev.points} PT — ${rev.label}` : `0 PT — ${rev.label}`}
                </span>
                {rev.points === 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#c83e2b] text-[#f3e9d2] px-3 py-1 font-pub-mono text-[11px] font-bold">
                    <GlassWater className="w-3.5 h-3.5 text-[#fbbf24]" />
                    Fuori onda! ½ shot / 1 sorso a {rev.mediumName}!
                  </span>
                )}
              </div>
            )}

            <WavelengthDial
              leftLabel={gs.leftLabel}
              rightLabel={gs.rightLabel}
              targetAngle={gs.targetAngle}
              needleAngle={localNeedle}
              shutterOpen={isRevealed}
              showNeedle={gs.stage !== 'medium_peek'}
              interactive={false}
              compact={true}
            />
          </>
        )}
      </div>

      {/* Classifica Parziale */}
      {Array.isArray(gs.scoreboard) && (
        <div className="board-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 font-pub-title font-bold text-lg text-[#f3e9d2] mb-2.5">
            <Trophy className="w-4 h-4 text-[#d97706]" />
            Classifica Lunghezza d&apos;Onda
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
