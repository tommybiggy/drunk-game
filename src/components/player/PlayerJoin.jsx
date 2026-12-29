import React, { useState } from 'react';
import { Beer, Users, ArrowRight, AlertCircle } from 'lucide-react';
import { normalizeTeams } from '../../utils/roomUtils';

export default function PlayerJoin({ room, roomCode, onJoin, error }) {
  const [nickname, setNickname] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const teams = normalizeTeams(room);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const trimmed = nickname.trim();
    if (!trimmed) {
      setLocalError('Scrivi il tuo nickname prima di sederti al bancone!');
      return;
    }

    const chosenTeam = selectedTeamId || teams[0]?.id;
    if (!chosenTeam) {
      setLocalError('Seleziona una squadra.');
      return;
    }

    try {
      setSubmitting(true);
      await onJoin({ nickname: trimmed, teamId: chosenTeam });
    } catch (err) {
      setLocalError(err?.message || 'Impossibile entrare nella stanza.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5">
        <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6 text-center">
          <AlertCircle className="w-12 h-12 text-[#c83e2b] mx-auto mb-3" />
          <h1 className="font-pub-title font-black text-3xl text-[#1a1714] mb-2">
            Stanza {roomCode} non trovata
          </h1>
          <p className="text-sm text-[#1a1714]/80 leading-relaxed">
            Assicurati che il proiettore abbia aperto la stanza{' '}
            <strong className="font-pub-mono">{roomCode}</strong> e che Firebase sia configurato in{' '}
            <code className="font-pub-mono text-xs bg-[#1a1714] text-[#f3e9d2] px-1.5 py-0.5 rounded">
              src/firebase/config.js
            </code>{' '}
            se usi uno smartphone esterno.
          </p>
        </div>
      </div>
    );
  }

  const effectiveTeamId = selectedTeamId || teams[0]?.id || '';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-7">
      <div className="w-full max-w-md paper-card coaster-frame rounded-2xl p-6">
        {/* Header stile sottobicchiere mobile */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center mb-3">
            <Beer className="w-7 h-7 text-[#d97706]" strokeWidth={2.4} />
          </div>
          <div className="mb-2">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              STANZA {room.code} {room.isSandbox ? '• PROVA' : ''}
            </span>
          </div>
          <h1 className="font-pub-title font-black text-4xl text-[#1a1714] leading-none">
            Entra al Bancone
          </h1>
          <p className="text-sm text-[#1a1714]/75 mt-1">
            Scrivi il tuo nome e tocca la tua squadra
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nickname */}
          <div>
            <label
              htmlFor="player-nickname"
              className="block font-pub-mono text-xs font-bold uppercase tracking-wider text-[#1a1714]/80 mb-1.5"
            >
              Il tuo Nickname
            </label>
            <input
              id="player-nickname"
              type="text"
              maxLength={20}
              autoComplete="off"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Es. Marco, Giulia, DJ Spritz..."
              className="w-full rounded-xl bg-white border-[3px] border-[#1a1714] focus:border-[#d97706] px-4 py-3.5 text-lg font-bold text-[#1a1714] placeholder:text-[#1a1714]/35 focus:outline-none"
            />
          </div>

          {/* Scelta Squadra con tasti grandi per pollice */}
          <div>
            <div className="font-pub-mono text-xs font-bold uppercase tracking-wider text-[#1a1714]/80 mb-2">
              Scegli la Squadra
            </div>
            <div className="space-y-2.5">
              {teams.map((team) => {
                const count = team.players.length;
                const selected = effectiveTeamId === team.id;

                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => setSelectedTeamId(team.id)}
                    className={`w-full min-h-[56px] rounded-xl px-4 py-3.5 border-[3px] text-left flex items-center justify-between transition active:translate-x-[2px] active:translate-y-[2px] ${
                      selected
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                        : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/70 hover:bg-[#e3d4b2]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-5 h-5 rounded-full border-2 border-[#f3e9d2] shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="font-pub-title font-bold text-lg leading-tight">
                        {team.name}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-pub-mono text-xs font-bold px-2.5 py-1 rounded ${
                        selected
                          ? 'bg-[#d97706] text-[#1a1714]'
                          : 'bg-[#f3e9d2] text-[#1a1714] border border-[#1a1714]/40'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {(localError || error) && (
            <div className="rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] px-4 py-2.5 text-sm font-bold">
              {localError || error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[60px] btn-print py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] disabled:opacity-50 text-[#1a1714] text-2xl font-bold inline-flex items-center justify-center gap-2"
          >
            {submitting ? 'CONNESSIONE...' : 'SIEDITI AL BANCONE'}
            <ArrowRight className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
}
