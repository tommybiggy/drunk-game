import React, { useState, useEffect, useRef } from 'react';
import {
  Crosshair,
  Shield,
  Play,
  ArrowRight,
  Bot,
  AlertCircle,
  Sparkles,
  Flame,
} from 'lucide-react';
import { setGameState } from '../../firebase/roomService';
import { playDartThrow, playBalloonPop } from '../../utils/soundEngine';
import RankingReview from '../shared/RankingReview';

const CANVAS_SIZE = 580;
const CX = CANVAS_SIZE / 2;
const CY = CANVAS_SIZE / 2;
const BOARD_R = 228;

// Ordine reale in senso orario dei 20 spicchi delle freccette (partendo dalle ore 12 = 20)
const DART_SECTORS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

const RED_BALLOON_EFFECTS = [
  { id: 'bonus_15', label: '+15 punti nel minigioco!', short: '+15 pt extra', kind: 'points', value: 15 },
  {
    id: 'opponents_drink',
    label: 'Tutte le squadre avversarie bevono 1 shot / 2 sorsi!',
    short: 'Avversari bevono 1 shot / 2 sorsi',
    kind: 'drink_others',
  },
  {
    id: 'pass_bevuta',
    label: 'PASS BEVUTA ottenuto! Annulla il prossimo malus alcolico in questo gioco.',
    short: 'Pass Bevuta (Scudo)',
    kind: 'shield',
  },
  {
    id: 'extra_throw',
    label: 'TIRO EXTRA IMMEDIATO! Lo stesso giocatore rilancia subito!',
    short: 'Tiro Extra Immediato',
    kind: 'extra_throw',
  },
];

function getBlackBalloonEffects(phase) {
  return [
    {
      id: 'thrower_drink',
      label: 'Chi ha tirato beve 1 shot / 2 sorsi!',
      short: 'Chi tira beve 1 shot / 2 sorsi',
      kind: 'drink_self',
      isAlcoholic: true,
    },
    {
      id: 'team_drink',
      label: 'Tutta la tua squadra beve ½ shot / 1 sorso!',
      short: 'Tutta la squadra beve ½ shot / 1 sorso',
      kind: 'drink_team',
      isAlcoholic: true,
    },
    {
      id: 'team_choose_drink',
      label: 'La tua squadra sceglie chi beve 1 shot / 2 sorsi!',
      short: 'Squadra sceglie chi beve 1 shot / 2 sorsi',
      kind: 'drink_choose',
      isAlcoholic: true,
    },
    {
      id: 'score_malus',
      label:
        phase >= 3
          ? 'Punti di questo tiro ANNULLATI (Fase 3)!'
          : 'Punti di questo tiro DIMEZZATI!',
      short: phase >= 3 ? 'Punti tiro annullati' : 'Punti tiro dimezzati',
      kind: 'score_penalty',
      isAlcoholic: false,
    },
  ];
}

function createBalloons() {
  // 5 palloncini veloci: 3 Rossi (Bonus) e 2 Neri (Malus)
  const specs = ['red', 'black', 'red', 'black', 'red'];
  return specs.map((color, idx) => {
    const angle = (idx / specs.length) * Math.PI * 2 + Math.random();
    const dist = 50 + Math.random() * 120;
    const speed = 115 + Math.random() * 65;
    const dir = Math.random() * Math.PI * 2;
    return {
      id: `b_${idx}`,
      color,
      x: CX + Math.cos(angle) * dist,
      y: CY + Math.sin(angle) * dist,
      vx: Math.cos(dir) * speed,
      vy: Math.sin(dir) * speed,
      r: 23,
    };
  });
}

function scoreDartAt(x, y) {
  const dx = x - CX;
  const dy = y - CY;
  const dist = Math.hypot(dx, dy);
  const ratio = dist / BOARD_R;

  if (ratio <= 0.068) {
    return { points: 50, label: 'BULLSEYE! (50)' };
  }
  if (ratio <= 0.145) {
    return { points: 25, label: 'OUTER BULL (25)' };
  }
  if (ratio > 1.0) {
    return { points: 0, label: 'FUORI BERSAGLIO (0)' };
  }

  // Angolo con 0 in alto (ore 12), ruotato di +9° (mezza fetta)
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90 + 9;
  deg = ((deg % 360) + 360) % 360;
  const sectorIdx = Math.floor(deg / 18) % 20;
  const base = DART_SECTORS[sectorIdx];

  if (ratio >= 0.54 && ratio <= 0.635) {
    return { points: base * 3, label: `TRIPLO ${base}! (${base * 3})` };
  }
  if (ratio >= 0.91 && ratio <= 1.0) {
    return { points: base * 2, label: `DOPPIO ${base}! (${base * 2})` };
  }
  return { points: base, label: `SINGOLO ${base} (${base})` };
}

