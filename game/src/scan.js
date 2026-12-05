// Aurelia Drift — scan and survey. One file, one job: the two verbs that make
// the game a survey. A scan pings the system and reveals what is nearby; a
// survey, flown up close, claims a body's resource and pays for it.

import { SHIP } from './config.js';
import { addEntry } from './log.js';
import { bodyById, surveyedCount } from './world.js';

export function createSurvey() {
  return {
    scanCooldown: 0,
    scanPulse: null, // {x, y, radius, max} while a pulse is expanding
    surveyProgress: 0, // 0..1 while the ship holds position over a body
    surveyTarget: null,
  };
}

// A scan reveals every body within range. Returns the bodies it revealed.
export function fireScan(survey, ship, world, log) {
  if (survey.scanCooldown > 0) return [];
  survey.scanCooldown = SHIP.scanCooldown;
  survey.scanPulse = { x: ship.x, y: ship.y, radius: 0, max: SHIP.scanRange };
  const found = [];
  for (const body of world.bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d <= SHIP.scanRange && !body.scanned) {
      body.scanned = true;
      found.push(body);
    }
  }
  if (found.length > 0) {
    addEntry(log, `Scan answered: ${found.map((b) => b.name).join(', ')}`);
  } else {
    addEntry(log, 'Scan answered: nothing new in range.');
  }
  return found;
}

// Hold still near a body to survey it. Returns the body when one completes.
export function updateSurvey(survey, ship, world, input, dt, log) {
  if (survey.scanCooldown > 0) survey.scanCooldown -= dt;
  if (survey.scanPulse) {
    survey.scanPulse.radius += 620 * dt;
    if (survey.scanPulse.radius >= survey.scanPulse.max) survey.scanPulse = null;
  }

  // The nearest unsurveyed body inside survey range is the target.
  let target = null;
  let best = Infinity;
  for (const body of world.bodies) {
    if (body.surveyed || body.id === 'station') continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius;
    if (d < SHIP.surveyRange && d < best) {
      best = d;
      target = body;
    }
  }
  survey.surveyTarget = target;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (target && speed < 60) {
    // Surveying takes a moment of holding still: a decision, not a drive-by.
    survey.surveyProgress += dt / 1.6;
    if (survey.surveyProgress >= 1) {
      survey.surveyProgress = 0;
      target.surveyed = true;
      target.scanned = true;
      return target;
    }
  } else {
    survey.surveyProgress = Math.max(0, survey.surveyProgress - dt / 0.8);
  }
  return null;
}

export function creditsFor(body) {
  return body.value;
}

export function isComplete(world) {
  return surveyedCount(world) >= 10;
}

export function stationOf(world) {
  return bodyById(world, 'station');
}
