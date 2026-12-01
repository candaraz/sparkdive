/**
 * The one configuration object every part of SPARKDIVE reads: the canvas, the
 * spark, the rings, scoring, wave pacing and the palette. Tuning constants live
 * here so the rest of the game describes behaviour instead of magic numbers.
 */
export function createGameConfig() {
  return {
    width: 1280,
    height: 720,
    decorSeed: 20261201,
    lives: 3,
    diveSpeed: 1.9,
    player: {
      y: 300,
      radius: 11,
      speed: 940,
      bobHeight: 4,
      trailSeconds: 0.34,
      trailPoints: 30,
    },
    ring: {
      baseInner: 54,
      baseThickness: 20,
      goldInner: 37,
      goldThickness: 13,
      twinInner: 58,
      twinThickness: 18,
      twinOffset: 32,
      spawnY: 790,
      removeY: -170,
    },
    scoring: {
      base: 100,
      perWave: 10,
      diveMultiplier: 2,
      goldMultiplier: 3,
    },
    waves: {
      firstInterval: 0.92,
      intervalDecay: 0.016,
      minimumInterval: 0.34,
      firstSpeed: 168,
      speedPerWave: 8,
      maximumSpeed: 430,
      countBase: 10,
      countPerWave: 2,
      maximumCount: 36,
      bannerSeconds: 2.6,
      gapSeconds: 0.9,
    },
    colors: {
      void: '#04010f',
      deep: '#0b0526',
      mid: '#170a36',
      cyan: '#5ff6ff',
      cyanSoft: '#b9fdff',
      cyanDim: 'rgba(95, 246, 255, 0.35)',
      amber: '#ffb02e',
      amberLight: '#ffe6a1',
      gold: '#ffd34a',
      goldLight: '#fff6c8',
      magenta: '#ff3fd0',
      magentaDeep: '#8b1fd6',
      red: '#ff3b5c',
      white: '#f6f4ff',
    },
    font: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
    storageKey: 'sparkdive-best-score',
  };
}