function drawDartboard(ctx) {
  // Sfondo sughero/legno vintage
  ctx.fillStyle = '#241c15';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Cornice esterna del bersaglio
  ctx.beginPath();
  ctx.arc(CX, CY, BOARD_R + 36, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1714';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#b08968';
  ctx.stroke();

  // 20 spicchi
  const sectorAngle = (Math.PI * 2) / 20;
  for (let i = 0; i < 20; i += 1) {
    const startAngle = -Math.PI / 2 - sectorAngle / 2 + i * sectorAngle;
    const endAngle = startAngle + sectorAngle;
    const isEven = i % 2 === 0;

    // Singolo principale
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.arc(CX, CY, BOARD_R, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = isEven ? '#1a1714' : '#f3e9d2';
    ctx.fill();

    // Anello Doppia (0.91 - 1.00)
    ctx.beginPath();
    ctx.arc(CX, CY, BOARD_R, startAngle, endAngle);
    ctx.arc(CX, CY, BOARD_R * 0.91, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = isEven ? '#c83e2b' : '#265a38';
    ctx.fill();

    // Anello Tripla (0.54 - 0.635)
    ctx.beginPath();
    ctx.arc(CX, CY, BOARD_R * 0.635, startAngle, endAngle);
    ctx.arc(CX, CY, BOARD_R * 0.54, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = isEven ? '#c83e2b' : '#265a38';
    ctx.fill();

    // Fili metallici divisori
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(CX + Math.cos(startAngle) * BOARD_R, CY + Math.sin(startAngle) * BOARD_R);
    ctx.strokeStyle = '#b08968';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Numeri sul bordo nero esterno
    const midAngle = startAngle + sectorAngle / 2;
    const numR = BOARD_R + 19;
    ctx.fillStyle = '#f3e9d2';
    ctx.font = 'bold 17px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      String(DART_SECTORS[i]),
      CX + Math.cos(midAngle) * numR,
      CY + Math.sin(midAngle) * numR
    );
  }

  // Cerchi fili metallici
  [0.54, 0.635, 0.91, 1.0].forEach((r) => {
    ctx.beginPath();
    ctx.arc(CX, CY, BOARD_R * r, 0, Math.PI * 2);
    ctx.strokeStyle = '#b08968';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Outer Bull (25)
  ctx.beginPath();
  ctx.arc(CX, CY, BOARD_R * 0.145, 0, Math.PI * 2);
  ctx.fillStyle = '#265a38';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#b08968';
  ctx.stroke();

  // Inner Bullseye (50)
  ctx.beginPath();
  ctx.arc(CX, CY, BOARD_R * 0.068, 0, Math.PI * 2);
  ctx.fillStyle = '#c83e2b';
  ctx.fill();
  ctx.stroke();
}

function drawBalloons(ctx, balloons) {
  balloons.forEach((b) => {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Filo del palloncino
    ctx.beginPath();
    ctx.moveTo(0, b.r);
    ctx.quadraticCurveTo(4, b.r + 10, -2, b.r + 19);
    ctx.strokeStyle = '#ebe0c5';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Corpo ovale palloncino
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r * 0.88, b.r, 0, 0, Math.PI * 2);
    ctx.fillStyle = b.color === 'red' ? '#c83e2b' : '#141210';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = b.color === 'red' ? '#f3e9d2' : '#d97706';
    ctx.stroke();

    // Riflesso disegnato
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.3, -b.r * 0.32, 4, 7, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,240,0.45)';
    ctx.fill();

    // Simbolo + o !
    ctx.fillStyle = '#f3e9d2';
    ctx.font = 'bold 17px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.color === 'red' ? '+' : '☠', 0, 2);

    ctx.restore();
  });
}

function drawAimLines(ctx, aimPhase, xVal, yVal, dartImpact) {
  const minPos = CX - BOARD_R * 1.06;
  const maxPos = CX + BOARD_R * 1.06;
  const xPx = minPos + xVal * (maxPos - minPos);
  const yPx = minPos + yVal * (maxPos - minPos);

  // Linea verticale (X)
  if (aimPhase === 'aim_x' || aimPhase === 'aim_y' || aimPhase === 'result') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xPx, 12);
    ctx.lineTo(xPx, CANVAS_SIZE - 12);
    ctx.strokeStyle = aimPhase === 'aim_x' ? '#fbbf24' : '#f3e9d2';
    ctx.lineWidth = aimPhase === 'aim_x' ? 4 : 2.5;
    if (aimPhase !== 'aim_x') ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();
  }

  // Linea orizzontale (Y)
  if (aimPhase === 'aim_y' || aimPhase === 'result') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(12, yPx);
    ctx.lineTo(CANVAS_SIZE - 12, yPx);
    ctx.strokeStyle = aimPhase === 'aim_y' ? '#ef4444' : '#f3e9d2';
    ctx.lineWidth = aimPhase === 'aim_y' ? 4 : 2.5;
    if (aimPhase !== 'aim_y') ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();
  }

  // Freccetta piantata all'incrocio
  if (dartImpact) {
    const { x, y, burstColor, progress } = dartImpact;
    // Onda d'urto esplosione
    if (burstColor && progress < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 14 + progress * 48, 0, Math.PI * 2);
      ctx.strokeStyle = burstColor;
      ctx.lineWidth = 4 * (1 - progress);
      ctx.stroke();
      ctx.restore();
    }

    // Freccetta illustrata (punta + alette)
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e9d2';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1a1714';
    ctx.stroke();

    // Asta e piume inclinate
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24, -24);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -18);
    ctx.lineTo(32, -22);
    ctx.lineTo(28, -32);
    ctx.lineTo(18, -18);
    ctx.fillStyle = '#c83e2b';
    ctx.fill();
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export default function FreccetteHost({
  room,
  roomCode,
  teams = [],
  phase = 1,
  isSandbox = false,
  doublePointsActive = false,
  onCompleteRanking,
}) {
  const [roundsTotal, setRoundsTotal] = useState(3);
  const [stage, setStage] = useState('setup'); // 'setup' | 'aim_x' | 'aim_y' | 'result' | 'review'
  const [roundNum, setRoundNum] = useState(1);
  const [teamIdx, setTeamIdx] = useState(0);
  const [scores, setScores] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [shields, setShields] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [playerCursor, setPlayerCursor] = useState(() =>
    teams.reduce((acc, t) => ({ ...acc, [t.id]: 0 }), {})
  );
  const [activeThrower, setActiveThrower] = useState({ id: null, nickname: '' });
  const [turnStepId, setTurnStepId] = useState('');
  const [lastOutcome, setLastOutcome] = useState(null);
  const [pendingExtraThrow, setPendingExtraThrow] = useState(false);

  // Ref animazione 60fps
  const canvasRef = useRef(null);
  const balloonsRef = useRef(createBalloons());
  const aimXRef = useRef(0.5);
  const aimYRef = useRef(0.5);
  const impactRef = useRef(null);
  const processedStepsRef = useRef(new Set());
  const stepCounterRef = useRef(0);

  const currentTeam = teams[teamIdx] || teams[0];
  const currentRealPlayers = (currentTeam?.players || []).filter((p) => !p.isDummy);
  const needsDummyControl = Boolean(currentTeam?.isDummy || currentRealPlayers.length === 0);

  // Helper per scegliere il giocatore di turno della squadra
  const pickThrowerForTeam = (team, cursorVal) => {
    const reals = (team?.players || []).filter((p) => !p.isDummy);
    const pool = reals.length > 0 ? reals : team?.players || [];
    if (pool.length === 0) {
      return { id: null, nickname: team?.name || 'Giocatore' };
    }
    const chosen = pool[cursorVal % pool.length];
    return { id: chosen.id, nickname: chosen.nickname };
  };

  // Pubblica stato live su Firebase per i telefoni
  const syncStateToFirebase = async ({
    nextStage,
    nextStepId,
    nextRound,
    nextTeam,
    nextThrower,
    nextScores,
    nextShields,
    outcome,
  }) => {
    const scoreboard = teams
      .map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        points: nextScores[t.id] || 0,
        shields: nextShields[t.id] || 0,
      }))
      .sort((a, b) => b.points - a.points);

    await setGameState(roomCode, {
      gameId: 'freccette-palloncini',
      stage: nextStage,
      axis: nextStage === 'aim_x' ? 'x' : nextStage === 'aim_y' ? 'y' : null,
      turnStepId: nextStepId,
      roundNum: nextRound,
      roundsTotal,
      activeTeamId: nextTeam?.id || null,
      activeTeamName: nextTeam?.name || '',
      activeTeamColor: nextTeam?.color || '#d97706',
      activePlayerId: nextThrower?.id || null,
      activePlayerName: nextThrower?.nickname || '',
      scoreboard,
      lastOutcome: outcome || null,
    });
  };

  const beginThrow = async ({
    rNum,
    tIdx,
    keepSameThrower = false,
    nextScores = scores,
    nextShields = shields,
    nextCursor = playerCursor,
  }) => {
    const team = teams[tIdx];
    const thrower = keepSameThrower
      ? activeThrower
      : pickThrowerForTeam(team, nextCursor[team.id] || 0);

    const updatedCursor = keepSameThrower
      ? nextCursor
      : { ...nextCursor, [team.id]: (nextCursor[team.id] || 0) + 1 };

    stepCounterRef.current += 1;
    const stepId = `dart_x_${stepCounterRef.current}_${Date.now()}`;

    balloonsRef.current = createBalloons();
    impactRef.current = null;
    aimXRef.current = Math.random();
    aimYRef.current = Math.random();

    setRoundNum(rNum);
    setTeamIdx(tIdx);
    setActiveThrower(thrower);
    setPlayerCursor(updatedCursor);
    setTurnStepId(stepId);
    setLastOutcome(null);
    setPendingExtraThrow(false);
    setStage('aim_x');

    await syncStateToFirebase({
      nextStage: 'aim_x',
      nextStepId: stepId,
      nextRound: rNum,
      nextTeam: team,
      nextThrower: thrower,
      nextScores,
      nextShields,
      outcome: null,
    });
  };

  // Blocca asse X -> passa ad asse Y
  const lockAxisX = async () => {
    if (stage !== 'aim_x') return;
    stepCounterRef.current += 1;
    const nextStepId = `dart_y_${stepCounterRef.current}_${Date.now()}`;
    setTurnStepId(nextStepId);
    setStage('aim_y');

    await syncStateToFirebase({
      nextStage: 'aim_y',
      nextStepId,
      nextRound: roundNum,
      nextTeam: currentTeam,
      nextThrower: activeThrower,
      nextScores: scores,
      nextShields: shields,
      outcome: null,
    });
  };

  // Blocca asse Y -> calcola lancio + eventuale palloncino colpito
  const lockAxisYAndThrow = async () => {
    if (stage !== 'aim_y') return;

    const minPos = CX - BOARD_R * 1.06;
    const maxPos = CX + BOARD_R * 1.06;
    const xPx = minPos + aimXRef.current * (maxPos - minPos);
    const yPx = minPos + aimYRef.current * (maxPos - minPos);

    const dartScore = scoreDartAt(xPx, yPx);
    playDartThrow();

    // Controlla collisione con uno dei palloncini
    const hitBalloon = balloonsRef.current.find(
      (b) => Math.hypot(xPx - b.x, yPx - b.y) <= b.r + 6
    );

    if (hitBalloon) {
      balloonsRef.current = balloonsRef.current.filter((b) => b.id !== hitBalloon.id);
      setTimeout(() => playBalloonPop(hitBalloon.color), 90);
    }

    let finalDartPoints = dartScore.points;
    let bonusPoints = 0;
    let balloonEffect = null;
    let shieldUsed = false;
    let extraThrow = false;

    const nextShields = { ...shields };

    if (hitBalloon) {
      if (hitBalloon.color === 'red') {
        const picked =
          RED_BALLOON_EFFECTS[Math.floor(Math.random() * RED_BALLOON_EFFECTS.length)];
        balloonEffect = { ...picked, balloonColor: 'red' };
        if (picked.kind === 'points') bonusPoints = picked.value;
        if (picked.kind === 'shield') {
          nextShields[currentTeam.id] = (nextShields[currentTeam.id] || 0) + 1;
        }
        if (picked.kind === 'extra_throw') {
          extraThrow = true;
        }
      } else {
        const blacks = getBlackBalloonEffects(phase);
        const picked = blacks[Math.floor(Math.random() * blacks.length)];
        if (picked.isAlcoholic && (nextShields[currentTeam.id] || 0) > 0) {
          nextShields[currentTeam.id] -= 1;
          shieldUsed = true;
          balloonEffect = {
            ...picked,
            balloonColor: 'black',
            label: 'PASS BEVUTA USATO — NESSUNO BEVE!',
            short: 'Scudo consumato!',
          };
        } else {
          balloonEffect = { ...picked, balloonColor: 'black' };
          if (picked.kind === 'score_penalty') {
            finalDartPoints = phase >= 3 ? 0 : Math.floor(finalDartPoints / 2);
          }
        }
      }
    }

    const totalGained = finalDartPoints + bonusPoints;
    const nextScores = {
      ...scores,
      [currentTeam.id]: (scores[currentTeam.id] || 0) + totalGained,
    };

    impactRef.current = {
      x: xPx,
      y: yPx,
      burstColor: hitBalloon
        ? hitBalloon.color === 'red'
          ? '#c83e2b'
          : '#d97706'
        : '#f3e9d2',
      progress: 0,
    };

    const outcomeObj = {
      teamId: currentTeam.id,
      teamName: currentTeam.name,
      throwerName: activeThrower.nickname,
      dartLabel: dartScore.label,
      baseDartPoints: dartScore.points,
      totalGained,
      balloonEffect,
      shieldUsed,
      extraThrow,
    };

    setScores(nextScores);
    setShields(nextShields);
    setLastOutcome(outcomeObj);
    setPendingExtraThrow(extraThrow);
    setStage('result');

    await syncStateToFirebase({
      nextStage: 'result',
      nextStepId: '',
      nextRound: roundNum,
      nextTeam: currentTeam,
      nextThrower: activeThrower,
      nextScores,
      nextShields,
      outcome: outcomeObj,
    });
  };

  // Ascolta l'azione STOP inviata dal telefono su Firebase (`gameActions/dart_stop_{turnStepId}`)
  useEffect(() => {
    if ((stage !== 'aim_x' && stage !== 'aim_y') || !turnStepId) return;
    const action = room?.gameActions?.[`dart_stop_${turnStepId}`];
    if (!action) return;
    if (processedStepsRef.current.has(turnStepId)) return;

    const expectedAxis = stage === 'aim_x' ? 'x' : 'y';
    if (action.turnStepId === turnStepId && action.axis === expectedAxis) {
      processedStepsRef.current.add(turnStepId);
      if (stage === 'aim_x') {
        lockAxisX();
      } else {
        lockAxisYAndThrow();
      }
    }
  }, [room?.gameActions, stage, turnStepId]);

  // Loop 60fps Canvas: bersaglio + palloncini veloci + linee di mira
  useEffect(() => {
    if (stage === 'setup' || stage === 'review') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const sweepSpeed = phase === 1 ? 0.42 : phase === 2 ? 0.56 : 0.72;
    let rafId = null;
    let prevTs = performance.now();
    let sweepPhaseX = Math.asin(Math.max(-1, Math.min(1, aimXRef.current * 2 - 1)));
    let sweepPhaseY = Math.asin(Math.max(-1, Math.min(1, aimYRef.current * 2 - 1)));

    const frame = (now) => {
      const dt = Math.min(0.05, (now - prevTs) / 1000);
      prevTs = now;

      // Muovi palloncini mentre si mira
      if (stage === 'aim_x' || stage === 'aim_y') {
        balloonsRef.current.forEach((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          const distFromCenter = Math.hypot(b.x - CX, b.y - CY);
          const maxR = BOARD_R - b.r;
          if (distFromCenter > maxR) {
            const nx = (b.x - CX) / distFromCenter;
            const ny = (b.y - CY) / distFromCenter;
            b.x = CX + nx * maxR;
            b.y = CY + ny * maxR;
            const dot = b.vx * nx + b.vy * ny;
            b.vx -= 2 * dot * nx;
            b.vy -= 2 * dot * ny;
          }
        });
      }

      if (stage === 'aim_x') {
        sweepPhaseX += dt * sweepSpeed * Math.PI * 2;
        aimXRef.current = 0.5 + 0.5 * Math.sin(sweepPhaseX);
      } else if (stage === 'aim_y') {
        sweepPhaseY += dt * sweepSpeed * Math.PI * 2;
        aimYRef.current = 0.5 + 0.5 * Math.sin(sweepPhaseY);
      } else if (stage === 'result' && impactRef.current) {
        impactRef.current.progress = Math.min(1, impactRef.current.progress + dt * 2.2);
      }

      drawDartboard(ctx);
      drawBalloons(ctx, balloonsRef.current);
      drawAimLines(ctx, stage, aimXRef.current, aimYRef.current, impactRef.current);

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stage, phase]);

  const handleNextAfterResult = async () => {
    if (pendingExtraThrow) {
      await beginThrow({
        rNum: roundNum,
        tIdx: teamIdx,
        keepSameThrower: true,
      });
      return;
    }

    if (teamIdx + 1 < teams.length) {
      await beginThrow({ rNum: roundNum, tIdx: teamIdx + 1 });
    } else if (roundNum < roundsTotal) {
      await beginThrow({ rNum: roundNum + 1, tIdx: 0 });
    } else {
      await setGameState(roomCode, {
        gameId: 'freccette-palloncini',
        stage: 'review',
      });
      setStage('review');
    }
  };

  const handleForceOrSimulateStop = () => {
    if (stage === 'aim_x') {
      processedStepsRef.current.add(turnStepId);
      lockAxisX();
    } else if (stage === 'aim_y') {
      processedStepsRef.current.add(turnStepId);
      lockAxisYAndThrow();
    }
  };

  if (stage === 'review') {
    const sorted = [...teams].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const rankedEntries = sorted.map((t) => ({
      team: t,
      numericScore: scores[t.id] || 0,
      metricLabel: `${scores[t.id] || 0} pt`,
    }));

    return (
      <RankingReview
        title="Podio — Freccette con Palloncini"
        subtitle={`Classifica finale dopo ${roundsTotal} ${roundsTotal === 1 ? 'giro' : 'giri'} al bersaglio.`}
        rankedEntries={rankedEntries}
        doublePointsActive={doublePointsActive}
        onConfirm={onCompleteRanking}
      />
    );
  }

  // =========================================================================
  // SCHERMATA PRE-AVVIO (con selettore 1 / 3 giri in Modalità Prova)
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="paper-card coaster-frame rounded-2xl p-7 sm:p-9 text-center">
          <div className="mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3.5 py-0.5 text-xs">
              <Crosshair className="w-3.5 h-3.5" />
              CON TELEFONO &bull; FRECCETTE CON PALLONCINI
            </span>
          </div>

          <h1 className="font-pub-title font-black text-4xl sm:text-6xl text-[#1a1714] leading-tight mb-3">
            Freccette con Palloncini
          </h1>

          <p className="text-base text-[#1a1714]/80 max-w-xl mx-auto mb-6">
            Ferma dal telefono prima la linea verticale <strong>(X)</strong> e poi quella orizzontale{' '}
            <strong>(Y)</strong>. Se becchi un palloncino prendi <strong>sia i punti del bersaglio sia l&apos;effetto!</strong>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6 text-left">
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#c83e2b] mb-1">
                🔴 Palloncini Rossi (Bonus)
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/80">
                +15 punti, Avversari bevono, Pass Bevuta (scudo) o Tiro Extra immediato!
              </p>
            </div>
            <div className="rounded-xl bg-[#ebe0c5] border-2 border-[#1a1714] p-4">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#1a1714] mb-1">
                ⚫ Palloncini Neri (Malus)
              </div>
              <p className="text-xs font-semibold text-[#1a1714]/80">
                Shot/sorsi per chi tira o squadra, oppure punti tiro dimezzati (annullati in Fase 3)!
              </p>
            </div>
          </div>

          {isSandbox && (
            <div className="mb-6 inline-flex items-center gap-2 bg-[#ebe0c5] p-1.5 rounded-xl border-2 border-[#1a1714]">
              <span className="font-pub-mono text-xs font-bold uppercase px-2 text-[#7c5a37]">
                Test Sandbox:
              </span>
              {[1, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRoundsTotal(n)}
                  className={`px-4 py-1.5 rounded-lg font-pub-label text-sm font-bold uppercase border-2 ${
                    roundsTotal === n
                      ? 'bg-[#1a1714] text-[#f3e9d2] border-[#1a1714]'
                      : 'bg-[#f3e9d2] text-[#1a1714] border-transparent'
                  }`}
                >
                  {n} {n === 1 ? 'Giro' : 'Giri'}
                </button>
              ))}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => beginThrow({ rNum: 1, tIdx: 0 })}
              className="btn-print px-10 py-5 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-3xl font-bold inline-flex items-center gap-3"
            >
              <Play className="w-8 h-8 fill-current" />
              INIZIA ({roundsTotal} {roundsTotal === 1 ? 'GIRO' : 'GIRI'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Colonna Sinistra: Bersaglio 60fps (7 col) */}
        <div className="lg:col-span-7 paper-card rounded-2xl p-4 sm:p-5 flex flex-col items-center">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
              GIRO {roundNum}/{roundsTotal} &bull; FASE {phase}
            </span>

            <span className="font-pub-mono text-xs font-bold px-3 py-1 rounded bg-[#1a1714] text-[#d97706]">
              {stage === 'aim_x'
                ? '1/2 — FERMA LINEA VERTICALE (X)'
                : stage === 'aim_y'
                  ? '2/2 — FERMA LINEA ORIZZONTALE (Y)'
                  : 'FRECCETTA PIANTATA!'}
            </span>
          </div>

          <div className="w-full max-w-[560px] rounded-2xl overflow-hidden border-[4px] border-[#1a1714] shadow-print-sm bg-[#241c15]">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="w-full h-auto block"
            />
          </div>

          {/* Controlli rapidi di sicurezza / Manichino sull'Host */}
          {(stage === 'aim_x' || stage === 'aim_y') && (
            <div className="w-full mt-3 flex flex-wrap items-center justify-between gap-2">
              {needsDummyControl ? (
                <button
                  type="button"
                  onClick={handleForceOrSimulateStop}
                  className="btn-print px-4 py-2 rounded-lg bg-[#d97706] text-[#1a1714] text-sm font-bold inline-flex items-center gap-2"
                >
                  <Bot className="w-4 h-4" />
                  Simula Manichino ({stage === 'aim_x' ? 'STOP X' : 'STOP Y'})
                </button>
              ) : (
                <span className="font-pub-mono text-xs text-[#7c5a37]">
                  In attesa del tocco sul telefono di <strong>{activeThrower.nickname}</strong>...
                </span>
              )}

              <button
                type="button"
                onClick={handleForceOrSimulateStop}
                className="px-3 py-1.5 rounded-lg border border-[#1a1714]/40 bg-[#ebe0c5] hover:bg-[#dfceaa] font-pub-mono text-[11px] font-bold text-[#1a1714] inline-flex items-center gap-1"
                title="Tasto di emergenza se il telefono perde rete"
              >
                <AlertCircle className="w-3.5 h-3.5 text-[#c83e2b]" />
                Forza STOP
              </button>
            </div>
          )}
        </div>

        {/* Colonna Destra: Giocatore di turno + Risultato tiro + Classifica (5 col) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card Turno Attivo */}
          <div
            className="paper-card rounded-2xl p-5"
            style={{ borderTopWidth: '8px', borderTopColor: currentTeam?.color }}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37]">
                Al tiro adesso
              </span>
              {(shields[currentTeam?.id] || 0) > 0 && (
                <span className="vintage-stamp text-[#2f6f46] bg-[#f3e9d2] px-2.5 py-0.5 text-[10px]">
                  <Shield className="w-3 h-3" />
                  PASS BEVUTA ATTIVO ({shields[currentTeam.id]})
                </span>
              )}
            </div>

            <h2 className="font-pub-title font-black text-3xl sm:text-4xl text-[#1a1714] leading-tight">
              Tocca a {activeThrower.nickname}
            </h2>
            <div
              className="font-pub-label font-bold text-xl uppercase mt-0.5"
              style={{ color: currentTeam?.color }}
            >
              Squadra {currentTeam?.name}
            </div>
          </div>

          {/* Card Risultato Lancio & Effetto Palloncino */}
          {stage === 'result' && lastOutcome && (
            <div className="paper-card coaster-frame rounded-2xl p-5">
              <div className="font-pub-mono text-xs font-bold uppercase text-[#7c5a37] mb-1">
                Esito del Lancio
              </div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <span className="font-pub-title font-black text-2xl text-[#1a1714]">
                  {lastOutcome.dartLabel}
                </span>
                <span className="font-pub-mono font-bold text-3xl text-[#2f6f46]">
                  +{lastOutcome.totalGained} pt
                </span>
              </div>

              {lastOutcome.balloonEffect && (
                <div
                  className={`rounded-xl border-2 border-[#1a1714] p-4 mb-4 ${
                    lastOutcome.shieldUsed
                      ? 'bg-[#2f6f46] text-[#f3e9d2]'
                      : lastOutcome.balloonEffect.balloonColor === 'red'
                        ? 'bg-[#d97706] text-[#1a1714]'
                        : 'bg-[#c83e2b] text-[#f3e9d2]'
                  }`}
                >
                  <div className="font-pub-mono text-xs font-bold uppercase mb-1 flex items-center gap-1.5">
                    {lastOutcome.shieldUsed ? (
                      <>
                        <Shield className="w-4 h-4" />
                        SCUDO ATTIVATO!
                      </>
                    ) : lastOutcome.balloonEffect.balloonColor === 'red' ? (
                      <>
                        <Sparkles className="w-4 h-4" />
                        PALLONCINO ROSSO ESPLOSO!
                      </>
                    ) : (
                      <>
                        <Flame className="w-4 h-4" />
                        PALLONCINO NERO ESPLOSO!
                      </>
                    )}
                  </div>
                  <div className="font-pub-title font-black text-xl leading-snug">
                    {lastOutcome.balloonEffect.label}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleNextAfterResult}
                className="w-full btn-print py-3.5 px-5 rounded-xl bg-[#1b2420] hover:bg-[#26382f] text-[#f3e9d2] text-xl font-bold inline-flex items-center justify-center gap-2"
              >
                {pendingExtraThrow
                  ? 'TIRO EXTRA IMMEDIATO!'
                  : teamIdx + 1 < teams.length || roundNum < roundsTotal
                    ? 'PROSSIMO LANCIO'
                    : 'VAI AL PODIO FINALE'}
                <ArrowRight className="w-5 h-5 text-[#d97706]" />
              </button>
            </div>
          )}

          {/* Classifica Live Minigioco */}
          <aside className="board-panel rounded-2xl p-5">
            <h3 className="font-pub-title font-bold text-2xl text-[#f3e9d2] mb-3 pb-2 border-b border-[#d4c5a3]/30">
              Punteggi Freccette
            </h3>
            <div className="space-y-2">
              {[...teams]
                .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))
                .map((t, idx) => (
                  <div
                    key={t.id}
                    className={`rounded-xl p-3 border-2 flex items-center justify-between gap-2 ${
                      t.id === currentTeam?.id
                        ? 'bg-[#f3e9d2] text-[#1a1714] border-[#d97706]'
                        : 'bg-[#111915] text-[#f3e9d2] border-[#d4c5a3]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-pub-mono text-xs font-bold opacity-70">
                        {idx + 1}°
                      </span>
                      <span
                        className="font-pub-title font-bold text-lg truncate"
                        style={{ color: t.id === currentTeam?.id ? '#1a1714' : t.color }}
                      >
                        {t.name}
                      </span>
                      {(shields[t.id] || 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#2f6f46] text-[#f3e9d2] font-pub-mono text-[10px] font-bold">
                          <Shield className="w-3 h-3" />
                          {shields[t.id]}
                        </span>
                      )}
                    </div>
                    <span className="font-pub-mono font-bold text-xl text-[#d97706]">
                      {scores[t.id] || 0} pt
                    </span>
                  </div>
                ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
