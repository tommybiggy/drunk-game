import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Smartphone,
  Users,
  ExternalLink,
  Link2,
  Copy,
  Check,
  ArrowLeft,
  UserPlus,
  Trash2,
  Bot,
  X,
} from 'lucide-react';
import { TEAM_COLOR_PALETTE, DEFAULT_TEAMS } from '../../config/gameRules';
import { normalizeTeams, normalizePlayers } from '../../utils/roomUtils';

/**
 * Schermata unificata "1. COLLEGA DISPOSITIVI & SQUADRE"
 * Gestisce QR Code, URL base, numero/nomi/colori squadre, spostamento/rimozione
 * giocatori e aggiunta/rimozione squadre manichino sulla stessa stanza persistente.
 */
export default function Lobby({
  room,
  onTeamsChange,
  onAddDummyTeam,
  onRemoveDummyTeams,
  onMovePlayer,
  onRemovePlayer,
  onDoneReturnHome,
}) {
  const defaultBaseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  const [baseQrUrl, setBaseQrUrl] = useState(defaultBaseUrl);
  const [copied, setCopied] = useState(false);

  const normalizedTeams = normalizeTeams(room);
  const allPlayers = normalizePlayers(room);
  const realPlayersCount = allPlayers.filter((p) => !p.isDummy).length;
  const dummyTeamsCount = normalizedTeams.filter((t) => t.isDummy).length;

  const [localTeams, setLocalTeams] = useState(normalizedTeams);

  useEffect(() => {
    const incoming = normalizeTeams(room);
    setLocalTeams(incoming);
  }, [
    room?.code,
    normalizedTeams.map((t) => `${t.id}:${t.name}:${t.color}:${t.isDummy}`).join('|'),
  ]);

  const cleanBase = baseQrUrl.trim().replace(/\?.*$/, '');
  const joinUrl = `${cleanBase}?room=${room.code}`;

  const handleTeamCountChange = (count) => {
    const next = [];
    for (let i = 0; i < count; i += 1) {
      const existing = localTeams[i];
      if (existing) {
        next.push(existing);
      } else {
        const fallback = DEFAULT_TEAMS[i];
        next.push({
          id: `team_${i + 1}_${Date.now().toString(36).slice(-3)}`,
          name: fallback.name,
          color: fallback.color,
          order: i,
          score: 0,
          isDummy: false,
        });
      }
    }
    setLocalTeams(next);
    onTeamsChange(next);
  };

  const handleTeamNameChange = (idx, value) => {
    setLocalTeams((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, name: value } : t))
    );
  };

  const commitTeamChanges = (teamsToSave = localTeams) => {
    const sanitized = teamsToSave.map((t, i) => ({
      ...t,
      name: t.name.trim() || DEFAULT_TEAMS[i]?.name || `Squadra ${i + 1}`,
    }));
    setLocalTeams(sanitized);
    onTeamsChange(sanitized);
  };

  const handleTeamColorChange = (idx, hex) => {
    const next = localTeams.map((t, i) => (i === idx ? { ...t, color: hex } : t));
    setLocalTeams(next);
    onTeamsChange(next);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col px-5 py-6 lg:px-10 lg:py-7 max-w-[1640px] mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b-2 border-[#d4c5a3]/30">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#d97706] border-[3px] border-[#1a1714] shadow-print-sm flex items-center justify-center">
            <Smartphone className="w-8 h-8 text-[#1a1714]" strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-pub-title font-black text-3xl sm:text-5xl text-[#f3e9d2] leading-none">
                Collega Dispositivi &amp; Squadre
              </h1>
              <span className="vintage-stamp text-[#2f6f46] bg-[#f3e9d2] px-2.5 py-0.5 text-xs">
                STANZA {room.code}
              </span>
            </div>
            <p className="text-sm text-[#d4c5a3] mt-1">
              Collega i telefoni una volta sola: resteranno dentro sia in Modalità Prova sia nella Partita Vera!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            commitTeamChanges();
            onDoneReturnHome();
          }}
          className="btn-print px-6 py-3 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          FATTO — TORNA ALLA HOME
        </button>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-start">
        {/* Sinistra (7 col): Gestione Squadre, Giocatori e Manichini */}
        <div className="lg:col-span-7 space-y-5">
          <section className="board-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-pub-title font-bold text-2xl sm:text-3xl text-[#f3e9d2] flex items-center gap-2.5">
                <Users className="w-6 h-6 text-[#d97706]" />
                Squadre ({realPlayersCount} telefoni reali)
              </h2>

              <div className="flex items-center gap-1.5 bg-[#111915] p-1 rounded-lg border-2 border-[#d4c5a3]/40">
                {[2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleTeamCountChange(num)}
                    className={`px-3.5 py-1.5 rounded font-pub-label text-sm font-bold uppercase transition ${
                      localTeams.length === num
                        ? 'bg-[#d97706] text-[#1a1714] border border-[#1a1714]'
                        : 'text-[#d4c5a3] hover:text-[#f3e9d2]'
                    }`}
                  >
                    {num} Squadre
                  </button>
                ))}
              </div>
            </div>

            {/* Barra Manichini */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-4 border-b border-[#d4c5a3]/25">
              <button
                type="button"
                disabled={localTeams.length >= 4}
                onClick={onAddDummyTeam}
                className="btn-print px-4 py-2 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] disabled:opacity-45 text-[#1a1714] text-sm font-bold inline-flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4 text-[#c83e2b]" />
                {localTeams.length >= 4
                  ? 'Max 4 Squadre Raggiunto'
                  : '+ Aggiungi Squadra Manichino'}
              </button>

              {dummyTeamsCount > 0 && (
                <button
                  type="button"
                  onClick={onRemoveDummyTeams}
                  className="btn-print px-4 py-2 rounded-lg bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-sm font-bold inline-flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Rimuovi Manichini ({dummyTeamsCount})
                </button>
              )}
            </div>

            {/* Card Squadre con spostamento/rimozione giocatori */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {localTeams.map((team, idx) => {
                const members = allPlayers.filter((p) => p.teamId === team.id);
                return (
                  <div
                    key={team.id}
                    className="paper-card-soft rounded-xl p-4"
                    style={{ borderLeftWidth: '8px', borderLeftColor: team.color }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <input
                        type="text"
                        value={team.name}
                        maxLength={24}
                        onChange={(e) => handleTeamNameChange(idx, e.target.value)}
                        onBlur={() => commitTeamChanges()}
                        className="w-full bg-transparent font-pub-title font-black text-xl text-[#1a1714] border-b-2 border-[#1a1714]/25 focus:border-[#c83e2b] focus:outline-none pb-0.5"
                      />
                      {team.isDummy && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1a1714] text-[#d97706] font-pub-mono text-[10px] font-bold shrink-0">
                          <Bot className="w-3 h-3" />
                          BOT
                        </span>
                      )}
                    </div>

                    {/* Swatch colori */}
                    <div className="flex items-center gap-2 mb-3.5">
                      {TEAM_COLOR_PALETTE.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleTeamColorChange(idx, c.hex)}
                          className={`w-5 h-5 rounded-full border-2 border-[#1a1714] transition-transform ${
                            team.color === c.hex
                              ? 'scale-125 ring-2 ring-[#1a1714] ring-offset-1 ring-offset-[#ebe0c5]'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                    </div>

                    {/* Giocatori con spostamento e rimozione */}
                    <div className="min-h-[60px] rounded-lg bg-[#f3e9d2] border-2 border-dashed border-[#1a1714]/30 p-2.5 space-y-2">
                      {members.length === 0 ? (
                        <p className="font-pub-mono text-[11px] text-[#1a1714]/55 italic">
                          In attesa di giocatori via QR...
                        </p>
                      ) : (
                        members.map((player) => (
                          <div
                            key={player.id}
                            className="flex items-center justify-between gap-2 bg-white border border-[#1a1714]/35 rounded-lg px-2.5 py-1.5"
                          >
                            <span className="font-pub-mono text-xs font-bold text-[#1a1714] truncate">
                              {player.nickname}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              {localTeams.length > 1 && (
                                <select
                                  value={player.teamId}
                                  onChange={(e) => onMovePlayer(player.id, e.target.value)}
                                  className="text-[10px] font-pub-mono bg-[#ebe0c5] border border-[#1a1714]/40 rounded px-1.5 py-0.5 text-[#1a1714]"
                                  title="Sposta in un'altra squadra"
                                >
                                  {localTeams.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      → {opt.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemovePlayer(player.id)}
                                className="p-1 rounded hover:bg-[#c83e2b] hover:text-[#f3e9d2] text-[#c83e2b] transition"
                                title="Rimuovi giocatore"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Destra (5 col): Sottobicchiere QR Gigante */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="paper-card coaster-frame rounded-2xl p-6 text-center">
            <div className="font-pub-mono text-xs font-bold uppercase tracking-[0.22em] text-[#7c5a37] mb-1">
              Codice Stanza Condivisa
            </div>
            <div className="font-pub-mono font-bold text-6xl sm:text-7xl tracking-[0.18em] text-[#1a1714] leading-none mb-5">
              {room.code}
            </div>

            <div className="inline-block p-4 rounded-xl bg-white border-[3px] border-[#1a1714] shadow-print-ink mb-4">
              <QRCodeSVG
                value={joinUrl}
                size={224}
                bgColor="#ffffff"
                fgColor="#1a1714"
                level="M"
              />
            </div>

            <p className="text-sm font-semibold text-[#1a1714]/80 mb-4">
              Inquadra il QR con gli smartphone per entrare in squadra
            </p>

            {/* URL base QR modificabile */}
            <div className="text-left bg-[#ebe0c5] rounded-xl p-3 border-2 border-dashed border-[#1a1714]/35 mb-3.5">
              <label className="flex items-center gap-1.5 font-pub-mono text-[11px] font-bold uppercase text-[#1a1714]/75 mb-1.5">
                <Link2 className="w-3.5 h-3.5" />
                URL base QR (modificabile per LAN / GitHub Pages)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={baseQrUrl}
                  onChange={(e) => setBaseQrUrl(e.target.value)}
                  className="w-full bg-white border-2 border-[#1a1714] rounded-lg px-2.5 py-2 font-pub-mono text-xs text-[#1a1714] focus:outline-none focus:border-[#d97706]"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="btn-print p-2 rounded-lg bg-[#f3e9d2] text-[#1a1714] shrink-0"
                  title="Copia link stanza"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2f6f46]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-1.5 font-pub-mono text-[10px] text-[#1a1714]/65 truncate">
                {joinUrl}
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.open(joinUrl, '_blank', 'noopener,noreferrer')}
              className="w-full btn-print px-4 py-3 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4 text-[#d97706]" />
              Apri Player Test in nuova scheda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
