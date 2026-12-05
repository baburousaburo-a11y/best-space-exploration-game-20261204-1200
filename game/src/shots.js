// Aurelia Drift — screenshot setups. One file, one job: put the game into a
// fixed, good-looking state for each named shot, so screenshots are real
// renders of the game's own code at a chosen moment. The game reads
// ?shot=<name>&seed=<n> from the URL; without it, it starts normally.

import { bodyById } from './world.js';
import { addEntry, showBanner } from './log.js';

function placeShipNear(state, bodyId, dx, dy) {
  const body = bodyById(state.world, bodyId);
  state.ship.x = body.x + dx;
  state.ship.y = body.y + dy;
  state.ship.vx = -40;
  state.ship.vy = 18;
  state.ship.angle = Math.atan2(18, -40) + Math.PI / 2;
  return body;
}

export function applyShot(state, name) {
  const { world, ship, log, survey } = state;
  if (name === 'start') {
    // Title screen over the system, the Kestrel resting at Helios Station.
    state.mode = 'title';
    const station = bodyById(world, 'station');
    ship.x = station.x + station.radius + 90;
    ship.y = station.y;
    ship.fuel = 100;
    log.entries = [];
    return;
  }

  if (name === 'play') {
    // Mid-flight: thrusting past ringed Keth, a scan pulse answering, the log
    // already holding finds, fuel part-spent — the game at its busiest.
    state.mode = 'play';
    const keth = placeShipNear(state, 'keth', -260, -140);
    ship.thrusting = true;
    ship.fuel = 62;
    ship.vx = -120;
    ship.vy = 55;
    state.credits = 740;
    state.navTarget = bodyById(world, 'mirelle');
    survey.scanPulse = { x: ship.x, y: ship.y, radius: 520, max: 900 };
    for (const id of ['veyra', 'talos', 'mirelle']) {
      const b = bodyById(world, id);
      b.scanned = true;
    }
    for (const id of ['veyra', 'talos']) {
      const b = bodyById(world, id);
      b.surveyed = true;
    }
    keth.scanned = true;
    log.clock = 7 * 60 + 24;
    log.entries = [];
    addEntry(log, 'Surveyed Veyra — Iron Ore ⬡120');
    addEntry(log, 'Surveyed Talos — Sun Crystals ⬡220');
    addEntry(log, 'Scanned Mirelle — Biosignatures');
    addEntry(log, 'Scan answered: Keth, Sarn');
    showBanner(log, 'Keth scanned', 'Ringed Giant — Helium-3, worth ⬡420', 60);
    state.particles = [];
    for (let i = 0; i < 14; i++) {
      state.particles.push({
        x: ship.x + 14 + i * 4, y: ship.y + 26 + (i % 3) * 8,
        vx: 60 + i * 6, vy: 20, life: 0.5, maxLife: 0.8,
        size: 2.5, color: '#ffb35c',
      });
    }
    return;
  }

  if (name === 'end') {
    // Mission complete: every body surveyed, the full log, the final totals.
    state.mode = 'complete';
    state.credits = 3550;
    log.clock = 24 * 60 + 41;
    log.entries = [];
    const finds = [
      ['veyra', 'Iron Ore', 120], ['talos', 'Sun Crystals', 220],
      ['mirelle', 'Biosignatures', 320], ['keth', 'Helium-3', 420],
      ['sarn', 'Water Ice', 260], ['ostrum', 'Obsidian Glass', 360],
      ['nyx', 'Ancient Relic', 600], ['meridian', 'Relic Cache', 450],
      ['anomaly', 'Signal Source', 500], ['comet', 'Comet Ice', 300],
    ];
    for (const [id, resource, value] of finds) {
      const b = bodyById(world, id);
      b.scanned = true;
      b.surveyed = true;
      addEntry(log, `Surveyed ${b.name} — ${resource} ⬡${value}`);
    }
    const station = bodyById(world, 'station');
    ship.x = station.x + station.radius + 90;
    ship.y = station.y;
    ship.fuel = 88;
    return;
  }
}
