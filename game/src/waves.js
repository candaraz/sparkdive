/**
 * Ring spawning and wave pacing. Five readable patterns cycle as the waves
 * rise: single rings, staggered pairs, drifting rings, overlapping double
 * rings with one narrow shared gap, then faster streams. Every position is
 * chosen close enough to the last one that the player can always reach it,
 * even while diving.
 */
export function spawnWave(state, random, config) {
  state.wave += 1;
  state.wavePattern = patternForWave(state.wave);
  state.waveName = wavePatternName(state.wavePattern);
  state.waveBanner = config.waves.bannerSeconds;
  state.waveBannerText = `WAVE ${state.wave} — ${state.waveName}`;
  state.spawnsLeft = waveRingBudget(state.wave, config);
  state.waveSpeed = waveRingSpeed(state.wave, state.wavePattern, config);
  state.waveInterval = waveSpawnInterval(state.wave, state.wavePattern, config);
  state.spawnTimer = 0.32;
  state.waveClearTimer = config.waves.gapSeconds;
  state.lastRingX = state.player.x;
  state.audio?.playWave?.();
}

export function patternForWave(wave) {
  const safeWave = Math.max(1, Math.floor(wave));
  return (safeWave - 1) % 5;
}

export function wavePatternName(pattern) {
  const names = [
    'THE RINGS RISE',
    'STAGGERED PAIRS',
    'THE RINGS DRIFT',
    'DOUBLE GAP',
    'FASTER STREAMS',
  ];
  return names[pattern] ?? names[0];
}

export function waveRingBudget(wave, config) {
  const count = Math.min(
    config.waves.maximumCount,
    config.waves.countBase + Math.max(1, wave) * config.waves.countPerWave,
  );
  return count % 2 === 0 ? count : count + 1;
}

export function waveRingSpeed(wave, pattern, config) {
  let speed = Math.min(
    config.waves.maximumSpeed,
    config.waves.firstSpeed + Math.max(1, wave) * config.waves.speedPerWave,
  );
  if (pattern === 4) speed *= 1.14;
  if (pattern === 3) speed *= 0.96;
  return speed;
}

export function waveSpawnInterval(wave, pattern, config) {
  let interval = Math.max(
    config.waves.minimumInterval,
    config.waves.firstInterval - Math.max(1, wave) * config.waves.intervalDecay,
  );
  if (pattern === 1) interval *= 1.22;
  if (pattern === 3) interval *= 1.32;
  if (pattern === 4) interval *= 0.54;
  return interval;
}

function goldChanceForWave(wave) {
  return Math.min(0.3, 0.1 + Math.max(1, wave) * 0.012);
}

function ringMargin(config, innerRadius, thickness, twinOffset, driftAmplitude) {
  return innerRadius + thickness + twinOffset + driftAmplitude + 26;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function spawnRing(state, random, config, overrides = {}) {
  const twin = overrides.twin === true;
  const gold =
    overrides.gold === undefined
      ? !twin && random.chance(goldChanceForWave(state.wave))
      : overrides.gold;
  const innerRadius = gold ? config.ring.goldInner : twin ? config.ring.twinInner : config.ring.baseInner;
  const thickness = gold
    ? config.ring.goldThickness
    : twin
      ? config.ring.twinThickness
      : config.ring.baseThickness;
  const twinOffset = twin ? config.ring.twinOffset : 0;
  const drift = !gold && !twin && state.wavePattern === 2;
  const driftAmplitude = drift ? Math.min(132, 54 + state.wave * 4) : 0;
  const margin = ringMargin(config, innerRadius, thickness, twinOffset, driftAmplitude);
  const previousX = Number.isFinite(state.lastRingX) ? state.lastRingX : config.width / 2;

  let x;
  if (Number.isFinite(overrides.x)) {
    x = overrides.x;
  } else if (drift) {
    x = previousX + random.range(-230, 230);
  } else {
    const reach = 340 + Math.min(180, state.wave * 8);
    const low = Math.max(margin, previousX - reach);
    const high = Math.min(config.width - margin, previousX + reach);
    x = low <= high ? random.range(low, high) : random.range(margin, config.width - margin);
  }
  x = clamp(x, margin, config.width - margin);

  const ring = {
    id: state.nextRingId,
    x,
    baseX: x,
    y: Number.isFinite(overrides.y) ? overrides.y : config.ring.spawnY + random.range(-8, 18),
    innerRadius,
    thickness,
    radius: innerRadius + thickness,
    gold,
    twin,
    twinOffset,
    driftAmplitude,
    driftPhase: random.range(0, Math.PI * 2),
    driftSpeed: random.range(0.72, 1.24),
    speed:
      state.waveSpeed *
      (gold ? 1.04 : 1) *
      (twin ? 0.94 : 1) *
      random.range(0.97, 1.03),
    age: 0,
    prevY: 0,
    resolved: false,
    threaded: false,
    missed: false,
    fade: 1,
  };
  ring.prevY = ring.y;
  state.nextRingId += 1;
  state.lastRingX = x;
  state.rings.push(ring);
  return ring;
}

export function spawnRingBurst(state, random, config) {
  if (state.spawnsLeft <= 0) return;
  const pattern = state.wavePattern;

  if (pattern === 1 && state.spawnsLeft >= 2) {
    state.spawnsLeft -= 2;
    const first = spawnRing(state, random, config);
    const side = random.chance(0.5) ? -1 : 1;
    spawnRing(state, random, config, {
      x: first.x + side * random.range(320, 420),
      y: config.ring.spawnY + random.range(150, 185),
    });
    return;
  }

  if (pattern === 3 && state.spawnsLeft >= 2) {
    state.spawnsLeft -= 2;
    spawnRing(state, random, config, { twin: true });
    return;
  }

  state.spawnsLeft -= 1;
  spawnRing(state, random, config);
}

export function updateRings(state, dt, config) {
  const diveFactor = state.diving ? config.diveSpeed : 1;
  for (let index = state.rings.length - 1; index >= 0; index -= 1) {
    const ring = state.rings[index];
    ring.age += dt;
    if (ring.driftAmplitude > 0) {
      ring.x =
        ring.baseX +
        Math.sin(ring.driftPhase + ring.age * ring.driftSpeed) * ring.driftAmplitude;
    }
    ring.prevY = ring.y;
    ring.y -= ring.speed * diveFactor * dt;
    if (ring.resolved) ring.fade -= dt;
    if (ring.y < config.ring.removeY || (ring.resolved && ring.fade <= 0)) {
      state.rings.splice(index, 1);
    }
  }
}
