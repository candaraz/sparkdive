import { spawnFloatingText, spawnParticleBurst } from './effects.js';

/**
 * Scoring, life loss and the end of the run. A threaded ring scores its base
 * value; diving doubles it, a gold ring triples it, and both multiply. A
 * missed ring always costs exactly one life, flashes red, and the third loss
 * ends the run.
 */
export function awardRiskBonus(state, points, config) {
  if (!state.diving) return points;
  state.riskBonus = state.riskBonus + 1;
  return points * config.scoring.diveMultiplier;
}

export function threadGoldRing(state, ring) {
  state.goldFlash = 1.65;
  state.goldFlashText = 'GOLD RING x3';
  state.stats.gold += 1;
  spawnParticleBurst(state, ring.x, ring.y, {
    colors: ['#ffd34a', '#fff6c8', '#ffffff', '#ffb02e'],
    count: 30,
    speed: 330,
    life: 0.9,
    size: 4.2,
  });
}

export function checkGameOver(state, config) {
  if (state.lives > 0 || state.phase !== 'playing') return false;
  state.phase = 'dying';
  state.deathTimer = 1.15;
  state.shake = Math.max(state.shake, 22);
  state.audio?.playGameOver?.();
  return true;
}

export function registerRingThreaded(state, ring, config) {
  ring.resolved = true;
  ring.threaded = true;
  ring.fade = 0.55;

  const ringCount = ring.twin ? 2 : 1;
  let points = (config.scoring.base + state.wave * config.scoring.perWave) * ringCount;
  if (ring.gold) {
    points *= config.scoring.goldMultiplier;
    threadGoldRing(state, ring);
  }
  points = awardRiskBonus(state, points, config);
  points = Math.round(points);

  state.score += points;
  state.scorePulse = 0.35;
  state.stats.threaded += ringCount;
  spawnFloatingText(
    state,
    ring.x,
    ring.y - 34,
    `+${points}${state.diving ? '  x2' : ''}`,
    ring.gold ? '#ffd34a' : '#b9fdff',
  );
  spawnParticleBurst(state, ring.x, ring.y, {
    colors: ring.gold
      ? ['#ffd34a', '#ffe6a1', '#ffffff']
      : ['#5ff6ff', '#b9fdff', '#ffffff'],
    count: ring.gold ? 24 : 16,
    speed: ring.gold ? 310 : 240,
  });
  state.audio?.playThread?.(ring.gold);
}

export function registerRingMissed(state, ring) {
  ring.resolved = true;
  ring.missed = true;
  ring.fade = 1.5;
  state.lives = Math.max(0, state.lives - 1);
  state.missFlash = 1.45;
  state.missFlashText = 'MISSED RING';
  state.shake = Math.max(state.shake, 18);
  state.stats.missed += 1;
  spawnParticleBurst(state, ring.x, ring.y, {
    colors: ['#ff3b5c', '#ff8b6b', '#ffd0d8'],
    count: 28,
    speed: 300,
    life: 0.85,
    size: 4,
  });
  state.audio?.playMiss?.();
}

export function sparkThreadsRing(player, ring) {
  const tolerance = ring.innerRadius - player.radius * 0.75;
  if (ring.twin) {
    return (
      Math.abs(player.x - (ring.x - ring.twinOffset)) <= tolerance &&
      Math.abs(player.x - (ring.x + ring.twinOffset)) <= tolerance
    );
  }
  return Math.abs(player.x - ring.x) <= tolerance;
}

export function checkRingCrossings(state, config) {
  const plane = config.player.y;
  for (const ring of state.rings) {
    if (ring.resolved) continue;
    if (ring.prevY > plane && ring.y <= plane) {
      if (sparkThreadsRing(state.player, ring)) {
        registerRingThreaded(state, ring, config);
      } else {
        registerRingMissed(state, ring);
        if (checkGameOver(state, config)) break;
      }
    }
  }
}

export function finishGameOver(state, config) {
  state.phase = 'gameover';
  state.screen = 'gameover';
  state.best = Math.max(state.best, state.score);
  state.scorePulse = 0;
  saveBestScore(state.best, config);
}

export function loadBestScore(config) {
  try {
    const stored = window.localStorage.getItem(config.storageKey);
    const value = Number.parseInt(stored ?? '0', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score, config) {
  try {
    window.localStorage.setItem(config.storageKey, String(Math.max(0, Math.floor(score))));
  } catch {
    // Private browsing can refuse storage; the run still ends correctly.
  }
}
