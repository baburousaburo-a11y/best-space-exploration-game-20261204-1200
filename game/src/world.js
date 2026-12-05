// Aurelia Drift — the world. One file, one job: build the star system from a
// seed (star, planets, sites, asteroid belt, starfield) and keep each body's
// survey state: whether it has been scanned, surveyed, or is still unknown.

import { BELT, PLANETS, SITES, WORLD } from './config.js';
import { hashString, makeRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const cx = WORLD.size / 2;
  const cy = WORLD.size / 2;

  const star = { x: cx, y: cy, radius: WORLD.starRadius };

  const bodies = [];
  for (const def of [...PLANETS, ...SITES]) {
    const bodyRng = makeRng(hashString(def.id) ^ seed);
    const x = cx + Math.cos(def.angle) * def.orbit;
    const y = cy + Math.sin(def.angle) * def.orbit;
    // Surface detail: a few seeded spots so each planet reads as a place.
    const spots = [];
    const spotCount = def.rings ? 6 : 9;
    for (let i = 0; i < spotCount; i++) {
      spots.push({
        a: bodyRng() * Math.PI * 2,
        d: bodyRng() * def.radius * 0.62,
        r: range(bodyRng, def.radius * 0.08, def.radius * 0.22),
      });
    }
    bodies.push({
      ...def,
      x, y,
      spots,
      scanned: false,
      surveyed: false,
      // Survey targets count toward the goal; the station does not.
      isGoal: def.value > 0,
    });
  }

  // The asteroid belt: many small rocks on a ring, each with its own angle.
  const asteroids = [];
  for (let i = 0; i < BELT.count; i++) {
    const a = rng() * Math.PI * 2;
    const r = BELT.orbit + range(rng, -BELT.width / 2, BELT.width / 2);
    asteroids.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      radius: range(rng, 3, 11),
      shade: range(rng, 0.35, 0.8),
      spin: range(rng, -0.4, 0.4),
      angle: rng() * Math.PI * 2,
    });
  }

  // The starfield: three parallax layers of stars spread over the world.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 170, 90][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD.size,
        y: rng() * WORLD.size,
        size: [1, 1.6, 2.4][layer] * (0.6 + rng() * 0.8),
        twinkle: rng() * Math.PI * 2,
        layer,
      });
    }
  }

  // A few distant nebula clouds, drawn as soft radial blobs.
  const nebulae = [];
  const nebulaColors = ['#2a3f6e', '#4a2a5e', '#1e4a44', '#5e2a35'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD.size,
      y: rng() * WORLD.size,
      radius: range(rng, 420, 900),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  return { seed, cx, cy, star, bodies, asteroids, stars, nebulae };
}

export function bodyById(world, id) {
  return world.bodies.find((b) => b.id === id);
}

export function goalBodies(world) {
  return world.bodies.filter((b) => b.isGoal);
}

export function surveyedCount(world) {
  return goalBodies(world).filter((b) => b.surveyed).length;
}

export function scannedCount(world) {
  return world.bodies.filter((b) => b.scanned).length;
}
