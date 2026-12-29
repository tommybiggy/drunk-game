import React from 'react';
import {
  Beer,
  Ban,
  Crown,
  Flame,
  ArrowLeftRight,
  Hand,
  Sparkles,
  Eye,
  Zap,
  Check,
  X,
} from 'lucide-react';

import { playBeerPour } from '../../utils/soundEngine';

const ICON_MAP = {
  Beer,
  Ban,
  Crown,
  Flame,
  ArrowLeftRight,
  Hand,
  Sparkles,
  Eye,
  Zap,
};

export default function EventModal({ event, onApplyEffect, onClose }) {
  if (!event) return null;

  const Icon = ICON_MAP[event.icon] || Sparkles;
  const accent = event.accent || '#d97706';

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0d0b]/92 flex items-center justify-center p-4 sm:p-6">
      <div
        className="w-full max-w-2xl paper-card coaster-frame rounded-2xl p-6 sm:p-9 text-center"
        style={{
          borderTopWidth: '10px',
          borderTopColor: accent,
        }}
      >
        <div className="mb-4">
          <span
            className="vintage-stamp px-3.5 py-1 text-xs bg-[#f3e9d2]"
            style={{ color: accent }}
          >
            <Zap className="w-3.5 h-3.5" />
            EVENTO DEL BARISTA &bull; {event.badge}
          </span>
        </div>

        <div
          className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-4 border-[3px] border-[#1a1714] shadow-print-ink text-[#f3e9d2]"
          style={{ backgroundColor: accent }}
        >
          <Icon className="w-10 h-10" strokeWidth={2.2} />
        </div>

        <h2 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-4">
          {event.title}
        </h2>

        <p className="text-base sm:text-lg text-[#1a1714]/85 leading-relaxed mb-5">
          {event.description}
        </p>

        {event.extraDetail && (
          <div className="mb-5 py-3 px-5 rounded-xl bg-[#c83e2b] text-[#f3e9d2] border-2 border-[#1a1714] shadow-print-ink inline-block">
            <span className="font-pub-mono font-bold text-2xl sm:text-3xl tracking-wider uppercase">
              {event.extraDetail}
            </span>
          </div>
        )}

        {event.dosageNote && (
          <div className="rounded-xl bg-[#ebe0c5] border-2 border-dashed border-[#1a1714]/40 px-5 py-3.5 mb-6 font-pub-mono font-bold text-sm sm:text-base text-[#1a1714]">
            {event.dosageNote}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {event.actionLabel && (
            <button
              type="button"
              disabled={event.applied}
              onClick={() => {
                playBeerPour();
                onApplyEffect();
              }}
              className={`w-full sm:w-auto btn-print px-6 py-3.5 rounded-xl text-base font-bold inline-flex items-center justify-center gap-2 ${
                event.applied
                  ? 'bg-[#2f6f46] text-[#f3e9d2] cursor-default'
                  : 'bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714]'
              }`}
            >
              {event.applied ? (
                <>
                  <Check className="w-5 h-5" />
                  Effetto Applicato!
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  {event.actionLabel}
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto btn-print px-7 py-3.5 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-base font-bold inline-flex items-center justify-center gap-2"
          >
            <X className="w-5 h-5" />
            Torna al Bancone
          </button>
        </div>
      </div>
    </div>
  );
}
