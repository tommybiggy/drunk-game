import React from 'react';
import { Flame, Users, Target, Dices, GlassWater, CheckCircle2 } from 'lucide-react';

export default function PenaltyModal({ penalties = [], onClose }) {
  if (!penalties || penalties.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0d0b]/92 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl board-panel rounded-2xl p-6 sm:p-8 my-auto border-[#c83e2b]">
        {/* Intestazione */}
        <div className="text-center mb-6">
          <div className="mb-3">
            <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-4 py-1 text-xs sm:text-sm">
              <Flame className="w-4 h-4" />
              PENITENZA AL BANCONE
            </span>
          </div>
          <h2 className="font-pub-title font-black text-5xl sm:text-6xl text-[#f3e9d2] leading-none">
            Chi Perde Beve!
          </h2>
          <p className="font-pub-mono text-xs sm:text-sm text-[#d4c5a3] mt-2">
            EQUIVALENZA FISSA: <strong className="text-[#d97706]">1 SHOT = 2 SORSI</strong> &bull;{' '}
            <strong className="text-[#d97706]">½ SHOT = 1 SORSO</strong>
          </p>
        </div>

        {/* Schede Penitenza stile ricevuta/sottobicchiere */}
        <div
          className={`grid gap-5 ${
            penalties.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'
          }`}
        >
          {penalties.map((pen) => {
            const isHeavy = pen.severity === 'heavy';
            const TargetIcon =
              pen.targetType === 'all'
                ? Users
                : pen.targetType === 'random'
                  ? Dices
                  : Target;

            return (
              <div
                key={pen.id}
                className="paper-card coaster-frame rounded-2xl p-6 flex flex-col justify-between"
                style={{
                  borderTopWidth: '10px',
                  borderTopColor: isHeavy ? '#c83e2b' : '#d97706',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-pub-mono text-xs font-bold px-2.5 py-1 rounded bg-[#1a1714] text-[#f3e9d2]">
                      {pen.rank}° POSTO &bull; FASE {pen.phaseId}
                    </span>
                    <span
                      className={`vintage-stamp px-2.5 py-0.5 text-xs bg-[#f3e9d2] ${
                        isHeavy ? 'text-[#c83e2b]' : 'text-[#92400e]'
                      }`}
                    >
                      {pen.severityLabel}
                    </span>
                  </div>

                  <h3
                    className="font-pub-title font-black text-4xl sm:text-5xl leading-none mb-4"
                    style={{ color: pen.teamColor }}
                  >
                    {pen.teamName}
                  </h3>

                  {/* Bersaglio estratto */}
                  <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4 mb-5 flex items-center gap-3">
                    <div
                      className="p-2.5 rounded-lg border-2 border-[#1a1714] shrink-0 text-[#f3e9d2]"
                      style={{ backgroundColor: isHeavy ? '#c83e2b' : '#d97706' }}
                    >
                      <TargetIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="font-pub-mono text-[10px] uppercase font-bold text-[#1a1714]/65">
                        Bersaglio Estratto
                      </div>
                      <div className="text-lg sm:text-xl font-bold text-[#1a1714] leading-tight">
                        {pen.targetLabel}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Doppia alternativa: SHOT oppure SORSI */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                  <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] p-3.5 text-center border-2 border-[#1a1714]">
                    <div className="font-pub-mono text-[10px] uppercase text-[#d97706] mb-1">
                      Opzione Shot
                    </div>
                    <div className="font-pub-mono font-bold text-2xl sm:text-3xl leading-none">
                      {pen.shots}
                    </div>
                  </div>

                  <div className="font-pub-label font-bold text-xs px-2 py-1 rounded bg-[#ebe0c5] border border-[#1a1714] text-[#1a1714]">
                    OPPURE
                  </div>

                  <div className="rounded-xl bg-[#1b2420] text-[#f3e9d2] p-3.5 text-center border-2 border-[#1a1714]">
                    <div className="font-pub-mono text-[10px] uppercase text-[#d4c5a3] mb-1 flex items-center justify-center gap-1">
                      <GlassWater className="w-3 h-3" />
                      Opzione Sorsi
                    </div>
                    <div className="font-pub-mono font-bold text-2xl sm:text-3xl leading-none">
                      {pen.sips}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Chiusura */}
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="btn-print px-8 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
          >
            <CheckCircle2 className="w-7 h-7" />
            PENITENZA SCONTATA — CONTINUA
          </button>
        </div>
      </div>
    </div>
  );
}
