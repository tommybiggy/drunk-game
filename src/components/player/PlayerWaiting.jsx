import React from 'react';
import {
  Beer,
  Flame,
  Sparkles,
  Trophy,
  LogOut,
  Users,
  GlassWater,
  Radio,
} from 'lucide-react';
import { getPhaseFromProgress } from '../../config/gameRules';
import { normalizeTeams } from '../../utils/roomUtils';
import BeerPint from '../host/BeerPint';

export default function PlayerWaiting({ room, session, onLeave }) {
  const teams = normalizeTeams(room);
  const myTeam = teams.find((t) => t.id === session.teamId) || teams[0];
  const teammates = myTeam ? myTeam.players : [];

  const sortedByScore = [...teams].sort(
    (a, b) => Number(b.score || 0) - Number(a.score || 0)
  );
  const myRank = myTeam
    ? sortedByScore.findIndex((t) => t.id === myTeam.id) + 1
    : 1;
  const maxCl = sortedByScore[0] ? Number(sortedByScore[0].score || 0) : 0;
  const phase = getPhaseFromProgress(
    maxCl,
    room?.targetCl || 150,
    room?.isSandbox ? room.sandboxPhaseOverride : null
  );

  const teamPenalties = (room?.activePenalties || []).filter(
    (p) => myTeam && p.teamId === myTeam.id
  );
  const isWinner =
    room?.status === 'victory' && myTeam && room?.winnerTeamId === myTeam.id;

  return (
    <div className="min-h-screen flex flex-col px-4 py-5 max-w-md mx-auto">
      {/* Header mobile */}
      <header className="flex items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-[#d4c5a3]/30">
        <div className="flex items-center gap-2.5">
          <div
            className="w-11 h-11 rounded-xl border-2 border-[#1a1714] shadow-print-sm flex items-center justify-center text-[#1a1714]"
            style={{ backgroundColor: phase.accentHex }}
          >
            <Beer className="w-6 h-6" />
          </div>
          <div>
            <div className="font-pub-mono text-[11px] font-bold uppercase text-[#d4c5a3]">
              Stanza {room.code} {room.isSandbox ? '• PROVA' : ''}
            </div>
            <div className="font-pub-title font-bold text-[#f3e9d2] text-xl leading-tight">
              {session.nickname}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLeave}
          className="btn-print px-3.5 py-2.5 rounded-lg bg-[#f3e9d2] text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5"
          title="Cambia squadra o esci"
        >
          <LogOut className="w-4 h-4" />
          Esci
        </button>
      </header>

      {/* Fase Attuale */}
      <div className="mb-4 board-panel rounded-xl px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <div className="font-pub-mono text-[10px] uppercase text-[#d4c5a3]">
            Fase della Serata
          </div>
          <div className="font-pub-title font-bold text-base text-[#f3e9d2]">
            {phase.name}
          </div>
        </div>
        <span
          className="vintage-stamp px-2.5 py-0.5 text-[11px]"
          style={{
            backgroundColor: phase.stampBg,
            color: phase.stampInk,
          }}
        >
          {room.isSandbox ? `FASE ${phase.id}` : `ROUND #${room.roundCount || 0}`}
        </span>
      </div>

      {/* Alert Vittoria */}
      {room.status === 'victory' && (
        <div className="mb-4 paper-card coaster-frame rounded-2xl p-5 text-center">
          <Trophy
            className="w-10 h-10 mx-auto mb-2"
            style={{ color: isWinner ? '#d97706' : '#7c5a37' }}
          />
          <h2 className="font-pub-title font-black text-3xl text-[#1a1714] leading-none">
            {isWinner ? 'Avete Vinto!' : 'Partita Terminata'}
          </h2>
          <p className="text-sm text-[#1a1714]/80 mt-1.5 font-medium">
            {isWinner
              ? 'La vostra pinta è colma fino all’orlo!'
              : `Avete chiuso al ${myRank}° posto. Pronti per la rivincita!`}
          </p>
        </div>
      )}

      {/* Alert Penitenza attiva per la propria squadra */}
      {teamPenalties.length > 0 && (
        <div className="mb-4 paper-card rounded-2xl p-4 border-[#c83e2b]">
          {teamPenalties.map((pen) => {
            const isMe = pen.targetPlayerId === session.playerId;
            return (
              <div key={pen.id}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-2.5 py-0.5 text-[11px]">
                    <Flame className="w-3.5 h-3.5" />
                    {pen.severityLabel}
                  </span>
                  {isMe && (
                    <span className="font-pub-mono font-bold px-2.5 py-0.5 rounded bg-[#c83e2b] text-[#f3e9d2] text-xs uppercase">
                      TOCCA A TE!
                    </span>
                  )}
                </div>

                <div className="text-base font-bold text-[#1a1714] mb-3">
                  {pen.targetLabel}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center font-pub-mono">
                  <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] py-2.5 px-2">
                    <div className="text-[10px] uppercase text-[#d97706]">Shot</div>
                    <div className="text-2xl font-bold">{pen.shots}</div>
                  </div>
                  <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] py-2.5 px-2 border border-[#1a1714]">
                    <div className="text-[10px] uppercase text-[#d4c5a3] flex items-center justify-center gap-1">
                      <GlassWater className="w-3 h-3" />
                      Sorsi
                    </div>
                    <div className="text-2xl font-bold">{pen.sips}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Alert Evento del Barista attivo */}
      {room.activeEvent && (
        <div
          className="mb-4 paper-card rounded-2xl p-4"
          style={{ borderTopWidth: '8px', borderTopColor: room.activeEvent.accent || '#d97706' }}
        >
          <div className="flex items-center gap-1.5 font-pub-mono text-xs font-bold uppercase text-[#c83e2b] mb-1">
            <Sparkles className="w-4 h-4" />
            Evento del Barista
          </div>
          <div className="font-pub-title font-black text-2xl text-[#1a1714] leading-tight mb-1.5">
            {room.activeEvent.title}
          </div>
          <p className="text-xs text-[#1a1714]/85 leading-relaxed">
            {room.activeEvent.description}
          </p>
          {room.activeEvent.extraDetail && (
            <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#c83e2b] text-[#f3e9d2] text-center font-pub-mono font-bold text-sm">
              {room.activeEvent.extraDetail}
            </div>
          )}
        </div>
      )}

      {/* Pinta della propria squadra */}
      {myTeam && (
        <div className="mb-4">
          <BeerPint
            team={myTeam}
            players={teammates}
            targetCl={room.targetCl}
            isLeader={myRank === 1 && Number(myTeam.score || 0) > 0}
            rank={myRank}
            compact
          />
        </div>
      )}

      {/* Messaggio di Stato Live */}
      <div className="board-panel rounded-xl p-4 mb-4">
        <div className="flex items-center gap-2 font-pub-mono text-[11px] font-bold uppercase text-[#d97706] mb-1.5">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          Stato al Bancone (Live)
        </div>
        <p className="text-sm font-medium text-[#f3e9d2] leading-relaxed">
          {room.statusMessage || 'In attesa della prossima sfida sul proiettore...'}
        </p>
      </div>

      {/* Compagni di squadra */}
      {teammates.length > 0 && (
        <div className="board-panel rounded-xl p-3.5 mt-auto">
          <div className="flex items-center gap-1.5 font-pub-mono text-[11px] font-bold uppercase text-[#d4c5a3] mb-2">
            <Users className="w-3.5 h-3.5" />
            La tua squadra ({teammates.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {teammates.map((p) => (
              <span
                key={p.id}
                className={`px-2.5 py-1 rounded font-pub-mono text-xs font-bold border ${
                  p.id === session.playerId
                    ? 'bg-[#d97706] border-[#1a1714] text-[#1a1714]'
                    : 'bg-[#111915] border-[#d4c5a3]/40 text-[#f3e9d2]'
                }`}
              >
                {p.nickname}
                {p.id === session.playerId ? ' (Tu)' : ''}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
