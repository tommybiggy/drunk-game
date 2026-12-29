import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Smartphone,
  ExternalLink,
  Copy,
  Check,
  Link2,
  UserPlus,
  Trash2,
  Bot,
  Plus,
} from 'lucide-react';
import { normalizeTeams, normalizePlayers } from '../../utils/roomUtils';

/**
 * Modale Non Distruttivo "Dispositivi / QR" apribile in qualsiasi momento durante
 * MainBarHub, SandboxHub o mentre è in corso una prova:
 * NON interrompe il gioco, NON azzera le pinte e NON resetta la sfida attiva!
 */
export default function DevicesModal({
  room,
  onClose,
  onMovePlayer,
  onRemovePlayer,
  onQuickAddPlayer,
  onAddDummyTeam,
  onRemoveDummyTeams,
}) {
  const defaultBaseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  const [baseQrUrl, setBaseQrUrl] = useState(defaultBaseUrl);
  const [copied, setCopied] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualTeamId, setManualTeamId] = useState('');

  if (!room) return null;

  const teams = normalizeTeams(room);
  const players = normalizePlayers(room);
  const realCount = players.filter((p) => !p.isDummy).length;
  const dummyTeamsCount = teams.filter((t) => t.isDummy).length;

  const cleanBase = baseQrUrl.trim().replace(/\?.*$/, '');
  const joinUrl = `${cleanBase}?room=${room.code}`;
  const effectiveManualTeam = manualTeamId || teams[0]?.id || '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    const trimmed = manualName.trim();
    if (!trimmed || !effectiveManualTeam) return;
    await onQuickAddPlayer({ nickname: trimmed, teamId: effectiveManualTeam });
    setManualName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0d0b]/92 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-5xl paper-card coaster-frame rounded-2xl p-5 sm:p-7 my-auto relative">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b-2 border-dashed border-[#1a1714]/25">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#d97706] border-2 border-[#1a1714] flex items-center justify-center text-[#1a1714]">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-pub-title font-black text-2xl sm:text-3xl text-[#1a1714] leading-none">
                Dispositivi &amp; QR Code (Stanza {room.code})
              </h2>
              <p className="font-pub-mono text-xs text-[#7c5a37] mt-0.5">
                {realCount} telefoni reali connessi &bull; Gestione live senza interrompere il gioco
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-print px-4 py-2 rounded-lg bg-[#1a1714] text-[#f3e9d2] text-sm font-bold inline-flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            Chiudi e Continua
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* QR & Link Rapido (5 col) */}
          <div className="lg:col-span-5 rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 text-center">
            <div className="font-pub-mono font-bold text-4xl tracking-[0.16em] text-[#1a1714] mb-3">
              {room.code}
            </div>
            <div className="inline-block p-3 rounded-xl bg-white border-[3px] border-[#1a1714] shadow-print-ink mb-3">
              <QRCodeSVG value={joinUrl} size={184} bgColor="#ffffff" fgColor="#1a1714" />
            </div>
            <p className="text-xs font-semibold text-[#1a1714]/80 mb-3">
              I ritardatari possono entrare anche a partita o prova già avviata!
            </p>

            <div className="text-left mb-3">
              <label className="flex items-center gap-1 font-pub-mono text-[10px] font-bold uppercase text-[#1a1714]/75 mb-1">
                <Link2 className="w-3 h-3" />
                URL base QR
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={baseQrUrl}
                  onChange={(e) => setBaseQrUrl(e.target.value)}
                  className="w-full bg-white border-2 border-[#1a1714] rounded-lg px-2.5 py-1.5 font-pub-mono text-xs text-[#1a1714]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-print px-2.5 py-1.5 rounded-lg bg-[#f3e9d2] text-[#1a1714]"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2f6f46]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.open(joinUrl, '_blank', 'noopener,noreferrer')}
              className="w-full btn-print px-4 py-2.5 rounded-lg bg-[#1b2420] text-[#f3e9d2] text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4 text-[#d97706]" />
              Apri Player Test in nuova scheda
            </button>
          </div>

          {/* Squadre, Giocatori & Manichini (7 col) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Aggiunta rapida giocatore + Manichini */}
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3.5 space-y-3">
              <form onSubmit={handleManualAdd} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Aggiungi giocatore dal PC..."
                  className="flex-1 min-w-[150px] bg-white border-2 border-[#1a1714] rounded-lg px-3 py-1.5 text-sm font-bold text-[#1a1714]"
                />
                <select
                  value={effectiveManualTeam}
                  onChange={(e) => setManualTeamId(e.target.value)}
                  className="bg-white border-2 border-[#1a1714] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#1a1714]"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn-print px-3.5 py-1.5 rounded-lg bg-[#2f6f46] text-[#f3e9d2] text-xs font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Aggiungi
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1a1714]/20">
                <button
                  type="button"
                  disabled={teams.length >= 4}
                  onClick={onAddDummyTeam}
                  className="btn-print px-3.5 py-1.5 rounded-lg bg-[#f3e9d2] disabled:opacity-45 text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#c83e2b]" />
                  {teams.length >= 4 ? 'Max 4 Squadre' : '+ Squadra Manichino'}
                </button>

                {dummyTeamsCount > 0 && (
                  <button
                    type="button"
                    onClick={onRemoveDummyTeams}
                    className="btn-print px-3.5 py-1.5 rounded-lg bg-[#c83e2b] text-[#f3e9d2] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Rimuovi Manichini ({dummyTeamsCount})
                  </button>
                )}
              </div>
            </div>

            {/* Lista squadre & giocatori */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-3"
                  style={{ borderLeftWidth: '6px', borderLeftColor: team.color }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-pub-title font-black text-base text-[#1a1714] truncate">
                      {team.name}
                    </span>
                    {team.isDummy && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1a1714] text-[#d97706] font-pub-mono text-[10px]">
                        <Bot className="w-3 h-3" />
                        BOT
                      </span>
                    )}
                  </div>

                  {team.players.length === 0 ? (
                    <p className="font-pub-mono text-[11px] text-[#1a1714]/55 italic">
                      Nessun giocatore
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {team.players.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-1.5 bg-white border border-[#1a1714]/30 rounded px-2 py-1"
                        >
                          <span className="font-pub-mono text-xs font-bold text-[#1a1714] truncate">
                            {p.nickname}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {teams.length > 1 && (
                              <select
                                value={p.teamId}
                                onChange={(e) => onMovePlayer(p.id, e.target.value)}
                                className="text-[10px] font-pub-mono bg-[#f3e9d2] border border-[#1a1714]/40 rounded px-1 py-0.5 text-[#1a1714]"
                              >
                                {teams.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    → {opt.name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemovePlayer(p.id)}
                              className="p-0.5 rounded text-[#c83e2b] hover:bg-[#c83e2b] hover:text-[#f3e9d2]"
                              title="Rimuovi"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
