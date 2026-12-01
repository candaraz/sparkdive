import { startRun, updateGame } from './run.js';

/**
 * Reproducible screenshot states. `?shot=start|play|wave|gold|gameover&seed=N`
 * starts a real run with a fixed seed and lets a small autopilot play it through
 * the real update loop until the requested moment is on screen, then freezes.
 * Normal play never calls any of this.
 */
export function prepareScreenshotState(state, mode, seed, config) {
  if (mode === 'start') {
    state.screen = 'title';
    state.phase = 'idle';
    state.time = 0;
    state.wave = 0;
    state.score = 0;
    return;
  }

  startRun(state, config, seed);

  if (mode === 'play') {
    simulateUntil(
      state,
      config,
      (current) =>
        current.wave >= 5 &&
        current.waveBanner <= 0 &&
        current.goldFlash <= 0 &&
        current.missFlash <= 0 &&
        liveRingObjects(current) >= 5 &&
        current.score > 0,
      110,
      {},
    );
    return;
  }

  if (mode === 'wave') {
    simulateUntil(
      state,
      config,
      (current) =>
        current.wave >= 5 &&
        current.wave % 5 === 0 &&
        current.waveBanner > 0.6 &&
        current.waveBanner < 1.4 &&
        liveRingObjects(current) >= 4,
      90,
      {},
    );
    return;
  }

  if (mode === 'gold') {
    simulateUntil(
      state,
      config,
      (current) =>
        current.wave >= 2 &&
        current.waveBanner <= 0 &&
        current.goldFlash > 1.15 &&
        liveRingObjects(current) >= 3 &&
        current.score > 0,
      140,
      { dive: 'always' },
    );
    return;
  }

  if (mode === 'gameover') {
    simulateUntil(
      state,
      config,
      (current) => current.score >= 1400 && current.phase === 'playing',
      60,
      { dive: 'auto' },
    );
    simulateUntil(
      state,
      config,
      (current) => current.screen === 'gameover',
      25,
      { miss: true },
    );
  }
}

export function createAutoPilot(options = {}) {
  return function autoPilot(state, config) {
    if (state.phase !== 'playing') {
      return { axis: 0, targetX: null, diving: false };
    }
    const plane = config.player.y;
    const upcoming = state.rings
      .filter((ring) => !ring.resolved && ring.y > plane - 12)
      .sort((a, b) => a.y - b.y);
    const nextRing = upcoming[0];

    if (options.miss) {
      const escapeX = nextRing ? (nextRing.x > config.width / 2 ? 80 : config.width - 80) : 100;
      return { axis: 0, targetX: escapeX, diving: false };
    }

    if (!nextRing) {
      return {
        axis: 0,
        targetX: state.player.x,
        diving: options.dive === 'always',
      };
    }

    const diving =
      options.dive === 'always' ||
      (options.dive === 'auto' && nextRing.y - plane < 250);

    let targetX = nextRing.x;
    if (nextRing.driftAmplitude > 0) {
      const speed = nextRing.speed * (diving ? config.diveSpeed : 1);
      const travel = Math.max(0, nextRing.y - plane) / Math.max(1, speed);
      targetX =
        nextRing.baseX +
        Math.sin(nextRing.driftPhase + (nextRing.age + travel) * nextRing.driftSpeed) *
          nextRing.driftAmplitude;
    }

    return { axis: 0, targetX, diving };
  };
}

export function simulateUntil(state, config, predicate, maxSeconds, options = {}) {
  const pilot = createAutoPilot(options);
  const step = 1 / 120;
  let elapsed = 0;
  while (elapsed < maxSeconds) {
    if (predicate(state)) break;
    updateGame(state, step, pilot(state, config), config);
    elapsed += step;
    if (state.screen !== 'playing') break;
  }
  return predicate(state);
}

function liveRingObjects(state) {
  return state.rings.filter(
    (ring) => !ring.resolved && ring.y > -20 && ring.y < 880,
  ).length;
}
