import React, { useState } from 'react';
import {
  Beer,
  Smartphone,
  FlaskConical,
  Play,
  Users,
  RefreshCw,
  Clock,
  X,
  Bot,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { DURATION_OPTIONS } from '../../config/gameRules';
import { normalizeTeams, normalizePlayers } from '../../utils/roomUtils';

export default function HomeScreen({
  room,
  onOpenDevices,
  onEnterSandbox,
  onEnsureTwoTeamsAndSandbox,
  onStartRealMatch,
  onRemoveDummies,
  onResetRoom,
  loading,
}) {
  const [showDurationModal, setShowDurationModal] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState(room?.durationId || '1h30');
  const [showNeedTeamsAlert, setShowNeedTeamsAlert] = useState(false);

  const teams = normalizeTeams(room);
  const players = normalizePlayers(room);
  const realPlayers = players.filter((p) => !p.isDummy);
  const dummyTeams = teams.filter((t) => t.isDummy);

  const handleSandboxClick = () => {
    if (teams.length < 2) {
      setShowNeedTeamsAlert(true);
      return;
    }
    onEnterSandbox();
  };

  const handleRealMatchClick = () => {
    if (teams.length < 2) {
      setShowNeedTeamsAlert(true);
      return;
    }
    setSelectedDuration(room?.durationId || '1h30');
    setShowDurationModal(true);
  };

  return (
    <div className="min-h-[calc(100vh-44px)] flex flex-col items-center justify-center px-4 py-4 pb-12">
      <div className="w-full max-w-5xl paper-card coaster-frame rounded-2xl p-5 sm:p-7 text-center relative">
        {/* Timbro 18+ in alto a destra */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-7">
          <span className="vintage-stamp text-[#c83e2b] px-3 py-1 text-xs sm:text-sm bg-[#f3e9d2]">
            VIETATO AI MINORI &bull; 18+
          </span>
        </div>

        {/* Marchio superiore */}
        <div className="inline-flex items-center gap-2 font-pub-mono text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-[#7c5a37] border-y-2 border-[#1a1714]/25 py-1.5 px-4 mb-4">
          <span>EDIZIONE SPECIALE CAPODANNO</span>
          <span>&bull;</span>
          <span>STANZA UNICA</span>
        </div>

        {/* Emblema & Titolo */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-3">
          <div className="w-16 h-16 rounded-full bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center shrink-0">
            <Beer className="w-9 h-9 text-[#d97706]" strokeWidth={2.2} />
          </div>
          <div className="text-center sm:text-left">
            <h1 className="font-pub-title font-black text-5xl sm:text-7xl text-[#1a1714] tracking-tight leading-none">
              Al Bancone
            </h1>
            <p className="font-pub-label text-base sm:text-xl uppercase text-[#8b4513] tracking-[0.14em] mt-1">
              Party Game da Pub &bull; Proiettore + Smartphone
            </p>
          </div>
        </div>

        {/* Pannello di Stato Live della Stanza Attiva */}
        <div className="my-4 rounded-xl bg-[#1b2420] text-[#f3e9d2] border-[3px] border-[#1a1714] shadow-print-sm p-3.5 sm:p-4 text-left">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div>
                <div className="font-pub-mono text-[10px] uppercase tracking-widest text-[#d4c5a3]">
                  Stanza Attiva
                </div>
                <div className="font-pub-mono font-bold text-3xl sm:text-4xl text-[#d97706] tracking-[0.15em] leading-none mt-0.5">
                  {room?.code || '----'}
                </div>
              </div>

              <div className="h-10 w-[2px] bg-[#d4c5a3]/25 hidden sm:block" />

              <div>
                <div className="font-pub-mono text-[10px] uppercase tracking-widest text-[#d4c5a3]">
                  Dispositivi Reali
                </div>
                <div className="font-pub-mono font-bold text-xl sm:text-2xl text-[#f3e9d2] flex items-center gap-2 mt-0.5">
                  <Smartphone className="w-5 h-5 text-[#2f6f46]" />
                  <span>{realPlayers.length} connessi</span>
                </div>
              </div>

              <div className="h-10 w-[2px] bg-[#d4c5a3]/25 hidden sm:block" />

              <div>
                <div className="font-pub-mono text-[10px] uppercase tracking-widest text-[#d4c5a3]">
                  Squadre Pronte
                </div>
                <div className="font-pub-mono font-bold text-xl sm:text-2xl text-[#f3e9d2] flex items-center gap-2 mt-0.5">
                  <Users className="w-5 h-5 text-[#d97706]" />
                  <span>{teams.length} squadre</span>
                  {dummyTeams.length > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded bg-[#26382f] text-[#d4c5a3]">
                      +{dummyTeams.length} bot
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onResetRoom}
              className="px-3 py-2 rounded-lg border border-[#d4c5a3]/50 hover:bg-[#26382f] text-[#d4c5a3] hover:text-[#f3e9d2] font-pub-mono text-xs font-bold inline-flex items-center gap-1.5 transition"
              title="Genera una stanza nuova azzerando tutto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Cambia Stanza / Reset
            </button>
          </div>

          {/* Pill squadre attuali */}
          {teams.length > 0 && (
            <div className="mt-3.5 pt-3 border-t border-[#d4c5a3]/20 flex flex-wrap gap-2">
              {teams.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111915] border text-xs font-pub-mono font-bold"
                  style={{ borderColor: t.color, color: '#f3e9d2' }}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                  {t.name} ({t.players.length})
                  {t.isDummy && <Bot className="w-3.5 h-3.5 text-[#d97706]" />}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Avviso se mancano 2 squadre */}
        {showNeedTeamsAlert && (
          <div className="mb-6 rounded-xl bg-[#ebe0c5] border-[3px] border-[#c83e2b] p-4 text-left flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-[#c83e2b] shrink-0" />
              <div>
                <div className="font-pub-title font-black text-lg text-[#1a1714]">
                  Servono almeno 2 squadre configurate!
                </div>
                <p className="text-xs sm:text-sm text-[#1a1714]/80">
                  Collega i dispositivi oppure crea 2 squadre test al volo per iniziare subito.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNeedTeamsAlert(false);
                  onOpenDevices();
                }}
                className="btn-print px-4 py-2 rounded-lg bg-[#d97706] text-[#1a1714] text-sm font-bold"
              >
                Vai a Collega Dispositivi
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowNeedTeamsAlert(false);
                  await onEnsureTwoTeamsAndSandbox();
                }}
                className="btn-print px-4 py-2 rounded-lg bg-[#1b2420] text-[#f3e9d2] text-sm font-bold"
              >
                Crea 2 Squadre Test al Volo
              </button>
            </div>
          </div>
        )}

        {/* 3 PULSANTI PRINCIPALI */}
        <div className="space-y-3 max-w-3xl mx-auto">
          {/* 1. PRIMARIO: COLLEGA DISPOSITIVI & SQUADRE */}
          <button
            type="button"
            disabled={loading}
            onClick={onOpenDevices}
            className="w-full btn-print rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-3 text-xl sm:text-2xl font-bold leading-none">
              <Smartphone className="w-7 h-7 shrink-0" />
              1. COLLEGA DISPOSITIVI &amp; SQUADRE
            </span>
            <span className="font-pub-mono text-xs font-bold uppercase px-3 py-1 rounded-lg bg-[#1a1714] text-[#f3e9d2]">
              QR Code &bull; Giocatori PC &bull; 2–4 Squadre
            </span>
          </button>

          {/* 2 & 3: MODALITÀ PROVA + AVVIA PARTITA VERA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              disabled={loading}
              onClick={handleSandboxClick}
              className="btn-print rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] px-5 py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2.5 text-xl sm:text-2xl font-bold leading-none">
                <FlaskConical className="w-6 h-6 text-[#d97706]" />
                MODALITÀ PROVA
              </span>
              <span className="font-sans normal-case tracking-normal text-xs sm:text-sm text-[#d4c5a3]">
                Sandbox &bull; Usa i telefoni già collegati
              </span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleRealMatchClick}
              className="btn-print rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] px-5 py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2.5 text-xl sm:text-2xl font-bold leading-none">
                <Play className="w-6 h-6 fill-current text-[#f3e9d2]" />
                AVVIA PARTITA VERA
              </span>
              <span className="font-sans normal-case tracking-normal text-xs sm:text-sm text-[#f3e9d2]/85">
                Scegli durata &bull; Pinte, Fasi e Penitenze
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* MODALE SCELTA DURATA PER AVVIA PARTITA VERA */}
      {showDurationModal && (
        <div className="fixed inset-0 z-50 bg-[#0a0d0b]/90 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center relative">
            <button
              type="button"
              onClick={() => setShowDurationModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg border-2 border-[#1a1714] bg-[#ebe0c5] hover:bg-[#d97706] text-[#1a1714]"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="vintage-stamp text-[#2f6f46] bg-[#f3e9d2] px-3 py-0.5 text-xs mb-3">
              <Clock className="w-3.5 h-3.5" />
              PREPARAZIONE PARTITA VERA
            </span>

            <h2 className="font-pub-title font-black text-4xl text-[#1a1714] mt-2 mb-2">
              Scegli la Misura della Pinta
            </h2>
            <p className="text-sm text-[#1a1714]/75 mb-5">
              Tutti i dispositivi ({realPlayers.length} reali) e le {teams.length} squadre già collegati restano dentro!
            </p>

            {/* Avviso se ci sono squadre manichino */}
            {dummyTeams.length > 0 && (
              <div className="mb-5 rounded-xl bg-[#ebe0c5] border-2 border-[#c83e2b] p-3.5 flex flex-wrap items-center justify-between gap-2 text-left">
                <span className="text-xs sm:text-sm font-bold text-[#1a1714] inline-flex items-center gap-2">
                  <Bot className="w-5 h-5 text-[#c83e2b] shrink-0" />
                  Ci sono {dummyTeams.length} squadre manichino attive dai test.
                </span>
                <button
                  type="button"
                  onClick={onRemoveDummies}
                  className="btn-print px-3 py-1.5 rounded-lg bg-[#c83e2b] text-[#f3e9d2] text-xs font-bold inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Rimuovi Manichini
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {DURATION_OPTIONS.map((opt) => {
                const active = selectedDuration === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedDuration(opt.id)}
                    className={`rounded-xl p-3.5 text-left border-[3px] transition ${
                      active
                        ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                        : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/50 hover:border-[#d97706]'
                    }`}
                  >
                    <div className="font-pub-label font-bold text-lg uppercase leading-tight">
                      {opt.label}
                    </div>
                    <div className="font-pub-mono font-bold text-2xl text-[#d97706] mt-1">
                      {opt.targetCl} cl
                    </div>
                    <div className="text-[11px] opacity-75 mt-0.5">{opt.subtitle}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowDurationModal(false);
                onStartRealMatch(selectedDuration);
              }}
              className="btn-print px-10 py-4 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-7 h-7 fill-current" />
              APRI IL BANCONE — INIZIA!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
