import React, { useState } from 'react';
import { Crosshair, Shield, Sparkles, Trophy, Clock } from 'lucide-react';
import { submitGameAction } from '../../firebase/roomService';

export default function FreccettePlayer({ room, roomCode, session, teams = [] }) {
  const [sentStepId, setSentStepId] = useState('');
  const gs = room?.gameState;

  if (!gs || gs.gameId !== 'freccette-palloncini') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <Crosshair className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Freccette con Palloncini
          </h1>
          <p className="text-sm font-semibold text-[#1a1714]/75">
            In attesa che l&apos;Host avvii il tabellone sul proiettore...
          </p>
        </div>
      </div>
    );
  }

  const myTeam = teams.find((t) => t.id === session.teamId);
  const myTeamRealPlayers = (myTeam?.players || []).filter((p) => !p.isDummy);

  // È il mio turno se: sono il giocatore estratto OPPURE è il turno della mia squadra con 1 solo telefono collegato
  const isMyTurn =
    gs.activeTeamId === session.teamId &&
    (gs.activePlayerId === session.playerId ||
      !gs.activePlayerId ||
      myTeamRealPlayers.length <= 1);

  const isAiming = gs.stage === 'aim_x' || gs.stage === 'aim_y';
  const alreadySent = Boolean(gs.turnStepId && sentStepId === gs.turnStepId);

  const handleStopTap = async () => {
    if (!isMyTurn || !isAiming || !gs.turnStepId || alreadySent) return;
    const stepId = gs.turnStepId;
    const axis = gs.axis;
    setSentStepId(stepId);
    await submitGameAction(roomCode, `dart_stop_${stepId}`, {
      turnStepId: stepId,
      axis,
      playerId: session.playerId,
      nickname: session.nickname,
      timestamp: Date.now(),
    });
  };

  // =========================================================================
  // CONTROLLER GIGANTE QUANDO È IL TURNO DEL GIOCATORE
  // =========================================================================
  if (isMyTurn && isAiming) {
    const isAxisX = gs.stage === 'aim_x';

    return (
      <div className="min-h-screen flex flex-col justify-between p-4 max-w-md mx-auto">
        <div className="paper-card rounded-2xl p-4 text-center">
          <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-1">
            <span>GIRO {gs.roundNum}/{gs.roundsTotal}</span>
            <span>TOCCA A TE!</span>
          </div>
          <h1 className="font-pub-title font-black text-2xl text-[#1a1714]">
            {session.nickname} &bull; {myTeam?.name}
          </h1>
          <p className="text-xs font-semibold text-[#1a1714]/75 mt-1">
            Guarda il proiettore e schiaccia al momento giusto!
          </p>
        </div>

        {/* Pulsante gigante da pub */}
        <button
          type="button"
          disabled={alreadySent}
          onClick={handleStopTap}
          className={`my-5 flex-1 min-h-[300px] w-full rounded-3xl border-[4px] border-[#1a1714] shadow-print-lg active:translate-x-[3px] active:translate-y-[3px] active:shadow-print-sm transition flex flex-col items-center justify-center p-6 text-center disabled:opacity-60 ${
            isAxisX
              ? 'bg-[#d97706] text-[#1a1714]'
              : 'bg-[#c83e2b] text-[#f3e9d2]'
          }`}
        >
          <Crosshair className="w-16 h-16 mb-4" strokeWidth={2.5} />
          <span className="font-pub-label font-bold text-4xl sm:text-5xl uppercase tracking-wider leading-tight">
            {alreadySent
              ? 'INVIATO!'
              : isAxisX
                ? 'FERMA LINEA VERTICALE (X)'
                : 'FERMA LINEA ORIZZONTALE — TIRA!'}
          </span>
          <span className="font-pub-mono text-xs font-bold uppercase mt-4 px-3 py-1 rounded bg-[#1a1714] text-[#f3e9d2]">
            {isAxisX ? 'STEP 1 DI 2' : 'STEP 2 DI 2 — LANCIO'}
          </span>
        </button>

        <div className="text-center font-pub-mono text-xs text-[#d4c5a3]">
          Non distogliere gli occhi dal bersaglio sul proiettore!
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCHERMATA ATTESA / SPETTATORE (NON È IL SUO TURNO)
  // =========================================================================
  return (
    <div className="min-h-screen flex flex-col px-4 py-5 max-w-md mx-auto gap-4">
      <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
        <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-3">
          <span>FRECCETTE</span>
          <span>GIRO {gs.roundNum}/{gs.roundsTotal}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 font-pub-mono text-xs font-bold uppercase px-3 py-1 rounded bg-[#1a1714] text-[#d97706] mb-2">
          <Clock className="w-3.5 h-3.5" />
          Al tiro sul proiettore
        </div>
        <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight">
          {gs.activePlayerName || gs.activeTeamName}
        </h2>
        <div
          className="font-pub-label font-bold text-lg uppercase"
          style={{ color: gs.activeTeamColor }}
        >
          {gs.activeTeamName}
        </div>
      </div>

      {/* Ultimo tiro / palloncino */}
      {gs.lastOutcome && (
        <div className="paper-card-soft rounded-2xl p-4 text-center">
          <div className="font-pub-mono text-[11px] font-bold uppercase text-[#7c5a37] mb-1">
            Ultimo Lancio ({gs.lastOutcome.throwerName})
          </div>
          <div className="font-pub-title font-black text-2xl text-[#1a1714]">
            {gs.lastOutcome.dartLabel}{' '}
            <span className="font-pub-mono text-[#2f6f46]">
              +{gs.lastOutcome.totalGained} pt
            </span>
          </div>
          {gs.lastOutcome.balloonEffect && (
            <div className="mt-2 rounded-lg bg-[#1a1714] text-[#f3e9d2] px-3 py-2 text-xs font-bold inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
              {gs.lastOutcome.balloonEffect.label}
            </div>
          )}
        </div>
      )}

      {/* Classifica Live */}
      {Array.isArray(gs.scoreboard) && (
        <div className="board-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 font-pub-title font-bold text-xl text-[#f3e9d2] mb-3">
            <Trophy className="w-5 h-5 text-[#d97706]" />
            Classifica Freccette
          </div>
          <div className="space-y-2">
            {gs.scoreboard.map((row, idx) => (
              <div
                key={row.id}
                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 ${
                  row.id === session.teamId
                    ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                    : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-pub-mono text-xs font-bold opacity-70">
                    {idx + 1}°
                  </span>
                  <span className="font-bold text-sm">{row.name}</span>
                  {row.shields > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#2f6f46] text-[#f3e9d2] font-pub-mono text-[10px]">
                      <Shield className="w-3 h-3" />
                      {row.shields}
                    </span>
                  )}
                </div>
                <span className="font-pub-mono font-bold text-base text-[#d97706]">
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
