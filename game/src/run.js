import { createSpark, updateSpark } from './player.js';
import { spawnRingBurst, spawnWave, updateRings } from './waves.js';
import { checkRingCrossings, finishGameOver } from './scoring.js';
import { updateEffects } from './effects.js';
import { createSeededRandom } from './random.js';

/**
 * The run's state and its update order. One frame starts the spark, lets the
 * wave spawner place rings, moves them, resolves the rings that crossed the
 * spark's dive line, advances the wave when it is cleared, and finally updates
 * particles and the death pause before the game-over screen.
 */
export function createRunState(config, best = 0) {
  return {
    screen: 'title',
    phase: 'idle',
    time: 0,
    runTime: 0,
    seed: 0,
    score: 0,
    best,
    lives: config.lives,
    wave: 0,
    rings: [],
    particles: [],
    floaters: [],
    player: createSpark(config),
    waveBanner: 0,
    waveBannerText: '',
    waveName: '',
    wavePattern: 0,
    spawnsLeft: 0,
    spawnTimer: 0,
    waveInterval: 1,
    waveSpeed: 180,
    waveClearTimer: config.waves.gapSeconds,
    lastRingX: config.width / 2,
    nextRingId: 1,
    diving: false,
    wasDiving: false,
    goldFlash: 0,
    goldFlashText: '',
    missFlash: 0,
    missFlashText: '',
    scorePulse: 0,
    shake: 0,
    riskBonus: 0,
    deathTimer: 0,
    stats: { threaded: 0, missed: 0, gold: 0 },
    audio: null,
    rng: null,
    fxRandom: createSeededRandom(config.decorSeed),
  };
}

export function startRun(state, config, seed) {
  const runSeed = seed >>> 0;
  state.screen = 'playing';
  state.phase = 'playing';
  state.time = 0;
  state.runTime = 0;
  state.seed = runSeed;
  state.score = 0;
  state.lives = config.lives;
  state.wave = 0;
  state.rings = [];
  state.particles = [];
  state.floaters = [];
  state.player = createSpark(config);
  state.waveBanner = 0;
  state.waveBannerText = '';
  state.waveName = '';
  state.wavePattern = 0;
  state.spawnsLeft = 0;
  state.spawnTimer = 0;
  state.waveClearTimer = config.waves.gapSeconds;
  state.lastRingX = config.width / 2;
  state.nextRingId = 1;
  state.diving = false;
  state.wasDiving = false;
  state.goldFlash = 0;
  state.goldFlashText = '';
  state.missFlash = 0;
  state.missFlashText = '';
  state.scorePulse = 0;
  state.shake = 0;
  state.riskBonus = 0;
  state.deathTimer = 0;
  state.stats = { threaded: 0, missed: 0, gold: 0 };
  state.rng = createSeededRandom(runSeed);
  state.fxRandom = createSeededRandom((runSeed ^ 0x9e3779b9) >>> 0);
  spawnWave(state, state.rng, config);
}

export function updateGame(state, dt, controls, config) {
  if (state.screen !== 'playing') return;

  state.time += dt;
  state.runTime += dt;
  state.diving = Boolean(controls.diving);
  if (state.diving && !state.wasDiving) state.audio?.playDive?.();
  state.wasDiving = state.diving;

  updateSpark(state.player, dt, controls, config);

  state.waveBanner = Math.max(0, state.waveBanner - dt);
  state.goldFlash = Math.max(0, state.goldFlash - dt);
  state.missFlash = Math.max(0, state.missFlash - dt);
  state.scorePulse = Math.max(0, state.scorePulse - dt * 2.8);

  if (state.phase === 'playing') {
    if (state.spawnsLeft > 0) {
      state.spawnTimer -= dt;
      let guard = 0;
      while (state.spawnTimer <= 0 && state.spawnsLeft > 0 && guard < 8) {
        spawnRingBurst(state, state.rng, config);
        state.spawnTimer += state.waveInterval * (state.diving ? 0.94 : 1);
        guard += 1;
      }
    }

    updateRings(state, dt, config);
    checkRingCrossings(state, config);

    if (state.phase === 'playing') {
      const everyRingResolved = state.rings.every((ring) => ring.resolved);
      if (state.spawnsLeft === 0 && everyRingResolved) {
        state.waveClearTimer -= dt;
        if (state.waveClearTimer <= 0) {
          spawnWave(state, state.rng, config);
        }
      } else {
        state.waveClearTimer = config.waves.gapSeconds;
      }
    }
  } else if (state.phase === 'dying') {
    updateRings(state, dt, config);
    state.deathTimer -= dt;
    if (state.deathTimer <= 0) finishGameOver(state, config);
  }

  updateEffects(state, dt);
}
