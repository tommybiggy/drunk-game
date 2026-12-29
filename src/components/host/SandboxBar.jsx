import React from 'react';
import { FlaskConical, ArrowLeft, Home, Smartphone } from 'lucide-react';
import { GAME_PHASES } from '../../config/gameRules';
import { getRealPlayersCount } from '../../utils/roomUtils';

/**
 * Barra di controllo Sandbox sempre visibile in alto (sia nel catalogo prove
 * sia mentre una singola sfida è aperta).
 * Include sempre il pulsante non distruttivo "📱 Dispositivi / QR (N connessi)".
 */
export default function SandboxBar({
  room,
  activePhaseId = 1,
  isGameOpen = false,
  onSelectPhase,
  onOpenDevicesModal,
  onReturnToCatalog,
  onExitHome,
}) {
  const realCount = getRealPlayersCount(room);

  return (
    <div className="w-full bg-[#1b2420] border-b-[3px] border-[#d4c5a3] px-4 py-2.5 shadow-print-sm sticky top-0 z-40">
      <div className="max-w-[1640px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Identificativo Sandbox + Dispositivi/QR */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="vintage-stamp text-[#d97706] bg-[#111915] px-2.5 py-0.5 text-xs">
            <FlaskConical className="w-3.5 h-3.5" />
            SANDBOX
          </span>

          <button
            type="button"
            onClick={onOpenDevicesModal}
            className="btn-print px-3 py-1.5 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#c83e2b]" />
            📱 Dispositivi / QR ({realCount} connessi)
          </button>
        </div>

        {/* Selettore rapido Fase 1 / Fase 2 / Fase 3 sincronizzato */}
        <div className="flex items-center gap-1.5 bg-[#111915] p-1 rounded-lg border-2 border-[#d4c5a3]/50">
          <span className="font-pub-mono text-[11px] uppercase text-[#d4c5a3] px-2 hidden md:inline">
            Fase attiva:
          </span>
          {GAME_PHASES.map((phase) => {
            const active = activePhaseId === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onSelectPhase(phase.id)}
                className={`px-3 py-1 rounded font-pub-label text-xs sm:text-sm font-bold uppercase transition ${
                  active
                    ? 'bg-[#d97706] text-[#1a1714] border border-[#1a1714]'
                    : 'text-[#d4c5a3] hover:text-[#f3e9d2] hover:bg-[#26382f]'
                }`}
              >
                Fase {phase.id}
              </button>
            );
          })}
        </div>

        {/* Azioni rapide: Torna al Menu Prove + Esci alla Home */}
        <div className="flex items-center gap-2">
          {isGameOpen && (
            <button
              type="button"
              onClick={onReturnToCatalog}
              className="btn-print px-3.5 py-1.5 rounded-lg bg-[#f3e9d2] hover:bg-[#ebe0c5] text-[#1a1714] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              Torna al Menu Prove
            </button>
          )}

          <button
            type="button"
            onClick={onExitHome}
            className="btn-print px-3.5 py-1.5 rounded-lg bg-[#c83e2b] hover:bg-[#b13322] text-[#f3e9d2] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
