import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Wine,
} from 'lucide-react';
import {
  getAudioSettings,
  setAudioEnabled,
  setAudioVolume,
  subscribeAudioSettings,
  playClick,
} from '../../utils/soundEngine';

/**
 * Barra discreta superiore sempre visibile sull'Host (Proiettore):
 * - Audio ON/OFF + cursore volume (Web Audio API)
 * - Schermo Intero (Fullscreen API)
 * - 🥂 Mezzanotte (overlay countdown non distruttivo)
 */
export default function HostUtilityBar({ onOpenMidnight }) {
  const [audio, setAudio] = useState(() => getAudioSettings());
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  useEffect(() => subscribeAudioSettings(setAudio), []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Browser/iframe potrebbe bloccare fullscreen
    }
  };

  const handleToggleMute = () => {
    const next = !audio.enabled;
    setAudioEnabled(next);
    if (next) {
      setTimeout(() => playClick(), 20);
    }
  };

  return (
    <div className="w-full bg-[#0e1411] border-b border-[#d4c5a3]/30 px-4 py-1.5 z-50">
      <div className="max-w-[1680px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-pub-mono text-[11px] font-bold uppercase tracking-widest text-[#d4c5a3]/80 hidden sm:flex items-center gap-2">
          <span>AL BANCONE &bull; PROIETTORE</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          {/* Audio ON/OFF + Volume */}
          <div className="flex items-center gap-2 bg-[#1b2420] border border-[#d4c5a3]/45 rounded-lg px-2.5 py-1">
            <button
              type="button"
              onClick={handleToggleMute}
              className="inline-flex items-center gap-1.5 font-pub-mono text-[11px] font-bold text-[#f3e9d2] hover:text-[#d97706]"
              title={audio.enabled ? 'Disattiva Audio' : 'Attiva Audio'}
            >
              {audio.enabled && audio.volume > 0 ? (
                <Volume2 className="w-4 h-4 text-[#d97706]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#c83e2b]" />
              )}
              <span>{audio.enabled && audio.volume > 0 ? 'AUDIO ON' : 'MUTO'}</span>
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audio.enabled ? audio.volume : 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAudioEnabled(v > 0);
                setAudioVolume(v);
              }}
              aria-label="Volume effetti audio"
              className="w-16 sm:w-20 accent-[#d97706] cursor-pointer"
            />
          </div>

          {/* 🥂 Mezzanotte */}
          <button
            type="button"
            onClick={onOpenMidnight}
            className="px-3 py-1 rounded-lg bg-[#1b2420] hover:bg-[#26382f] border border-[#c99a2e]/70 text-[#f3e9d2] font-pub-mono text-[11px] font-bold inline-flex items-center gap-1.5 transition"
            title="Apri conto alla rovescia di Mezzanotte (non interrompe la partita)"
          >
            <Wine className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>🥂 Mezzanotte</span>
          </button>

          {/* Schermo Intero */}
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="px-3 py-1 rounded-lg bg-[#1b2420] hover:bg-[#26382f] border border-[#d4c5a3]/50 text-[#f3e9d2] font-pub-mono text-[11px] font-bold inline-flex items-center gap-1.5 transition"
            title={isFullscreen ? 'Esci da Schermo Intero' : 'Schermo Intero per Proiettore'}
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-3.5 h-3.5 text-[#d97706]" />
                <span className="hidden sm:inline">Esci Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize className="w-3.5 h-3.5 text-[#d97706]" />
                <span className="hidden sm:inline">Schermo Intero</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
