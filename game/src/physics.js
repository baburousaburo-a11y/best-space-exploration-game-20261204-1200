// Aurelia Drift — ship physics. One file, one job: move the ship. Thrust
// accelerates, velocity persists so the ship drifts, drag gently bleeds
// speed, fuel burns while thrusting, and docking at Helios Station refills.

import { SHIP, WORLD } from './config.js';
import { bodyById } from './world.js';

export function createShip(world) {
  const station = bodyById(world, 'station');
  return {
    x: station.x + station.radius + 90,
    y: station.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose points up at launch
    fuel: SHIP.fuelMax,
    thrusting: false,
    docked: false,
    stranded: false,
  };
}

// Returns an object describing what happened this frame, for particles/log.
export function updateShip(ship, input, world, dt) {
  const events = { thrustX: 0, thrustY: 0, docked: false, ranDry: false };
  ship.thrusting = false;
  ship.docked = false;

  const station = bodyById(world, 'station');
  const stationDist = Math.hypot(ship.x - station.x, ship.y - station.y);
  const nearStation = stationDist < station.radius + 70;

  // Docked: no thrust, fuel flows back in.
  if (nearStation && ship.fuel < SHIP.fuelMax) {
    ship.docked = true;
    events.docked = true;
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.fuelRefill * dt);
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Thrust: one axis at a time from the held keys, only while fuel remains.
  let ax = 0;
  let ay = 0;
  if (input.isDown('left')) ax -= 1;
  if (input.isDown('right')) ax += 1;
  if (input.isDown('up')) ay -= 1;
  if (input.isDown('down')) ay += 1;
  const mag = Math.hypot(ax, ay);
  if (mag > 0 && !ship.docked && ship.fuel > 0 && !ship.stranded) {
    ax /= mag;
    ay /= mag;
    ship.vx += ax * SHIP.thrust * dt;
    ship.vy += ay * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
    events.thrustX = ax;
    events.thrustY = ay;
    ship.angle = Math.atan2(ay, ax) + Math.PI / 2;
    if (ship.fuel <= 0) events.ranDry = true;
  }

  // Drag, then clamp to top speed so the ship never outruns the camera.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system has an edge: bounce softly off it instead of flying away.
  const half = WORLD.size / 2;
  const margin = 120;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.size - margin) { ship.x = WORLD.size - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.size - margin) { ship.y = WORLD.size - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Stranded: out of fuel and barely moving, far from the station.
  if (ship.fuel <= 0 && speed < 12 && !nearStation) ship.stranded = true;
  return events;
}
