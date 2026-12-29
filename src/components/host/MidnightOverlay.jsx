import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, Wine, Clock, RotateCcw } from 'lucide-react';
import { playTick, playUrgentTick, playVictory, playBeerPour } from '../../utils/soundEngine';

const CELEBRATION_CONFETTI = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i * 0.28) % 3.5}s`,
  dur: `${3.2 + (i % 4) * 0.6}s`,
  color: ['#d97706', '#c83e2b', '#f3e9d2', '#c99a2e', '#1e6f68'][i % 5],
}));

function getRemainingToMidnight() {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalSec = Math.ceil(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { diffMs, totalSec, hours, minutes, seconds, now };
}

/**
 * Overlay non distruttivo "🥂 Conto alla Rovescia Mezzanotte".
 * Non interrompe mai la partita né azzera nulla.
 */
export default function MidnightOverlay({ onClose }) {
  const [clock, setClock] = useState(() => getRemainingToMidnight());
  const [testCountdown, setTestCountdown] = useState(null); // null | 5..1
  const [celebrating, setCelebrating] = useState(false);
  const lastSoundSecRef = useRef(-1);

  const triggerToastCelebration = () => {
    setTestCountdown(null);
    setCelebrating(true);
    playVictory();
    setTimeout(() => playBeerPour(), 550);
  };

  // Orologio reale verso le 00:00
  useEffect(() => {
    if (celebrating || testCountdown !== null) return undefined;
    const id = setInterval(() => {
      const next = getRemainingToMidnight();
      setClock(next);

      if (next.totalSec <= 10 && next.totalSec > 0 && next.totalSec !== lastSoundSecRef.current) {
        lastSoundSecRef.current = next.totalSec;
        if (next.totalSec <= 5) playUrgentTick();
        else playTick();
      }
      if (next.totalSec === 0) {
        triggerToastCelebration();
      }
    }, 250);
    return () => clearInterval(id);
  }, [celebrating, testCountdown]);

  // Countdown rapido di prova (5..0) per "Testa Brindisi!"
  useEffect(() => {
    if (testCountdown === null) return undefined;
    if (testCountdown <= 0) {
      triggerToastCelebration();
      return undefined;
    }
    playUrgentTick();
    const id = setTimeout(() => setTestCountdown((n) => (n !== null ? n - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [testCountdown]);

  const pad = (n) => String(n).padStart(2, '0');
  const nextYear = new Date().getFullYear() + 1;

  return (
    <div className="fixed inset-0 z-[70] bg-[#0a0d0b]/94 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Coriandoli & Bollicine durante il brindisi */}
      {celebrating && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          {CELEBRATION_CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className="absolute top-0 w-3.5 h-5 border border-[#1a1714] animate-confettiFall"
              style={{
                left: c.left,
                backgroundColor: c.color,
                animationDelay: c.delay,
                animationDuration: c.dur,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 w-full max-w-3xl paper-card coaster-frame rounded-2xl p-6 sm:p-10 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi overlay Mezzanotte"
          className="absolute top-4 right-4 p-2 rounded-lg bg-[#ebe0c5] hover:bg-[#d97706] border-2 border-[#1a1714] text-[#1a1714]"
        >
          <X className="w-5 h-5" />
        </button>

        {celebrating ? (
          <>
            <div className="mb-4">
              <span className="vintage-stamp bg-[#c83e2b] text-[#f3e9d2] px-5 py-1 text-sm">
                <Sparkles className="w-4 h-4" />
                MEZZANOTTE &bull; {nextYear}
              </span>
            </div>

            <div className="w-24 h-24 mx-auto rounded-full bg-[#d97706] border-[4px] border-[#1a1714] shadow-print flex items-center justify-center mb-5">
              <Wine className="w-12 h-12 text-[#1a1714]" strokeWidth={2.4} />
            </div>

            <h1 className="font-pub-title font-black text-5xl sm:text-7xl text-[#1a1714] leading-none mb-4">
              BUON ANNO!
              <span className="block text-[#c83e2b] mt-2 text-3xl sm:text-5xl">
                BRINDISI AL BANCONE!
              </span>
            </h1>

            <p className="text-base sm:text-xl font-bold text-[#1a1714]/85 max-w-xl mx-auto mb-7">
              Calici in alto! La partita resta esattamente dove l&apos;avete lasciata &mdash; quando
              avete finito di stappare, chiudete questo poster e si riparte!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCelebrating(false);
                  setTestCountdown(null);
                  setClock(getRemainingToMidnight());
                }}
                className="btn-print px-6 py-3 rounded-xl bg-[#ebe0c5] hover:bg-[#d97706]/30 text-[#1a1714] text-base font-bold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Torna al Countdown
              </button>

              <button
                type="button"
                onClick={onClose}
                className="btn-print px-8 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-xl font-bold"
              >
                TORNA ALLA PARTITA
              </button>
            </div>
          </>
        ) : testCountdown !== null ? (
          <>
            <div className="mb-3">
              <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-4 py-1 text-xs">
                PROVA BRINDISI &bull; CALICI PRONTI!
              </span>
            </div>

            <div className="font-pub-mono font-bold text-[120px] sm:text-[160px] leading-none text-[#c83e2b] my-4">
              {testCountdown}
            </div>

            <p className="font-pub-title font-bold text-2xl text-[#1a1714]">
              Preparate le bottiglie...
            </p>
          </>
        ) : (
          <>
            <div className="mb-3">
              <span className="vintage-stamp bg-[#f3e9d2] text-[#c83e2b] px-4 py-1 text-xs">
                <Clock className="w-3.5 h-3.5" />
                CONTO ALLA ROVESCIA MEZZANOTTE
              </span>
            </div>

            <h2 className="font-pub-title font-black text-3xl sm:text-5xl text-[#1a1714] leading-tight mb-5">
              Manca poco allo scoccare delle 00:00!
            </h2>

            <div className="inline-flex items-center justify-center gap-2 sm:gap-4 rounded-2xl bg-[#1a1714] text-[#fbbf24] border-[4px] border-[#b08968] shadow-print px-6 sm:px-10 py-5 mb-5 font-pub-mono font-bold text-5xl sm:text-7xl tracking-wider">
              <span>{pad(clock.hours)}</span>
              <span className="opacity-50">:</span>
              <span>{pad(clock.minutes)}</span>
              <span className="opacity-50">:</span>
              <span className={clock.totalSec <= 10 ? 'text-[#c83e2b]' : ''}>
                {pad(clock.seconds)}
              </span>
            </div>

            <div className="font-pub-mono text-xs text-[#7c5a37] mb-7">
              Ora attuale del PC: {clock.now.toLocaleTimeString('it-IT')} &bull; La partita in
              corso NON viene interrotta!
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setTestCountdown(5)}
                className="btn-print px-6 py-3.5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-lg font-bold inline-flex items-center gap-2"
              >
                <Sparkles className="w-5 h-5" />
                🥂 Testa Brindisi! (5s)
              </button>

              <button
                type="button"
                onClick={onClose}
                className="btn-print px-6 py-3.5 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-lg font-bold"
              >
                Torna al Bancone
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
