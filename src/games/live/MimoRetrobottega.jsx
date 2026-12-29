import React, { useState, useEffect } from 'react';
import {
  Drama,
  Play,
  Check,
  SkipForward,
  Clock,
  ArrowRight,
  EyeOff,
  Users,
} from 'lucide-react';
import mimoData from '../../data/mimo.json';
import { drawUnique } from '../../utils/deckManager';
import { playUrgentTick, playBuzzer, playReveal } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const TURN_SECONDS = 60;
const FREE_PASSES = 2;

const CATEGORY_STYLES = {
  FILM: { emoji: '🎬', label: 'FILM', color: '#c83e2b' },
  PERSONAGGIO: { emoji: '👤', label: 'PERSONAGGIO', color: '#1e6f68' },
  'CANTANTE / MUSICA': { emoji: '🎵', label: 'CANTANTE / MUSICA', color: '#2b4c7e' },
  AZIONE: { emoji: '⚡', label: 'AZIONE', color: '#d97706' },
  OGGETTO: { emoji: '📦', label: 'OGGETTO', color: '#7c5a37' },
  '18+ PICCANTE': { emoji: '🔥', label: '18+ PICCANTE', color: '#9e231b' },
};

function normalizeMimeItem(item) {
  if (!item) return { text: 'Mimo del barista', category: 'AZIONE' };
  if (typeof item === 'string') return { text: item, category: 'AZIONE' };
  return {
    text: String(item.text || 'Mimo del barista'),
    category: String(item.category || 'AZIONE').toUpperCase(),
  };
}

