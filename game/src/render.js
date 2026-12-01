import { createSeededRandom } from './random.js';
import { drawEffects } from './effects.js';

/**
 * All of SPARKDIVE's art, drawn with canvas paths: the deep indigo cavern and
 * its magenta crystals, amber and gold rings, the cyan spark with its trail,
 * the score / lives / wave HUD, wave banners and both title and game-over
 * screens. Nothing is loaded from outside the game.
 */
export function createRenderer(canvas, config) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const decor = buildCavernDecor(config);
  const titleRings = [
    { x: 250, baseY: 470, innerRadius: 52, thickness: 18, radius: 70, gold: false, phase: 0.4 },
    { x: 1032, baseY: 520, innerRadius: 44, thickness: 16, radius: 60, gold: true, phase: 2.1 },
    { x: 884, baseY: 168, innerRadius: 38, thickness: 14, radius: 52, gold: false, phase: 4.2 },
  ];

  function drawTitle(state) {
    drawCavern(state.time, 0);
    for (const decoration of titleRings) {
      const ring = {
        x: decoration.x,
        y: decoration.baseY + Math.sin(state.time * 0.55 + decoration.phase) * 12,
        innerRadius: decoration.innerRadius,
        thickness: decoration.thickness,
        radius: decoration.radius,
        twin: false,
        twinOffset: 0,
        gold: decoration.gold,
        threaded: false,
        missed: false,
        resolved: false,
        fade: 1,
      };
      paintRing(ring, 0.24, state.time);
    }

    const titleSpark = {
      x: 640,
      y: 116,
      visualY: 116,
      radius: 13,
      tilt: Math.sin(state.time * 1.4) * 0.08,
      trail: Array.from({ length: 14 }, (_, index) => ({
        x: 640 + Math.sin(state.time * 1.8 + index * 0.45) * 9,
        y: 116 - index * 7,
        age: index * 0.022,
      })),
    };
    drawSpark(titleSpark, state.time, false);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `900 112px ${config.font}`;
    ctx.letterSpacing = '6px';
    const titleGradient = ctx.createLinearGradient(390, 0, 890, 0);
    titleGradient.addColorStop(0, '#5ff6ff');
    titleGradient.addColorStop(0.48, '#f6f4ff');
    titleGradient.addColorStop(0.72, '#b9fdff');
    titleGradient.addColorStop(1, '#ff3fd0');
    ctx.shadowColor = 'rgba(95, 246, 255, 0.85)';
    ctx.shadowBlur = 38;
    ctx.fillStyle = titleGradient;
    ctx.fillText('SPARKDIVE', 640, 252);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(246, 244, 255, 0.35)';
    ctx.strokeText('SPARKDIVE', 640, 252);
    ctx.restore();

    drawText('Thread every glowing ring that rises — miss one and lose a life.', 640, 320, {
      size: 25,
      weight: 600,
      align: 'center',
      color: '#b9fdff',
      glow: '#5ff6ff',
      blur: 12,
    });

    drawText('ARROWS / MOUSE — steer the spark', 640, 388, {
      size: 21,
      weight: 600,
      align: 'center',
      color: 'rgba(246, 244, 255, 0.82)',
    });
    drawText('HOLD SPACE / MOUSE — dive for double points', 640, 422, {
      size: 21,
      weight: 600,
      align: 'center',
      color: 'rgba(246, 244, 255, 0.82)',
    });
    drawText('R — restart     ·     gold rings are narrow, worth triple', 640, 456, {
      size: 19,
      weight: 600,
      align: 'center',
      color: 'rgba(255, 211, 74, 0.82)',
    });

    const blink = 0.65 + 0.35 * Math.sin(state.time * 3.6);
    drawText('Press ENTER to dive', 640, 558, {
      size: 34,
      weight: 800,
      align: 'center',
      color: '#5ff6ff',
      glow: '#5ff6ff',
      blur: 24,
      alpha: blink,
      spacing: 2,
    });

    if (state.best > 0) {
      drawText(`BEST ${String(state.best).padStart(6, '0')}`, 640, 626, {
        size: 18,
        weight: 700,
        align: 'center',
        color: 'rgba(255, 230, 161, 0.7)',
        spacing: 3,
      });
    }
  }

  function drawPlay(state) {
    const shakeX = state.shake > 0 ? Math.sin(state.time * 83) * state.shake * 0.55 : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.time * 67) * state.shake * 0.4 : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawCavern(state.time, 0);
    for (const ring of state.rings) paintRing(ring, 1, state.time);
    drawSpark(state.player, state.time, state.diving);
    drawEffects(ctx, state, config.font);
    ctx.restore();

    drawHud(state);
  }

  function drawGameOver(state) {
    drawCavern(state.time, 0.45);

    ctx.save();
    ctx.globalAlpha = 0.32;
    for (const ring of state.rings) paintRing(ring, 0.8, state.time);
    drawSpark(state.player, state.time, false);
    ctx.restore();

    ctx.fillStyle = 'rgba(4, 1, 15, 0.58)';
    ctx.fillRect(0, 0, config.width, config.height);

    drawText('GAME OVER', 640, 222, {
      size: 88,
      weight: 900,
      align: 'center',
      color: '#ff5c7a',
      glow: '#ff3b5c',
      blur: 40,
      spacing: 5,
    });
    drawText('FINAL SCORE', 640, 302, {
      size: 19,
      weight: 700,
      align: 'center',
      color: 'rgba(185, 253, 255, 0.75)',
      spacing: 7,
    });
    drawText(String(state.score), 640, 408, {
      size: 108,
      weight: 900,
      align: 'center',
      color: '#f6f4ff',
      glow: '#5ff6ff',
      blur: 34,
    });
    drawText(`BEST ${String(state.best).padStart(6, '0')}`, 640, 474, {
      size: 26,
      weight: 800,
      align: 'center',
      color: '#ffd34a',
      glow: '#ffb02e',
      blur: 14,
      spacing: 2,
    });
    drawText(`WAVE REACHED ${state.wave}`, 640, 516, {
      size: 17,
      weight: 700,
      align: 'center',
      color: 'rgba(246, 244, 255, 0.55)',
      spacing: 3,
    });

    const blink = 0.6 + 0.4 * Math.sin(state.time * 3.4);
    drawText('Press R to restart', 640, 610, {
      size: 32,
      weight: 800,
      align: 'center',
      color: '#5ff6ff',
      glow: '#5ff6ff',
      blur: 22,
      alpha: blink,
      spacing: 2,
    });
  }

  function drawCavern(time, dim) {
    const background = ctx.createLinearGradient(0, 0, 0, config.height);
    background.addColorStop(0, '#04010f');
    background.addColorStop(0.38, '#0b0526');
    background.addColorStop(0.72, '#160a35');
    background.addColorStop(1, '#070219');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, config.width, config.height);

    drawGlow(180, 180, 420, 'rgba(255, 63, 208, 0.085)');
    drawGlow(1130, 560, 460, 'rgba(139, 31, 214, 0.11)');
    drawGlow(640, 40, 520, 'rgba(95, 246, 255, 0.05)');

    for (const crystal of decor.crystals) drawCrystal(crystal, time);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const mote of decor.dust) {
      const y = ((mote.y + time * mote.speed) % (config.height + 80)) - 40;
      const x = mote.x + Math.sin(time * 0.4 + mote.phase) * 10;
      const flicker = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + mote.phase));
      ctx.globalAlpha = mote.alpha * flicker;
      ctx.fillStyle = mote.color;
      ctx.beginPath();
      ctx.arc(x, y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const vignette = ctx.createRadialGradient(
      config.width / 2,
      config.height / 2,
      170,
      config.width / 2,
      config.height / 2,
      790,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, `rgba(2, 0, 10, ${0.56 + dim * 0.35})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, config.width, config.height);
  }

  function drawGlow(x, y, radius, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawCrystal(crystal, time) {
    const bob = Math.sin(time * crystal.speed + crystal.phase) * 7;
    ctx.save();
    ctx.translate(crystal.x, crystal.y + bob);
    ctx.rotate(crystal.rotation);
    const shard = ctx.createLinearGradient(0, -crystal.size, 0, crystal.size);
    shard.addColorStop(0, `hsla(${crystal.hue}, 100%, 78%, ${crystal.alpha})`);
    shard.addColorStop(0.5, `hsla(${crystal.hue - 12}, 95%, 55%, ${crystal.alpha * 0.75})`);
    shard.addColorStop(1, `hsla(${crystal.hue - 32}, 90%, 30%, ${crystal.alpha * 0.18})`);
    ctx.fillStyle = shard;
    ctx.strokeStyle = `hsla(${crystal.hue}, 100%, 82%, ${crystal.alpha * 0.8})`;
    ctx.lineWidth = 1.2;
    ctx.shadowColor = 'rgba(255, 63, 208, 0.55)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let index = 0; index < crystal.points.length; index += 1) {
      const point = crystal.points[index];
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = crystal.alpha * 0.7;
    ctx.strokeStyle = 'rgba(255, 220, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, crystal.size * 0.76);
    ctx.lineTo(crystal.size * 0.08, -crystal.size * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function paintRing(ring, opacity, time) {
    let alpha = opacity;
    if (ring.resolved) {
      alpha *= Math.max(0, Math.min(1, ring.fade / (ring.missed ? 0.9 : 0.3)));
    }
    if (alpha <= 0.01) return;

    let baseColor = '#ffb02e';
    let lightColor = '#ffe6a1';
    if (ring.gold) {
      baseColor = '#ffd34a';
      lightColor = '#fff6c8';
    }
    if (ring.threaded && !ring.gold) {
      baseColor = '#5ff6ff';
      lightColor = '#b9fdff';
    }
    if (ring.missed) {
      baseColor = '#ff3b5c';
      lightColor = '#ffd0d8';
    }

    const centers = ring.twin
      ? [ring.x - ring.twinOffset, ring.x + ring.twinOffset]
      : [ring.x];

    for (const centerX of centers) {
      ctx.save();
      ctx.translate(centerX, ring.y);
      const radius = ring.innerRadius + ring.thickness / 2;

      ctx.globalAlpha = alpha * 0.12;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = ring.thickness + 14;
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = ring.thickness;
      const gradient = ctx.createLinearGradient(-radius, -radius, radius, radius);
      gradient.addColorStop(0, baseColor);
      gradient.addColorStop(0.42, lightColor);
      gradient.addColorStop(0.7, baseColor);
      gradient.addColorStop(1, baseColor);
      ctx.strokeStyle = gradient;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = lightColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ring.innerRadius + 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, ring.innerRadius + ring.thickness - 1.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = lightColor;
      for (let notch = 0; notch < 6; notch += 1) {
        const angle = time * 0.55 + notch * (Math.PI / 3);
        const notchRadius = ring.innerRadius + ring.thickness + 4;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * notchRadius,
          Math.sin(angle) * notchRadius,
          ring.gold ? 2.4 : 1.8,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      if (ring.gold) {
        for (let sparkle = 0; sparkle < 4; sparkle += 1) {
          const angle = -time * 1.2 + sparkle * (Math.PI / 2);
          const sparkleRadius = ring.innerRadius + ring.thickness / 2;
          const x = Math.cos(angle) * sparkleRadius;
          const y = Math.sin(angle) * sparkleRadius;
          ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(time * 5 + sparkle));
          drawStar(x, y, 7, '#fff6c8');
        }
      }
      ctx.restore();
    }

    if (ring.twin) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.55;
      ctx.translate(ring.x, ring.y);
      ctx.rotate(time * 0.7);
      ctx.fillStyle = '#5ff6ff';
      ctx.shadowColor = '#5ff6ff';
      ctx.shadowBlur = 12;
      drawStar(0, 0, 8, '#5ff6ff');
      ctx.restore();
    }

    if (ring.missed) {
      drawText('MISSED RING', ring.x, ring.y - ring.radius - 16, {
        size: 16,
        weight: 800,
        align: 'center',
        color: '#ff3b5c',
        glow: '#ff3b5c',
        blur: 12,
        alpha: Math.min(1, ring.fade),
        spacing: 1,
      });
    }
  }

  function drawSpark(spark, time, diving) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let index = spark.trail.length - 1; index >= 0; index -= 1) {
      const point = spark.trail[index];
      const fade = Math.max(0, 1 - point.age / config.player.trailSeconds);
      if (fade <= 0) continue;
      const radius = spark.radius * (0.3 + fade * 0.75);
      ctx.globalAlpha = fade * 0.3;
      ctx.fillStyle = '#5ff6ff';
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    const halo = ctx.createRadialGradient(
      spark.x,
      spark.visualY,
      0,
      spark.x,
      spark.visualY,
      spark.radius * 4.2,
    );
    halo.addColorStop(0, 'rgba(246, 244, 255, 0.95)');
    halo.addColorStop(0.25, 'rgba(95, 246, 255, 0.7)');
    halo.addColorStop(0.65, 'rgba(95, 246, 255, 0.16)');
    halo.addColorStop(1, 'rgba(95, 246, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(spark.x, spark.visualY, spark.radius * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(spark.x, spark.visualY);
    ctx.rotate(spark.tilt);
    ctx.shadowColor = '#5ff6ff';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#f6f4ff';
    ctx.beginPath();
    ctx.moveTo(0, -spark.radius * 2.1);
    ctx.lineTo(spark.radius * 0.62, -spark.radius * 0.4);
    ctx.lineTo(spark.radius * 1.9, 0);
    ctx.lineTo(spark.radius * 0.62, spark.radius * 0.4);
    ctx.lineTo(0, spark.radius * 2.1);
    ctx.lineTo(-spark.radius * 0.62, spark.radius * 0.4);
    ctx.lineTo(-spark.radius * 1.9, 0);
    ctx.lineTo(-spark.radius * 0.62, -spark.radius * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5ff6ff';
    ctx.beginPath();
    ctx.arc(0, 0, spark.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (diving) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#5ff6ff';
      ctx.lineWidth = 2;
      for (let line = -2; line <= 2; line += 1) {
        if (line === 0) continue;
        const offset = line * 13;
        ctx.beginPath();
        ctx.moveTo(spark.x + offset, spark.visualY - 30 - Math.abs(offset) * 0.5);
        ctx.lineTo(spark.x + offset * 1.25, spark.visualY - 76 - Math.abs(offset) * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }
    void time;
  }

  function drawHud(state) {
    drawText('SCORE', 640, 30, {
      size: 16,
      weight: 700,
      align: 'center',
      color: 'rgba(185, 253, 255, 0.72)',
      spacing: 7,
    });

    const pulse = 1 + state.scorePulse * 0.12;
    ctx.save();
    ctx.translate(640, 88);
    ctx.scale(pulse, pulse);
    drawText(String(state.score).padStart(5, '0'), 0, 0, {
      size: 62,
      weight: 900,
      align: 'center',
      color: '#f6f4ff',
      glow: 'rgba(95, 246, 255, 0.9)',
      blur: 24,
      spacing: 3,
    });
    ctx.restore();

    drawText(`WAVE ${state.wave}`, 30, 56, {
      size: 30,
      weight: 900,
      color: '#f6f4ff',
      glow: '#ff3fd0',
      blur: 16,
      spacing: 2,
    });
    const bestSoFar = Math.max(state.best, state.score);
    drawText(`BEST ${String(bestSoFar).padStart(5, '0')}`, 31, 86, {
      size: 15,
      weight: 700,
      color: 'rgba(255, 230, 161, 0.72)',
      spacing: 2,
    });

    drawText('LIVES', 1248, 30, {
      size: 15,
      weight: 700,
      align: 'right',
      color: 'rgba(185, 253, 255, 0.72)',
      spacing: 4,
    });
    for (let index = 0; index < config.lives; index += 1) {
      drawSparkIcon(1138 + index * 44, 60, 14, index < state.lives, state.time);
    }

    if (state.diving) {
      drawText('DIVE x2', 640, 126, {
        size: 21,
        weight: 800,
        align: 'center',
        color: '#5ff6ff',
        glow: '#5ff6ff',
        blur: 16,
        spacing: 2,
        alpha: 0.75 + 0.25 * Math.sin(state.time * 8),
      });
    }

    drawWaveBanner(state);
    drawGoldFlash(state);
    drawMissFlash(state);
  }

  function drawWaveBanner(state) {
    if (state.waveBanner <= 0) return;
    const age = config.waves.bannerSeconds - state.waveBanner;
    const alpha = Math.min(1, Math.max(0, age / 0.18), Math.max(0, state.waveBanner / 0.65));
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const band = ctx.createLinearGradient(0, 0, config.width, 0);
    band.addColorStop(0, 'rgba(11, 5, 38, 0)');
    band.addColorStop(0.2, 'rgba(11, 5, 38, 0.82)');
    band.addColorStop(0.8, 'rgba(11, 5, 38, 0.82)');
    band.addColorStop(1, 'rgba(11, 5, 38, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 140, config.width, 84);

    const rule = ctx.createLinearGradient(140, 0, config.width - 140, 0);
    rule.addColorStop(0, 'rgba(95, 246, 255, 0)');
    rule.addColorStop(0.5, 'rgba(95, 246, 255, 0.75)');
    rule.addColorStop(1, 'rgba(95, 246, 255, 0)');
    ctx.fillStyle = rule;
    ctx.fillRect(140, 143, config.width - 280, 1.5);
    ctx.fillRect(140, 219, config.width - 280, 1.5);

    drawText(state.waveBannerText, 640, 194, {
      size: 38,
      weight: 900,
      align: 'center',
      color: '#f6f4ff',
      glow: '#5ff6ff',
      blur: 22,
      spacing: 3,
    });
    ctx.restore();
  }

  function drawGoldFlash(state) {
    if (state.goldFlash <= 0) return;
    const alpha = Math.min(1, state.goldFlash / 0.3);
    drawText('GOLD RING x3', 640, 246, {
      size: 40,
      weight: 900,
      align: 'center',
      color: '#ffd34a',
      glow: '#ffb02e',
      blur: 26,
      alpha,
      spacing: 3,
    });
    drawText('TRIPLE POINTS', 640, 272, {
      size: 13,
      weight: 700,
      align: 'center',
      color: 'rgba(255, 246, 200, 0.78)',
      alpha,
      spacing: 4,
    });
  }

  function drawMissFlash(state) {
    if (state.missFlash <= 0) return;
    const alpha = Math.min(1, state.missFlash / 0.3);
    drawText('MISSED RING', 640, 280, {
      size: 34,
      weight: 900,
      align: 'center',
      color: '#ff3b5c',
      glow: '#ff3b5c',
      blur: 22,
      alpha,
      spacing: 3,
    });
  }

  function drawSparkIcon(x, y, size, filled, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2 + x) * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.56, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.56, 0);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = '#5ff6ff';
      ctx.shadowColor = '#5ff6ff';
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f6f4ff';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(95, 246, 255, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.28, y - size * 0.28);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size * 0.28, y + size * 0.28);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size * 0.28, y + size * 0.28);
    ctx.lineTo(x - size, y);
    ctx.lineTo(x - size * 0.28, y - size * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  function drawText(text, x, y, options = {}) {
    ctx.save();
    ctx.font = `${options.weight ?? 700} ${options.size ?? 24}px ${config.font}`;
    ctx.textAlign = options.align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.letterSpacing = `${options.spacing ?? 0}px`;
    ctx.globalAlpha = options.alpha ?? 1;
    ctx.fillStyle = options.color ?? '#f6f4ff';
    if (options.glow) {
      ctx.shadowColor = options.glow;
      ctx.shadowBlur = options.blur ?? 18;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  return { drawTitle, drawPlay, drawGameOver };
}

function buildCavernDecor(config) {
  const random = createSeededRandom(config.decorSeed);
  const crystals = [];
  for (let index = 0; index < 26; index += 1) {
    const leftSide = index % 2 === 0;
    const size = random.range(42, 152);
    const points = [];
    const vertexCount = 5 + Math.floor(random.range(0, 3));
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      const angle = (vertex / vertexCount) * Math.PI * 2 - Math.PI / 2;
      const radius = size * random.range(0.48, 1);
      points.push({
        x: Math.cos(angle) * radius * 0.42,
        y: Math.sin(angle) * radius,
      });
    }
    crystals.push({
      x: leftSide ? random.range(-40, 250) : random.range(1030, 1320),
      y: random.range(-40, 780),
      size,
      rotation: random.range(-0.35, 0.35),
      hue: random.range(286, 330),
      alpha: random.range(0.1, 0.27),
      phase: random.range(0, Math.PI * 2),
      speed: random.range(0.5, 1.4),
      points,
    });
  }

  const dust = [];
  for (let index = 0; index < 90; index += 1) {
    dust.push({
      x: random.range(0, config.width),
      y: random.range(0, config.height + 80),
      size: random.range(0.7, 2.1),
      alpha: random.range(0.12, 0.42),
      speed: random.range(8, 36),
      phase: random.range(0, Math.PI * 2),
      color: random.chance(0.7) ? 'rgba(95, 246, 255, 0.8)' : 'rgba(255, 63, 208, 0.7)',
    });
  }

  return { crystals, dust };
}
