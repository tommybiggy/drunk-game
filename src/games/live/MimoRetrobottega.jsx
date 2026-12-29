import React, { useState, useEffect, useMemo } from 'react';
import {
  Drama,
  Play,
  Check,
  SkipForward,
  Clock,
  ArrowRight,
  EyeOff,
} from 'lucide-react';
import mimoData from '../../data/mimo.json';
import { drawUnique } from '../../utils/deckManager';
import { playUrgentTick, playBuzzer, playReveal } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const TURN_SECONDS = 60;
const FREE_PASSES = 2;

function shuffleTeams(teams) {
  const arr = [...teams];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function MimoRetrobottega({
  teams = [],
  phase = 1,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const turnOrder = useMemo(() => shuffleTeams(teams), []);
  const deckKey = `mimo_phase_${phase}`;
  const pool =
    phase === 3
      ? mimoData.phase3
      : phase === 2
        ? mimoData.phase2
        : mimoData.phase1;

  const [turnIndex, setTurnIndex] = useState(0);
  const [stage, setStage] = useState('prep'); // 'prep' | 'active' | 'turn_done' | 'review'
  const [secondsLeft, setSecondsLeft] = useState(TURN_SECONDS);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [turnPoints, setTurnPoints] = useState(0);
  const [passesUsed, setPassesUsed] = useState(0);
  const [passLockLeft, setPassLockLeft] = useState(0);
  const [scoresByTeam, setScoresByTeam] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const currentTeam = turnOrder[turnIndex];

  const drawNextPrompt = () => {
    const next = drawUnique(deckKey, pool);
    setCurrentPrompt(next || 'Mimo improvvisato dal barista!');
  };

  const startTurn = () => {
    setSecondsLeft(TURN_SECONDS);
    setTurnPoints(0);
    setPassesUsed(0);
    setPassLockLeft(0);
    drawNextPrompt();
    setStage('active');
  };

  const handleGuessed = () => {
    if (stage !== 'active') return;
    playReveal();
    setTurnPoints((p) => p + 1);
    setPassLockLeft(0);
    drawNextPrompt();
  };

  const handlePass = () => {
    if (stage !== 'active' || passLockLeft > 0) return;
    const nextPassCount = passesUsed + 1;
    setPassesUsed(nextPassCount);
    // Primi 2 passi gratuiti; dal 3° in poi breve blocco di 2s anti-spam
    if (nextPassCount >= FREE_PASSES) {
      setPassLockLeft(2);
    }
    drawNextPrompt();
  };

  // Timer principale 60s
  useEffect(() => {
    if (stage !== 'active') return undefined;
    if (secondsLeft <= 0) {
      playBuzzer();
      setScoresByTeam((prev) => ({
        ...prev,
        [currentTeam.id]: turnPoints,
      }));
      setStage('turn_done');
      return undefined;
    }
    if (secondsLeft <= 5) {
      playUrgentTick();
    }

    const id = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [stage, secondsLeft, currentTeam?.id, turnPoints]);

  // Cooldown 2s su PASSA
  useEffect(() => {
    if (passLockLeft <= 0) return undefined;
    const id = setTimeout(() => setPassLockLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearTimeout(id);
  }, [passLockLeft]);

  // Scorciatoie tastiera (Invio/Spazio = Indovinato, P/Freccia Destra = Passa)
  useEffect(() => {
    if (stage !== 'active') return undefined;
    const onKeyDown = (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleGuessed();
      } else if (e.code === 'KeyP' || e.code === 'ArrowRight') {
        e.preventDefault();
        handlePass();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, passLockLeft, passesUsed]);

  const handleNextTeam = () => {
    if (turnIndex + 1 < turnOrder.length) {
      setTurnIndex((i) => i + 1);
      setStage('prep');
    } else {
      setStage('review');
    }
  };

  if (stage === 'review') {
    const sorted = [...teams].sort(
      (a, b) => (scoresByTeam[b.id] || 0) - (scoresByTeam[a.id] || 0)
    );
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scoresByTeam[t.id] || 0,
      metricLabel: `${scoresByTeam[t.id] || 0} mimi indovinati`,
    }));

    return (
      <RankingReview
        title="Podio — Scena da Retrobottega"
        subtitle="Classifica in base al numero di mimi indovinati in 60 secondi."
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-9 text-center">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <div className="flex items-center gap-2.5">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              <Drama className="w-3.5 h-3.5" />
              MIMO RETROBOTTEGA &bull; FASE {phase}
            </span>
          </div>
          <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
            SQUADRA {turnIndex + 1} DI {turnOrder.length}
          </span>
        </div>

        {/* SCHERMATA DI PREPARAZIONE */}
        {stage === 'prep' && (
          <div className="py-6 max-w-2xl mx-auto">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-4">
              <EyeOff className="w-8 h-8" />
            </div>

            <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37] mb-1">
              Preparazione Turno (60 Secondi)
            </div>
            <h2
              className="font-pub-title font-black text-4xl sm:text-6xl leading-tight mb-5"
              style={{ color: currentTeam?.color }}
            >
              {currentTeam?.name}
            </h2>

            <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] border-2 border-[#1a1714] p-5 mb-7 shadow-print-sm">
              <p className="font-pub-label text-2xl sm:text-3xl uppercase tracking-wide leading-snug">
                Squadra {currentTeam?.name} giratevi di spalle al proiettore!
                <br />
                <span className="text-[#d97706]">Solo il MIMO deve guardare lo schermo.</span>
              </p>
            </div>

            <button
              type="button"
              onClick={startTurn}
              className="btn-print px-10 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-8 h-8 fill-current" />
              VIA AL MIMO!
            </button>
          </div>
        )}

        {/* TURNO ATTIVO 60s */}
        {stage === 'active' && (
          <div>
            {/* Barra timer + punteggio live */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div
                className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl border-[3px] border-[#1a1714] font-pub-mono font-bold text-3xl sm:text-4xl ${
                  secondsLeft <= 10
                    ? 'bg-[#c83e2b] text-[#f3e9d2]'
                    : 'bg-[#1a1714] text-[#f3e9d2]'
                }`}
              >
                <Clock className="w-7 h-7 text-[#d97706]" />
                {secondsLeft}s
              </div>

              <div className="font-pub-title font-black text-2xl sm:text-3xl" style={{ color: currentTeam?.color }}>
                {currentTeam?.name}
              </div>

              <div className="px-5 py-2.5 rounded-xl bg-[#ebe0c5] border-[3px] border-[#1a1714] font-pub-mono font-bold text-2xl sm:text-3xl text-[#2f6f46]">
                +{turnPoints} PT
              </div>
            </div>

            {/* Carta gigante con la frase da mimare */}
            <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] shadow-print-sm px-6 py-12 sm:py-16 mb-7 min-h-[220px] flex items-center justify-center">
              <p className="font-pub-title font-black text-3xl sm:text-5xl lg:text-6xl text-[#f3e9d2] leading-tight">
                {currentPrompt}
              </p>
            </div>

            {/* Bottoni grandi INDOVINATO / PASSA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
              <button
                type="button"
                onClick={handleGuessed}
                className="btn-print py-5 px-6 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl sm:text-3xl font-bold inline-flex items-center justify-center gap-2.5"
              >
                <Check className="w-8 h-8" strokeWidth={3} />
                INDOVINATO (+1)
              </button>

              <button
                type="button"
                disabled={passLockLeft > 0}
                onClick={handlePass}
                className="btn-print py-5 px-6 rounded-xl bg-[#ebe0c5] hover:bg-[#e0d0ad] disabled:opacity-50 text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center justify-center gap-2.5"
              >
                <SkipForward className="w-7 h-7" />
                {passLockLeft > 0
                  ? `ATTENDI ${passLockLeft}s...`
                  : passesUsed < FREE_PASSES
                    ? `PASSA (${FREE_PASSES - passesUsed} gratis)`
                    : 'PASSA (blocco 2s)'}
              </button>
            </div>

            <p className="font-pub-mono text-[11px] text-[#1a1714]/60 mt-4">
              Scorciatoie tastiera: SPAZIO / INVIO = Indovinato &bull; P / FRECCIA DX = Passa
            </p>
          </div>
        )}

        {/* FINE TURNO SQUADRA */}
        {stage === 'turn_done' && (
          <div className="py-8 max-w-xl mx-auto">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-4 py-1 text-sm mb-3">
              TEMPO SCADUTO!
            </span>
            <h2
              className="font-pub-title font-black text-4xl sm:text-5xl mt-3 mb-2"
              style={{ color: currentTeam?.color }}
            >
              {currentTeam?.name}
            </h2>
            <div className="font-pub-mono font-bold text-6xl text-[#1a1714] my-4">
              {turnPoints} <span className="text-2xl text-[#7c5a37]">mimi indovinati</span>
            </div>

            <button
              type="button"
              onClick={handleNextTeam}
              className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5 mt-3"
            >
              {turnIndex + 1 < turnOrder.length ? 'PROSSIMA SQUADRA' : 'VAI AL PODIO'}
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