function shuffleTeams(teams) {
  const arr = [...teams];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildMimoSchedule(teams, mode) {
  const ordered = shuffleTeams(teams);
  const maxPlayers = Math.max(
    1,
    ...ordered.map((t) => Math.max(1, (t.players || []).length))
  );
  const rounds = mode === 'all' ? maxPlayers : 1;

  const list = [];
  for (let r = 0; r < rounds; r += 1) {
    ordered.forEach((team) => {
      const roster =
        team.players && team.players.length > 0
          ? team.players
          : [{ nickname: 'Giocatore 1' }];
      const mimeObj = roster[r % roster.length];
      list.push({
        roundNum: r + 1,
        roundsTotal: rounds,
        team,
        mimeName: mimeObj?.nickname || 'Giocatore 1',
      });
    });
  }
  return list;
}

export default function MimoRetrobottega({
  teams = [],
  phase = 1,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const maxPlayers = Math.max(
    1,
    ...teams.map((t) => Math.max(1, (t.players || []).length))
  );
  const deckKey = `mimo_phase_${phase}`;
  const pool =
    phase === 3
      ? mimoData.phase3
      : phase === 2
        ? mimoData.phase2
        : mimoData.phase1;

  const [mode, setMode] = useState('single'); // 'single' | 'all'
  const [schedule, setSchedule] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [stage, setStage] = useState('setup'); // 'setup' | 'prep' | 'active' | 'turn_done' | 'review'
  const [secondsLeft, setSecondsLeft] = useState(TURN_SECONDS);
  const [currentPrompt, setCurrentPrompt] = useState({ text: '', category: 'AZIONE' });
  const [turnPoints, setTurnPoints] = useState(0);
  const [passesUsed, setPassesUsed] = useState(0);
  const [passLockLeft, setPassLockLeft] = useState(0);
  const [scoresByTeam, setScoresByTeam] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );

  const currentTurn = schedule[turnIndex] || null;
  const currentTeam = currentTurn?.team || teams[0];

  const handleStartGame = () => {
    setSchedule(buildMimoSchedule(teams, mode));
    setTurnIndex(0);
    setScoresByTeam(teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {}));
    setStage('prep');
  };

  const drawNextPrompt = () => {
    const next = drawUnique(deckKey, pool);
    setCurrentPrompt(normalizeMimeItem(next));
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
        [currentTeam.id]: (prev[currentTeam.id] || 0) + turnPoints,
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
    if (turnIndex + 1 < schedule.length) {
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
        subtitle="Classifica in base al numero totale di mimi indovinati."
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SETUP PRE-AVVIO (1 turno a squadra vs Tutti i giocatori)
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-4">
        <div className="paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <Drama className="w-3.5 h-3.5" />
              DAL VIVO &bull; MIMO 18+ &bull; FASE {phase}
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-5xl text-[#1a1714] leading-tight mb-3">
            Scena da Retrobottega
          </h1>

          <p className="text-sm sm:text-base text-[#1a1714]/80 max-w-xl mx-auto mb-6">
            <strong>60 secondi</strong> a turno: solo il mimo estratto dal roster guarda il
            proiettore, i compagni di spalle devono indovinare più scene possibili!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl mx-auto mb-6 text-left">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`rounded-xl p-4 border-[3px] transition ${
                mode === 'single'
                  ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                  : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/45'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 font-pub-label font-bold text-lg uppercase">
                <Drama className="w-4 h-4 text-[#d97706]" />
                1 turno a squadra
              </div>
              <div className="font-pub-mono text-xs opacity-80 mt-1">
                Ritmo rapido: 1 manche da 60s per squadra ({teams.length} turni totali).
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('all')}
              className={`rounded-xl p-4 border-[3px] transition ${
                mode === 'all'
                  ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714] shadow-print-sm'
                  : 'bg-[#ebe0c5] text-[#1a1714] border-[#1a1714]/45'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 font-pub-label font-bold text-lg uppercase">
                <Users className="w-4 h-4 text-[#d97706]" />
                Tutti i giocatori
              </div>
              <div className="font-pub-mono text-xs opacity-80 mt-1">
                {maxPlayers} {maxPlayers === 1 ? 'turno' : 'turni'} a squadra ruotando tutti i nomi
                del roster!
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={handleStartGame}
            className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
          >
            <Play className="w-7 h-7 fill-current" />
            AVVIA MIMO
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-2">
      <div className="paper-card coaster-frame rounded-2xl p-5 sm:p-8 text-center">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-dashed border-[#1a1714]/25">
          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
            <Drama className="w-3.5 h-3.5" />
            MIMO RETROBOTTEGA &bull; FASE {phase}
          </span>
          <span className="font-pub-mono text-xs font-bold bg-[#1a1714] text-[#f3e9d2] px-3 py-1 rounded">
            GIRO {currentTurn?.roundNum}/{currentTurn?.roundsTotal} &bull; TURNO {turnIndex + 1}/
            {schedule.length}
          </span>
        </div>

        {/* SCHERMATA DI PREPARAZIONE */}
        {stage === 'prep' && (
          <div className="py-4 max-w-2xl mx-auto">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#111915] border-[3px] border-[#1a1714] shadow-print-ink flex items-center justify-center text-[#d97706] mb-3">
              <EyeOff className="w-7 h-7" />
            </div>

            <div className="font-pub-mono text-xs font-bold uppercase tracking-widest text-[#7c5a37] mb-1">
              Preparazione Turno (60 Secondi)
            </div>
            <h2
              className="font-pub-title font-black text-4xl sm:text-5xl leading-tight mb-2"
              style={{ color: currentTeam?.color }}
            >
              {currentTeam?.name}
            </h2>

            <div className="inline-block rounded-xl bg-[#d97706] text-[#1a1714] border-2 border-[#1a1714] px-5 py-1.5 font-pub-mono font-bold text-lg sm:text-xl mb-4">
              🎭 Al mimo: {currentTurn?.mimeName}
            </div>

            <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] border-2 border-[#1a1714] p-4 mb-6 shadow-print-sm">
              <p className="font-pub-label text-xl sm:text-2xl uppercase tracking-wide leading-snug">
                Squadra {currentTeam?.name} giratevi di spalle al proiettore!
                <br />
                <span className="text-[#d97706]">
                  Solo {currentTurn?.mimeName} deve guardare lo schermo.
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={startTurn}
              className="btn-print px-10 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl sm:text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-7 h-7 fill-current" />
              VIA AL MIMO!
            </button>
          </div>
        )}

        {/* TURNO ATTIVO 60s */}
        {stage === 'active' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div
                className={`inline-flex items-center gap-2.5 px-5 py-2 rounded-xl border-[3px] border-[#1a1714] font-pub-mono font-bold text-3xl ${
                  secondsLeft <= 10
                    ? 'bg-[#c83e2b] text-[#f3e9d2]'
                    : 'bg-[#1a1714] text-[#f3e9d2]'
                }`}
              >
                <Clock className="w-6 h-6 text-[#d97706]" />
                {secondsLeft}s
              </div>

              <div>
                <div
                  className="font-pub-title font-black text-2xl sm:text-3xl leading-none"
                  style={{ color: currentTeam?.color }}
                >
                  {currentTeam?.name}
                </div>
                <div className="font-pub-mono text-xs font-bold text-[#7c5a37] mt-1">
                  Al mimo: {currentTurn?.mimeName}
                </div>
              </div>

              <div className="px-5 py-2 rounded-xl bg-[#ebe0c5] border-[3px] border-[#1a1714] font-pub-mono font-bold text-2xl text-[#2f6f46]">
                +{turnPoints} PT
              </div>
            </div>

            <div className="rounded-2xl bg-[#111915] border-[3px] border-[#1a1714] shadow-print-sm px-6 py-8 sm:py-11 mb-6 min-h-[210px] flex flex-col items-center justify-center gap-3">
              {(() => {
                const catStyle = CATEGORY_STYLES[currentPrompt.category] || {
                  emoji: '🎭',
                  label: currentPrompt.category || 'MIMO',
                  color: '#d97706',
                };
                return (
                  <>
                    <span
                      className="vintage-stamp bg-[#f3e9d2] px-4 py-1 text-sm sm:text-base"
                      style={{ color: catStyle.color }}
                    >
                      {catStyle.emoji} {catStyle.label}
                    </span>
                    <div className="font-pub-mono text-[11px] text-[#d4c5a3]">
                      Puoi dire la categoria a voce prima di mimare!
                    </div>
                  </>
                );
              })()}
              <p className="font-pub-title font-black text-4xl sm:text-6xl text-[#f3e9d2] leading-tight mt-1">
                {currentPrompt.text}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
              <button
                type="button"
                onClick={handleGuessed}
                className="btn-print py-4 px-6 rounded-xl bg-[#2f6f46] hover:bg-[#265a38] text-[#f3e9d2] text-2xl font-bold inline-flex items-center justify-center gap-2.5"
              >
                <Check className="w-7 h-7" strokeWidth={3} />
                INDOVINATO (+1)
              </button>

              <button
                type="button"
                disabled={passLockLeft > 0}
                onClick={handlePass}
                className="btn-print py-4 px-6 rounded-xl bg-[#ebe0c5] hover:bg-[#e0d0ad] disabled:opacity-50 text-[#1a1714] text-2xl font-bold inline-flex items-center justify-center gap-2.5"
              >
                <SkipForward className="w-6 h-6" />
                {passLockLeft > 0
                  ? `ATTENDI ${passLockLeft}s...`
                  : passesUsed < FREE_PASSES
                    ? `PASSA (${FREE_PASSES - passesUsed} gratis)`
                    : 'PASSA (blocco 2s)'}
              </button>
            </div>

            <p className="font-pub-mono text-[11px] text-[#1a1714]/60 mt-3">
              Scorciatoie tastiera: SPAZIO / INVIO = Indovinato &bull; P / FRECCIA DX = Passa
            </p>
          </div>
        )}

        {/* FINE TURNO SQUADRA */}
        {stage === 'turn_done' && (
          <div className="py-6 max-w-xl mx-auto">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-4 py-1 text-sm mb-3">
              TEMPO SCADUTO!
            </span>
            <h2
              className="font-pub-title font-black text-4xl sm:text-5xl mt-3 mb-1"
              style={{ color: currentTeam?.color }}
            >
              {currentTeam?.name}
            </h2>
            <div className="font-pub-mono text-xs font-bold text-[#7c5a37]">
              Mimo del turno: {currentTurn?.mimeName} &bull; Totale squadra:{' '}
              {scoresByTeam[currentTeam?.id] || 0} pt
            </div>
            <div className="font-pub-mono font-bold text-6xl text-[#1a1714] my-4">
              +{turnPoints} <span className="text-2xl text-[#7c5a37]">mimi indovinati</span>
            </div>

            <button
              type="button"
              onClick={handleNextTeam}
              className="btn-print px-9 py-4 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-2xl font-bold inline-flex items-center gap-2.5 mt-2"
            >
              {turnIndex + 1 < schedule.length ? 'PROSSIMO TURNO' : 'VAI AL PODIO'}
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
