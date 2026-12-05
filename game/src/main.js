// Aurelia Drift — the game loop. One file, one job: own the state, step it
// every frame (title, play, complete, stranded), and hand it to the renderer.
// All the rules live in the files this one wires together.

import { GAME, SHIP } from './config.js';
import { buildWorld, bodyById, surveyedCount } from './world.js';
import { createInput } from './input.js';
import { createShip, updateShip } from './physics.js';
import { createSurvey, fireScan, isComplete, updateSurvey } from './scan.js';
import { addEntry, createLog, showBanner, updateLog } from './log.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function readParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    seed: Number(q.get('seed') || 1),
    shot: q.get('shot') || null,
  };
}

function resize(canvas, cam) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cam.w = w;
  cam.h = h;
}

function newGame(seed) {
  const world = buildWorld(seed);
  const ship = createShip(world);
  const log = createLog();
  const survey = createSurvey();
  return {
    seed,
    world,
    ship,
    log,
    survey,
    input: null,
    mode: 'title', // title | play | complete | stranded
    credits: 0,
    navTarget: null,
    particles: [],
    time: 0,
    cam: { x: ship.x, y: ship.y, zoom: 1, w: 1280, h: 720 },
    completed: false,
  };
}

function spawnThrustParticles(state, events, dt) {
  if (!state.ship.thrusting) return;
  const ship = state.ship;
  // Exhaust: a few particles per frame behind the engine.
  for (let i = 0; i < 3; i++) {
    const back = ship.angle + Math.PI;
    const spread = (Math.random() - 0.5) * 0.5;
    state.particles.push({
      x: ship.x + Math.sin(back + spread) * 18,
      y: ship.y - Math.cos(back + spread) * 18,
      vx: -events.thrustX * 90 + (Math.random() - 0.5) * 30,
      vy: -events.thrustY * 90 + (Math.random() - 0.5) * 30,
      life: 0.5,
      maxLife: 0.5,
      size: 2 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ffb35c' : '#ffd27a',
    });
  }
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.particles.length > 400) state.particles.splice(0, state.particles.length - 400);
}

function nearestBodyInRange(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const body of state.world.bodies) {
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestD) {
      bestD = d;
      best = body;
    }
  }
  return best;
}

function handleClick(state) {
  const input = state.input;
  if (!input.clicked) return;
  const cam = state.cam;
  // Clicked point, in world coordinates.
  const wx = (input.clicked.x - cam.w / 2) / cam.zoom + cam.x;
  const wy = (input.clicked.y - cam.h / 2) / cam.zoom + cam.y;
  const body = nearestBodyInRange(state, wx, wy, 60);
  if (body) {
    state.navTarget = body;
    state.log && addEntry(state.log, `Course set: ${body.name} (${body.kind})`);
  } else {
    state.navTarget = { x: wx, y: wy, name: 'Waypoint' };
  }
}

