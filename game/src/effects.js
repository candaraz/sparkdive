/**
 * Visual feedback that never changes the rules: a particle burst for every
 * threaded or missed ring, a rising score number, and the short screen shake
 * that makes a lost life unmistakable.
 */
export function spawnParticleBurst(state, x, y, options = {}) {
  const colors = options.colors ?? ['#5ff6ff', '#b9fdff', '#ffffff'];
  const count = options.count ?? 18;
  const speed = options.speed ?? 260;
  const life = options.life ?? 0.7;
  const size = options.size ?? 3.5;
  const gravity = options.gravity ?? 80;

  for (let i = 0; i < count; i += 1) {
    const angle = randomRange(state, 0, Math.PI * 2);
    const velocity = randomRange(state, speed * 0.25, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      gravity,
      drag: randomRange(state, 1.6, 3.4),
      size: randomRange(state, size * 0.5, size * 1.4),
      life: randomRange(state, life * 0.55, life),
      maxLife: life,
      color: colors[Math.floor(randomRange(state, 0, colors.length)) % colors.length],
    });
  }
}

export function spawnFloatingText(state, x, y, text, color) {
  state.floaters.push({
    x,
    y,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
  });
}

export function updateEffects(state, dt) {
  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.life -= dt;
    if (particle.life <= 0) {
      state.particles.splice(index, 1);
      continue;
    }
    particle.vx *= Math.max(0, 1 - particle.drag * dt);
    particle.vy *= Math.max(0, 1 - particle.drag * dt);
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }

  for (let index = state.floaters.length - 1; index >= 0; index -= 1) {
    const floater = state.floaters[index];
    floater.life -= dt;
    floater.y -= 48 * dt;
    if (floater.life <= 0) state.floaters.splice(index, 1);
  }

  state.shake = Math.max(0, state.shake - dt * 34);
}

export function drawEffects(ctx, state, fontFamily) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const particle of state.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * (0.45 + alpha), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const floater of state.floaters) {
    const alpha = Math.max(0, floater.life / floater.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = floater.color;
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.restore();
}

function randomRange(state, min, max) {
  if (state.fxRandom) return state.fxRandom.range(min, max);
  return min + Math.random() * (max - min);
}
