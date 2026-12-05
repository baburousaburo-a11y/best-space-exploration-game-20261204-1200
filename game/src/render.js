// Aurelia Drift — rendering. One file, one job: draw everything the player
// sees on one canvas: the starfield, the system, the ship, the effects, and
// the whole interface (fuel, credits, log, minimap, banners, title and end
// screens). No game logic lives here; it only reads the state it is given.

import { COLORS, GAME, SHIP, WORLD } from './config.js';
import { formatClock } from './log.js';
import { goalBodies, surveyedCount } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const sx = (n.x - cam.x) * cam.zoom + cam.w / 2;
    const sy = (n.y - cam.y) * cam.zoom + cam.h / 2;
    const r = n.radius * cam.zoom;
    if (sx < -r || sx > cam.w + r || sy < -r || sy > cam.h + r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStarfield(ctx, world, cam, time) {
  for (const s of world.stars) {
    // Parallax: far layers move less with the camera.
    const p = [0.25, 0.5, 0.85][s.layer];
    const sx = (((s.x - cam.x * p) % WORLD.size) + WORLD.size) % WORLD.size;
    const sy = (((s.y - cam.y * p) % WORLD.size) + WORLD.size) % WORLD.size;
    const px = (sx / WORLD.size) * cam.w;
    const py = (sy / WORLD.size) * cam.h;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.twinkle);
    ctx.globalAlpha = tw * (0.5 + s.layer * 0.25);
    ctx.fillStyle = s.layer === 2 ? '#ffe9b0' : '#cfe3ff';
    ctx.beginPath();
    ctx.arc(px, py, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, cam) {
  const s = world.star;
  const sx = (s.x - cam.x) * cam.zoom + cam.w / 2;
  const sy = (s.y - cam.y) * cam.zoom + cam.h / 2;
  const r = s.radius * cam.zoom;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 210, 122, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 80, 0.18)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
  body.addColorStop(0, COLORS.starCore);
  body.addColorStop(0.6, COLORS.star);
  body.addColorStop(1, '#e8862e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, GAME.starName, sx, sy + r + 10, 13, COLORS.hudAccent, 'center');
}

function drawBelt(ctx, world, cam) {
  ctx.fillStyle = '#8a7a66';
  for (const a of world.asteroids) {
    const sx = (a.x - cam.x) * cam.zoom + cam.w / 2;
    const sy = (a.y - cam.y) * cam.zoom + cam.h / 2;
    if (sx < -20 || sx > cam.w + 20 || sy < -20 || sy > cam.h + 20) continue;
    ctx.globalAlpha = a.shade;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, a.radius * cam.zoom, a.radius * 0.7 * cam.zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawBody(ctx, body, cam, ship, time) {
  const sx = (body.x - cam.x) * cam.zoom + cam.w / 2;
  const sy = (body.y - cam.y) * cam.zoom + cam.h / 2;
  const r = body.radius * cam.zoom;
  if (sx < -r - 80 || sx > cam.w + r + 80 || sy < -r - 80 || sy > cam.h + r + 80) return;

  if (body.rings) {
    ctx.strokeStyle = 'rgba(220, 190, 130, 0.75)';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.9, r * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 190, 130, 0.4)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 2.25, r * 0.62, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  const g = ctx.createRadialGradient(
    sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r,
  );
  g.addColorStop(0, body.color);
  g.addColorStop(1, body.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface spots, in the body's own darker shade.
  ctx.fillStyle = body.dark;
  ctx.globalAlpha = 0.55;
  for (const s of body.spots) {
    const px = sx + Math.cos(s.a) * s.d * cam.zoom;
    const py = sy + Math.sin(s.a) * s.d * cam.zoom;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, s.r * cam.zoom), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (body.id === 'station') {
    // Helios Station: a ring with docking arms around a lit core.
    ctx.strokeStyle = '#e8c15a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (body.id === 'anomaly') {
    // The Anomaly pulses.
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(176, 111, 210, ${0.35 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r * (1.4 + pulse * 0.35), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (body.id === 'meridian') {
    // The derelict: a broken hull, drawn as two offset bars.
    ctx.fillStyle = '#c8cfd6';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(0.6);
    ctx.fillRect(-r * 0.9, -r * 0.18, r * 1.8, r * 0.36);
    ctx.fillStyle = '#565d66';
    ctx.fillRect(r * 0.1, r * 0.28, r * 0.7, r * 0.22);
    ctx.restore();
  }

  // Labels: surveyed bodies always show; scanned ones show their resource;
  // the rest show only a "?" until a scan answers.
  const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
  const showDetail = body.scanned || body.surveyed || dist < 420;
  const label = body.surveyed
    ? `${body.name} ✓ ${body.resource}`
    : showDetail
      ? `${body.name} — ${body.resource}`
      : `${body.name} ?`;
  const color = body.surveyed ? COLORS.hudGood : showDetail ? COLORS.hudText : COLORS.hudDim;
  text(ctx, label, sx, sy + r + 8, 12, color, 'center');

  if (body.surveyed) {
    ctx.strokeStyle = COLORS.hudGood;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShip(ctx, ship, cam, time) {
  const sx = (ship.x - cam.x) * cam.zoom + cam.w / 2;
  const sy = (ship.y - cam.y) * cam.zoom + cam.h / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  const s = cam.zoom;
  if (ship.thrusting) {
    // Engine flame, flickering with time.
    const flick = 1 + 0.25 * Math.sin(time * 40);
    const flame = ctx.createLinearGradient(0, 10 * s, 0, 34 * s * flick);
    flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6 * s, 10 * s);
    ctx.lineTo(0, 34 * s * flick);
    ctx.lineTo(6 * s, 10 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept dart with a bright nose stripe and cockpit.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -16 * s);
  ctx.lineTo(10 * s, 10 * s);
  ctx.lineTo(4 * s, 7 * s);
  ctx.lineTo(-4 * s, 7 * s);
  ctx.lineTo(-10 * s, 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.moveTo(0, -16 * s);
  ctx.lineTo(3 * s, -4 * s);
  ctx.lineTo(-3 * s, -4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(0, -6 * s, 3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Velocity vector: a short line showing the drift, so thrust reads.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 30) {
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + ship.vx * 0.35, sy + ship.vy * 0.35);
    ctx.stroke();
  }
  text(ctx, GAME.shipName, sx, sy + 26, 11, COLORS.hudDim, 'center');
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    const sx = (p.x - cam.x) * cam.zoom + cam.w / 2;
    const sy = (p.y - cam.y) * cam.zoom + cam.h / 2;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, sy, p.size * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawScanPulse(ctx, pulse, cam) {
  if (!pulse) return;
  const sx = (pulse.x - cam.x) * cam.zoom + cam.w / 2;
  const sy = (pulse.y - cam.y) * cam.zoom + cam.h / 2;
  const r = pulse.radius * cam.zoom;
  const fade = 1 - pulse.radius / pulse.max;
  ctx.strokeStyle = `rgba(125, 220, 200, ${0.85 * fade})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(125, 220, 200, ${0.3 * fade})`;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNavLine(ctx, navTarget, ship, cam) {
  if (!navTarget) return;
  const sx = (ship.x - cam.x) * cam.zoom + cam.w / 2;
  const sy = (ship.y - cam.y) * cam.zoom + cam.h / 2;
  const tx = (navTarget.x - cam.x) * cam.zoom + cam.w / 2;
  const ty = (navTarget.y - cam.y) * cam.zoom + cam.h / 2;
  ctx.strokeStyle = COLORS.navLine;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  const dist = Math.hypot(navTarget.x - ship.x, navTarget.y - ship.y);
  text(ctx, `${Math.round(dist)}u`, (sx + tx) / 2, (sy + ty) / 2 - 14, 12, COLORS.hudAccent, 'center');
  // A marker diamond on the target itself.
  ctx.strokeStyle = COLORS.hudAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, ty - 12);
  ctx.lineTo(tx + 12, ty);
  ctx.lineTo(tx, ty + 12);
  ctx.lineTo(tx - 12, ty);
  ctx.closePath();
  ctx.stroke();
}

function drawHud(ctx, state) {
  const { ship, world, log, survey, credits, cam } = state;
  const w = cam.w;

  // Top-left: ship status — fuel, credits, survey, time.
  panel(ctx, 16, 14, 250, 108);
  text(ctx, GAME.shipName, 30, 24, 13, COLORS.hudAccent);
  const fuelColor = ship.fuel > GAME.fuelWarn ? COLORS.hudGood : ship.fuel > 0 ? COLORS.hudWarn : COLORS.hudBad;
  text(ctx, 'FUEL', 30, 48, 11, COLORS.hudDim);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(78, 48, 164, 12, 6);
  ctx.fill();
  ctx.fillStyle = fuelColor;
  ctx.beginPath();
  ctx.roundRect(78, 48, 164 * (ship.fuel / SHIP.fuelMax), 12, 6);
  ctx.fill();
  text(ctx, `${Math.round(ship.fuel)}%`, 246, 47, 11, COLORS.hudText, 'right');
  text(ctx, `CREDITS  ⬡ ${credits.toLocaleString('en-US')}`, 30, 70, 13, COLORS.hudText);
  text(ctx, `SURVEYED  ${surveyedCount(world)} / ${GAME.surveyGoal}`, 30, 92, 13, COLORS.hudText);
  text(ctx, `TIME  ${formatClock(log.clock)}`, 168, 92, 13, COLORS.hudDim);

  // Objective line, top centre.
  const goal = goalBodies(world).find((b) => !b.surveyed);
  const objective = ship.stranded
    ? 'STRANDED — press R to restart the survey'
    : goal
      ? `Objective: survey ${goal.name} (${goal.kind}) — scan with Q, hold still to survey`
      : 'Survey complete — return to Helios Station';
  text(ctx, objective, w / 2, 20, 13, COLORS.hudText, 'center');

  // Top-right: minimap.
  const mapSize = 176;
  const mapX = w - mapSize - 16;
  const mapY = 14;
  panel(ctx, mapX, mapY, mapSize, mapSize);
  const scale = mapSize / WORLD.size;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mapX, mapY, mapSize, mapSize);
  ctx.clip();
  ctx.fillStyle = COLORS.star;
  ctx.beginPath();
  ctx.arc(mapX + world.cx * scale, mapY + world.cy * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const b of world.bodies) {
    ctx.fillStyle = b.surveyed ? COLORS.hudGood : b.scanned ? b.color : '#5a6b84';
    ctx.beginPath();
    ctx.arc(mapX + b.x * scale, mapY + b.y * scale, b.id === 'station' ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + ship.x * scale, mapY + ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(mapX + ship.x * scale, mapY + ship.y * scale, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'SYSTEM MAP  (M)', mapX, mapY + mapSize + 8, 11, COLORS.hudDim);

  // Right: mission log.
  const logX = w - 276;
  const logY = 222;
  const logH = 240;
  panel(ctx, logX, logY, 260, logH);
  text(ctx, 'MISSION LOG', logX + 14, logY + 12, 12, COLORS.hudAccent);
  const entries = [...log.entries].reverse().slice(0, 10);
  entries.forEach((e, i) => {
    const y = logY + 36 + i * 20;
    text(ctx, e.time, logX + 14, y, 11, COLORS.hudDim);
    const line = e.text.length > 34 ? e.text.slice(0, 33) + '…' : e.text;
    text(ctx, line, logX + 58, y, 11, COLORS.hudText);
  });
  if (entries.length === 0) {
    text(ctx, 'No discoveries yet.', logX + 14, logY + 36, 11, COLORS.hudDim);
    text(ctx, 'Fly to a planet and scan.', logX + 14, logY + 56, 11, COLORS.hudDim);
  }

  // Bottom-left: controls.
  text(ctx, 'WASD / arrows — thrust    Q — scan    E — survey (hold still)', 18, cam.h - 42, 12, COLORS.hudDim);
  text(ctx, 'Click a planet — set course    Mouse wheel — zoom    M — map    R — restart', 18, cam.h - 24, 12, COLORS.hudDim);

  // Survey progress, bottom centre.
  if (survey.surveyTarget && survey.surveyProgress > 0) {
    const bw = 260;
    const bx = w / 2 - bw / 2;
    const by = cam.h - 72;
    panel(ctx, bx - 10, by - 10, bw + 20, 44);
    text(ctx, `Surveying ${survey.surveyTarget.name}… hold still`, w / 2, by, 12, COLORS.hudText, 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(bx, by + 20, bw, 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.hudGood;
    ctx.beginPath();
    ctx.roundRect(bx, by + 20, bw * survey.surveyProgress, 8, 4);
    ctx.fill();
  }

  if (ship.docked) {
    text(ctx, '⛽ Docked at Helios Station — refuelling…', w / 2, cam.h - 96, 13, COLORS.hudGood, 'center');
  }
  if (ship.fuel <= GAME.fuelWarn && ship.fuel > 0 && !ship.docked) {
    text(ctx, '⚠ LOW FUEL — return to Helios Station', w / 2, cam.h - 96, 13, COLORS.hudWarn, 'center');
  }
  if (survey.scanCooldown > 0) {
    text(ctx, `Scanner recharging… ${Math.ceil(survey.scanCooldown)}s`, 30, 132, 11, COLORS.hudDim);
  }

  // Discovery banner, centre.
  if (log.banner) {
    const bw = 460;
    const bx = w / 2 - bw / 2;
    const by = 84;
    panel(ctx, bx, by, bw, 64);
    text(ctx, log.banner.title, w / 2, by + 12, 17, COLORS.hudAccent, 'center');
    text(ctx, log.banner.sub, w / 2, by + 38, 12, COLORS.hudText, 'center');
  }
}

function drawTitle(ctx, state) {
  const { cam } = state;
  ctx.fillStyle = 'rgba(4, 7, 15, 0.55)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  text(ctx, GAME.title, cam.w / 2, cam.h * 0.30, 64, '#f2f6ff', 'center', '800');
  text(ctx, GAME.subtitle, cam.w / 2, cam.h * 0.30 + 74, 20, COLORS.hudAccent, 'center', '400');
  text(ctx, `Command the survey vessel ${GAME.shipName} through the ${GAME.starName} system.`, cam.w / 2, cam.h * 0.48, 16, COLORS.hudText, 'center', '400');
  text(ctx, `Scan 7 planets and 3 deep-space sites, gather their resources, and mind your fuel —`, cam.w / 2, cam.h * 0.48 + 26, 16, COLORS.hudText, 'center', '400');
  text(ctx, 'the outer dark pays best, and costs the most to reach.', cam.w / 2, cam.h * 0.48 + 52, 16, COLORS.hudText, 'center', '400');
  text(ctx, 'WASD / arrows — thrust      Q — scan      E — survey      Click — set course', cam.w / 2, cam.h * 0.62, 14, COLORS.hudDim, 'center', '400');
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to launch', cam.w / 2, cam.h * 0.70, 18, COLORS.hudAccent, 'center');
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, state, complete) {
  const { cam, credits, world, log } = state;
  ctx.fillStyle = 'rgba(4, 7, 15, 0.72)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  if (complete) {
    text(ctx, 'SURVEY COMPLETE', cam.w / 2, cam.h * 0.26, 52, COLORS.hudGood, 'center', '800');
    text(ctx, 'Every world of the Aurelia system is charted. The Kestrel comes home.', cam.w / 2, cam.h * 0.26 + 62, 16, COLORS.hudText, 'center', '400');
  } else {
    text(ctx, 'STRANDED', cam.w / 2, cam.h * 0.26, 52, COLORS.hudBad, 'center', '800');
    text(ctx, 'Out of fuel, adrift between the stars. The survey is unfinished.', cam.w / 2, cam.h * 0.26 + 62, 16, COLORS.hudText, 'center', '400');
  }
  const found = surveyedCount(world);
  const lines = [
    `Worlds surveyed:  ${found} / ${GAME.surveyGoal}`,
    `Credits earned:  ⬡ ${credits.toLocaleString('en-US')}`,
    `Mission time:  ${formatClock(log.clock)}`,
    `Log entries:  ${log.entries.length}`,
  ];
  lines.forEach((line, i) => {
    text(ctx, line, cam.w / 2, cam.h * 0.44 + i * 30, 16, COLORS.hudText, 'center', '400');
  });
  if (complete) {
    const rating = credits >= 3200 ? 'S — Master Surveyor' : credits >= 2400 ? 'A — Veteran Surveyor' : credits >= 1600 ? 'B — Solid Surveyor' : 'C — Surveyor';
    text(ctx, `Rating: ${rating}`, cam.w / 2, cam.h * 0.44 + lines.length * 30 + 12, 20, COLORS.hudAccent, 'center');
  }
  text(ctx, 'Press R to fly the survey again', cam.w / 2, cam.h * 0.78, 15, COLORS.hudDim, 'center', '400');
}

export function render(ctx, state) {
  const { world, ship, survey, log, cam, particles, navTarget, mode, time } = state;
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, cam.w, cam.h);

  drawStarfield(ctx, world, cam, time);
  drawNebulae(ctx, world, cam);
  drawStar(ctx, world, cam);
  drawBelt(ctx, world, cam);
  for (const body of world.bodies) drawBody(ctx, body, cam, ship, time);
  drawScanPulse(ctx, survey.scanPulse, cam);
  drawNavLine(ctx, navTarget, ship, cam);
  drawParticles(ctx, particles, cam);
  drawShip(ctx, ship, cam, time);

  if (mode === 'play') drawHud(ctx, state);
  if (mode === 'title') drawTitle(ctx, state);
  if (mode === 'complete') drawEnd(ctx, state, true);
  if (mode === 'stranded') drawEnd(ctx, state, false);
}
