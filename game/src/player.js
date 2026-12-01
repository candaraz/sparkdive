/**
 * The player's spark: steering, the dive readout state and the short glowing
 * trail that lets the player read their own motion. Mouse steering is applied
 * directly on the frame it arrives; arrow steering moves at a fixed speed, so
 * both answer immediately.
 */
export function createSpark(config) {
  return {
    x: config.width / 2,
    y: config.player.y,
    visualY: config.player.y,
    radius: config.player.radius,
    velocityX: 0,
    tilt: 0,
    clock: 0,
    trail: [],
  };
}

export function updateSpark(spark, dt, controls, config) {
  const previousX = spark.x;
  spark.clock += dt;

  if (controls.targetX !== null && controls.targetX !== undefined) {
    spark.x = controls.targetX;
  } else if (controls.axis !== 0) {
    spark.x += controls.axis * config.player.speed * dt;
  }

  const minX = spark.radius + 28;
  const maxX = config.width - spark.radius - 28;
  spark.x = Math.max(minX, Math.min(maxX, spark.x));

  spark.velocityX = dt > 0 ? (spark.x - previousX) / dt : 0;
  const targetTilt = Math.max(-0.45, Math.min(0.45, spark.velocityX / 2400));
  spark.tilt += (targetTilt - spark.tilt) * Math.min(1, dt * 14);
  spark.visualY = spark.y + Math.sin(spark.clock * 2.4) * config.player.bobHeight;

  spark.trail.unshift({ x: spark.x, y: spark.visualY, age: 0 });
  for (const point of spark.trail) point.age += dt;
  const trailLimit = Math.min(config.player.trailPoints, Math.ceil(config.player.trailSeconds * 120) + 2);
  if (spark.trail.length > trailLimit) spark.trail.length = trailLimit;
  spark.trail = spark.trail.filter((point) => point.age <= config.player.trailSeconds);
}