function updateCamera(state, dt) {
  const cam = state.cam;
  const ship = state.ship;
  // Follow the ship, eased, and look a little ahead of its velocity.
  const tx = ship.x + ship.vx * 0.45;
  const ty = ship.y + ship.vy * 0.45;
  const k = 1 - Math.pow(0.0015, dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  // Keep the view inside the system.
  const vw = cam.w / 2 / cam.zoom;
  const vh = cam.h / 2 / cam.zoom;
  cam.x = Math.max(vw, Math.min(6400 - vw, cam.x));
  cam.y = Math.max(vh, Math.min(6400 - vh, cam.y));
}

function step(state, dt) {
  const input = state.input;
  state.time += dt;

  if (state.mode === 'title') {
    if (input.wasPressed('confirm') || input.clicked) {
      state.mode = 'play';
      addEntry(state.log, `${GAME.shipName} launched from Helios Station.`);
      addEntry(state.log, `Objective: survey ${GAME.surveyGoal} worlds and relics.`);
    }
    updateCamera(state, dt);
    input.endFrame();
    return;
  }

  if (state.mode === 'complete' || state.mode === 'stranded') {
    if (input.wasPressed('restart')) restart(state);
    updateCamera(state, dt);
    input.endFrame();
    return;
  }

  // --- play ---
  updateLog(state.log, dt);

  // Mouse wheel zooms the view.
  if (input.wheel !== 0) {
    state.cam.zoom = Math.max(0.55, Math.min(1.7, state.cam.zoom - input.wheel * 0.08));
  }
  // Mouse world position, for hover labels the renderer can use later.
  input.mouse.worldX = (input.mouse.x - state.cam.w / 2) / state.cam.zoom + state.cam.x;
  input.mouse.worldY = (input.mouse.y - state.cam.h / 2) / state.cam.zoom + state.cam.y;
  handleClick(state);

  if (input.wasPressed('scan')) {
    const found = fireScan(state.survey, state.ship, state.world, state.log);
    if (found.length > 0) {
      const names = found.map((b) => `${b.name} (${b.resource})`).join(', ');
      showBanner(state.log, 'Scan answered', names);
    }
  }

  const events = updateShip(state.ship, input, state.world, dt);
  spawnThrustParticles(state, events, dt);
  updateParticles(state, dt);

  if (events.ranDry) {
    addEntry(state.log, 'Fuel exhausted — drifting on momentum.');
    showBanner(state.log, 'Fuel exhausted', 'Drift to Helios Station, or press R to restart');
  }

  // Survey: hold still near a body to claim it.
  const done = updateSurvey(state.survey, state.ship, state.world, input, dt, state.log);
  if (done) {
    state.credits += done.value;
    addEntry(state.log, `Surveyed ${done.name} — ${done.resource} ⬡${done.value}`);
    showBanner(
      state.log,
      `${done.name} surveyed`,
      `${done.resource} secured — ⬡${done.value} credits  (${surveyedCount(state.world)} / ${GAME.surveyGoal})`,
    );
    // A burst of golden particles marks the find.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      state.particles.push({
        x: done.x, y: done.y,
        vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
        life: 0.9, maxLife: 0.9, size: 3, color: '#ffd27a',
      });
    }
    state.navTarget = null;
    if (isComplete(state.world) && !state.completed) {
      state.completed = true;
      state.mode = 'complete';
      addEntry(state.log, 'Survey complete — all worlds charted.');
      showBanner(state.log, 'Survey complete', 'The Aurelia system is charted.');
    }
  }

  // Docking at the station refills fuel; say so once per docking.
  if (state.ship.docked && !state._dockedNote) {
    state._dockedNote = true;
    addEntry(state.log, 'Docked at Helios Station — refuelling.');
  }
  if (!state.ship.docked) state._dockedNote = false;

  // Stranded: out of fuel, barely moving, far from help.
  if (state.ship.stranded) {
    state.mode = 'stranded';
    addEntry(state.log, 'Stranded — out of fuel, adrift.');
  }

  updateCamera(state, dt);
  input.endFrame();
}

function restart(state) {
  const fresh = newGame(state.seed);
  fresh.input = state.input;
  fresh.cam.w = state.cam.w;
  fresh.cam.h = state.cam.h;
  Object.assign(state, fresh);
  state.mode = 'play';
  addEntry(state.log, `${GAME.shipName} launched from Helios Station.`);
}

function main() {
  const { seed, shot } = readParams();
  const state = newGame(seed);
  state.input = createInput(canvas);
  resize(canvas, state.cam);
  window.addEventListener('resize', () => resize(canvas, state.cam));

  if (shot) {
    // A screenshot setup: freeze the game in the named state. The loop still
    // runs (stars twinkle, the scan pulse expands) but the state is fixed.
    applyShot(state, shot);
    if (shot === 'play') state.mode = 'play';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // In shot mode the clock stays put so the frame is stable.
    if (!shot) step(state, dt);
    else {
      state.time += dt;
      // A screenshot setup is a still frame: hold the camera on the ship
      // instead of easing toward it, so the shot is the same every run.
      state.cam.x = state.ship.x;
      state.cam.y = state.ship.y;
      if (shot === 'play') {
        // Keep the engine exhaust alive so the shot shows thrust.
        spawnThrustParticles(state, { thrustX: -0.9, thrustY: 0.4 }, dt);
      }
      if (state.survey.scanPulse) {
        state.survey.scanPulse.radius += 620 * dt;
        if (state.survey.scanPulse.radius >= state.survey.scanPulse.max) {
          state.survey.scanPulse.radius = 520;
        }
      }
      updateParticles(state, dt);
    }
    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
