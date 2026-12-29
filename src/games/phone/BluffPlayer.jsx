import React, { useState, useEffect } from 'react';
import {
  EyeOff,
  CheckCircle2,
  Clock,
  Vote,
  Trophy,
  MessageSquare,
  Flame,
  GlassWater,
} from 'lucide-react';
import { submitGameAction, submitGameActionIfEmpty } from '../../firebase/roomService';
import { getBluffCardById } from '../../data/bluffStarterCards';

export default function BluffPlayer({ room, roomCode, session, teams = [] }) {
  const gs = room?.gameState;
  const actions = room?.gameActions || {};

  const [nowTick, setNowTick] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  const myTeam = teams.find((t) => t.id === session.teamId);

  const isMyTeamTurn = gs?.activeTeamId === session.teamId;
  // Modalità 1 telefono per squadra: qualsiasi telefono della squadra di turno si sblocca
  const isNarrator = isMyTeamTurn;

  const turnId = gs?.turnId || '';

  useEffect(() => {
    if (gs?.stage !== 'describing' && gs?.stage !== 'voting') return undefined;
    const id = setInterval(() => setNowTick(Date.now()), 250);
    return () => clearInterval(id);
  }, [gs?.stage, turnId]);

  const secondsLeft = gs?.timerEndsAt
    ? Math.max(0, Math.ceil((gs.timerEndsAt - nowTick) / 1000))
    : 0;

  // =========================================================================
  // ATTESA AVVIO DA PARTE DELL'HOST
  // =========================================================================
  if (!gs || gs.gameId !== 'bluff-bancone' || gs.stage === 'setup') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <EyeOff className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Bluff da Bancone
          </h1>
          <p className="text-sm font-semibold text-[#1a1714]/75">
            In attesa che l&apos;Host mescoli il mazzo dei meme sul proiettore...
          </p>
        </div>
      </div>
    );
  }

  const card = getBluffCardById(gs.cardId);

  // =========================================================================
  // STEP 1: SEGRETO SUL TELEFONO DEL NARRATORE
  // =========================================================================
  if (gs.stage === 'secret_choice') {
    if (!isNarrator) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 max-w-md mx-auto">
          <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center">
            <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-2">
              GIRO {gs.roundNum}/{gs.roundsTotal}
            </div>
            <EyeOff className="w-14 h-14 text-[#d97706] mx-auto mb-3" />
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight mb-2">
              {gs.activePlayerName} sta scegliendo...
            </h2>
            <p className="text-sm font-semibold text-[#1a1714]/75">
              Sta guardando in segreto il suo meme su <strong>{gs.activeTeamName}</strong>.
              {isMyTeamTurn
                ? ' Tifa per il tuo compagno e mantieni una faccia di pietra!'
                : ' Preparati ad ascoltarlo e a capire se dice il vero o bluffa!'}
            </p>
          </div>
        </div>
      );
    }

    const handleChooseMode = async (mode) => {
      if (submitting || !turnId) return;
      setSubmitting(true);
      try {
        await submitGameAction(roomCode, `bluff_choice_${turnId}`, {
          mode,
          by: session.nickname,
          playerId: session.playerId,
          timestamp: Date.now(),
        });
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col justify-between p-4 max-w-md mx-auto gap-3">
        <div className="paper-card rounded-2xl p-4 text-center">
          <div className="rounded-xl bg-[#1a1714] text-[#fbbf24] px-3 py-1.5 font-pub-mono text-xs font-bold uppercase mb-2">
            📱 Passa il telefono a: <span className="text-[#f3e9d2] text-sm">{gs.activePlayerName || session.nickname}</span>
          </div>
          <div className="font-pub-mono text-[11px] font-bold uppercase text-[#c83e2b] mb-1">
            SEGRETO &bull; NON MOSTRARE LO SCHERMO!
          </div>
          <h1 className="font-pub-title font-black text-2xl text-[#1a1714] leading-tight">
            Ecco il tuo meme, {gs.activePlayerName || session.nickname}!
          </h1>

          {/* Immagine meme segreta */}
          <div className="mt-3 rounded-xl border-[3px] border-[#1a1714] overflow-hidden bg-[#111915]">
            {card ? (
              <img
                src={card.src}
                alt={card.title}
                className="w-full max-h-[280px] object-contain mx-auto"
              />
            ) : (
              <div className="p-8 font-pub-mono text-xs text-[#f3e9d2]">
                Caricamento meme...
              </div>
            )}
          </div>
        </div>

        {/* 2 Pulsanti Segreti Chiari */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleChooseMode('truth')}
            className="btn-print w-full py-4 px-4 rounded-2xl bg-[#2f6f46] hover:bg-[#245736] text-[#f3e9d2] text-lg font-bold text-center disabled:opacity-50"
          >
            ✅ USO QUESTA IMMAGINE (DICO LA VERITÀ)
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleChooseMode('bluff')}
            className="btn-print w-full py-4 px-4 rounded-2xl bg-[#c83e2b] hover:bg-[#a93221] text-[#f3e9d2] text-lg font-bold text-center disabled:opacity-50"
          >
            😈 LA SCARTO E BLUFFO (ME LA INVENTO)
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: RACCONTO DAL VIVO (30s)
  // =========================================================================
  if (gs.stage === 'describing') {
    if (isNarrator) {
      const isBluffing = gs.narratorMode === 'bluff';

      return (
        <div className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto gap-3">
          <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
            <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-3">
              <span>📱 {gs.activePlayerName || session.nickname} RACCONTA!</span>
              <span className="px-2.5 py-0.5 rounded bg-[#1a1714] text-[#fbbf24]">
                {secondsLeft}s
              </span>
            </div>

            {isBluffing ? (
              <div className="rounded-2xl bg-[#c83e2b] text-[#f3e9d2] border-[4px] border-[#1a1714] shadow-print p-6 my-2">
                <Flame className="w-14 h-14 text-[#fbbf24] mx-auto mb-3" />
                <div className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-3 py-1 text-xs mb-3">
                  IMMAGINE SCARTATA!
                </div>
                <h2 className="font-pub-title font-black text-2xl sm:text-3xl leading-snug">
                  STAI BLUFFANDO &mdash; INVENTA UN&apos;IMMAGINE ASSURDA E DESCRIVILA CON FACCIA
                  SERIA!
                </h2>
              </div>
            ) : (
              <div>
                <div className="vintage-stamp bg-[#f3e9d2] text-[#2f6f46] px-3 py-0.5 text-xs mb-3">
                  ✅ STAI DICENDO LA VERITÀ
                </div>
                <div className="rounded-xl border-[3px] border-[#1a1714] overflow-hidden bg-[#111915] mb-3">
                  {card && (
                    <img
                      src={card.src}
                      alt={card.title}
                      className="w-full max-h-[280px] object-contain mx-auto"
                    />
                  )}
                </div>
                <p className="text-xs font-bold text-[#1a1714]/80">
                  Descrivi i dettagli più assurdi senza farti ridere addosso!
                </p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-4 max-w-md mx-auto">
        <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#1a1714] text-[#fbbf24] font-pub-mono font-bold text-2xl mb-3">
            <Clock className="w-5 h-5" />
            {secondsLeft}s
          </div>
          <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-tight mb-2">
            Ascolta {gs.activePlayerName}!
          </h2>
          <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 text-sm font-bold text-[#1a1714] inline-flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#c83e2b] shrink-0" />
            {isMyTeamTurn
              ? 'Il tuo compagno sta raccontando: reggigli il gioco!'
              : 'Ascolta bene e fagli 1 domanda per smascherarlo! Tra poco si vota.'}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 3: VOTO DELLE ALTRE SQUADRE (15s — 1 VOTO PER SQUADRA)
  // =========================================================================
  if (gs.stage === 'voting') {
    if (isMyTeamTurn) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 max-w-md mx-auto">
          <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center">
            <Vote className="w-12 h-12 text-[#d97706] mx-auto mb-3" />
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
              Le altre squadre stanno votando!
            </h2>
            <p className="text-sm font-semibold text-[#1a1714]/75 mb-4">
              Faccia seria: tra poco scopriremo quante squadre avete fregato!
            </p>
            <span className="font-pub-mono font-bold text-2xl px-4 py-1.5 rounded-xl bg-[#1a1714] text-[#fbbf24]">
              {secondsLeft}s
            </span>
          </div>
        </div>
      );
    }

    const voteActionKey = `bluff_vote_${turnId}_${session.teamId}`;
    const teamVote = actions[voteActionKey];

    const handleCastVote = async (voteValue) => {
      if (teamVote || submitting || !turnId) return;
      setSubmitting(true);
      try {
        await submitGameActionIfEmpty(roomCode, voteActionKey, {
          vote: voteValue,
          by: session.nickname,
          playerId: session.playerId,
          teamId: session.teamId,
          timestamp: Date.now(),
        });
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col justify-between p-4 max-w-md mx-auto gap-4">
        <div className="paper-card rounded-2xl p-4 text-center">
          <div className="flex items-center justify-between font-pub-mono text-xs font-bold text-[#7c5a37] mb-1">
            <span>VOTO SQUADRA: {myTeam?.name}</span>
            <span className="px-2 py-0.5 rounded bg-[#1a1714] text-[#fbbf24]">
              {secondsLeft}s
            </span>
          </div>
          <h1 className="font-pub-title font-black text-2xl text-[#1a1714]">
            {gs.activePlayerName} ha detto il VERO o ha BLUFFATO?
          </h1>
          <p className="text-xs font-semibold text-[#1a1714]/70 mt-1">
            Il primo compagno che clicca blocca il voto della squadra!
          </p>
        </div>

        {teamVote ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full paper-card coaster-frame rounded-2xl p-6 text-center">
              <CheckCircle2 className="w-14 h-14 text-[#2f6f46] mx-auto mb-3" />
              <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                Voto bloccato da {teamVote.by}!
              </div>
              <div className="mt-3">
                <span
                  className={`vintage-stamp px-5 py-1.5 text-2xl bg-[#f3e9d2] ${
                    teamVote.vote === 'truth' ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
                  }`}
                >
                  {teamVote.vote === 'truth' ? '✅ VERO!' : '😈 BLUFF!'}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/75 mt-4">
                Occhi sul proiettore per il Gran Reveal!
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center gap-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCastVote('truth')}
              className="btn-print flex-1 min-h-[150px] rounded-3xl bg-[#2f6f46] hover:bg-[#245736] text-[#f3e9d2] border-[4px] border-[#1a1714] p-5 flex flex-col items-center justify-center text-center"
            >
              <span className="font-pub-label font-bold text-4xl uppercase">✅ VERO</span>
              <span className="font-pub-mono text-xs font-bold mt-2 opacity-90">
                (CE L&apos;HA DAVVERO!)
              </span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCastVote('bluff')}
              className="btn-print flex-1 min-h-[150px] rounded-3xl bg-[#c83e2b] hover:bg-[#a93221] text-[#f3e9d2] border-[4px] border-[#1a1714] p-5 flex flex-col items-center justify-center text-center"
            >
              <span className="font-pub-label font-bold text-4xl uppercase">😈 BLUFF</span>
              <span className="font-pub-mono text-xs font-bold mt-2 opacity-90">
                (SE LA STA INVENTANDO!)
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STEP 4A/4B & REVIEW: ATTESA REVEAL / RISULTATO TURNO / CLASSIFICA
  // =========================================================================
  const rev = gs.revealSummary;

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto gap-4">
      <div className="paper-card coaster-frame rounded-2xl p-5 text-center">
        {gs.stage === 'votes_locked' ? (
          <>
            <span className="vintage-stamp text-[#d97706] bg-[#f3e9d2] px-3 py-0.5 text-xs mb-2">
              VOTI BLOCCATI!
            </span>
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714] mt-1">
              Occhi sul Proiettore!
            </h2>
            <p className="text-sm font-semibold text-[#1a1714]/75 mt-2">
              L&apos;Host sta per svelare la verità su <strong>{gs.activePlayerName}</strong>...
            </p>
          </>
        ) : rev ? (
          <>
            <span
              className={`vintage-stamp px-4 py-1 text-lg bg-[#f3e9d2] ${
                rev.narratorChoice === 'truth' ? 'text-[#2f6f46]' : 'text-[#c83e2b]'
              }`}
            >
              {rev.narratorChoice === 'truth' ? '✅ ERA TUTTO VERO!' : '😈 ERA UN BLUFF!'}
            </span>

            {rev.caughtByEveryone && (
              <div className="mt-3 rounded-xl bg-[#c83e2b] text-[#f3e9d2] px-3 py-2 font-pub-mono text-xs font-bold inline-flex items-center gap-1.5">
                <GlassWater className="w-4 h-4 text-[#fbbf24] shrink-0" />
                {rev.narratorName} sgamato da tutti: ½ shot / 1 sorso!
              </div>
            )}

            <p className="text-xs font-semibold text-[#1a1714]/80 mt-3">
              Guarda il meme completo e i punti del round sul proiettore!
            </p>
          </>
        ) : (
          <>
            <h2 className="font-pub-title font-black text-3xl text-[#1a1714]">
              Fine Bluff da Bancone!
            </h2>
            <p className="text-sm text-[#1a1714]/75 mt-1">
              Guarda il podio finale sul proiettore.
            </p>
          </>
        )}
      </div>

      {Array.isArray(gs.scoreboard) && (
        <div className="board-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 font-pub-title font-bold text-lg text-[#f3e9d2] mb-2.5">
            <Trophy className="w-4 h-4 text-[#d97706]" />
            Classifica Bluff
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
