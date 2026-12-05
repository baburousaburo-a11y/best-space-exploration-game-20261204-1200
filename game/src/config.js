// Aurelia Drift — configuration: the star system, the ship, and the rules.
// One file, one job: every number the game balances on lives here.

export const WORLD = {
  size: 6400, // the system is a square of this many world units
  starRadius: 220,
  stationOrbit: 520,
};

export const SHIP = {
  radius: 14,
  thrust: 260, // world units per second squared
  maxSpeed: 340,
  drag: 0.12, // gentle drag so drift fades but never feels glued
  fuelMax: 100,
  fuelBurn: 7.5, // fuel per second of thrust
  fuelRefill: 26, // fuel per second while docked at Helios Station
  scanRange: 900,
  scanCooldown: 4, // seconds between scans
  surveyRange: 90, // how close the ship must be to survey a body
};

export const GAME = {
  title: 'AURELIA DRIFT',
  subtitle: 'a deep-space survey',
  shipName: 'SSV Kestrel',
  starName: 'Aurelia',
  surveyGoal: 10, // planets + relic sites that complete the survey
  fuelWarn: 25,
};

// Planets and sites of the Aurelia system. Each has one clear job in the
// fiction: a place worth reaching, with a resource that changes the route.
export const PLANETS = [
  {
    id: 'veyra', name: 'Veyra', kind: 'Rocky World', orbit: 780, angle: 0.6,
    radius: 46, color: '#b0703c', dark: '#7a4522', resource: 'Iron Ore',
    value: 120, blurb: 'Rust-red highlands, rich in surface iron.',
  },
  {
    id: 'talos', name: 'Talos', kind: 'Desert World', orbit: 1120, angle: 2.4,
    radius: 58, color: '#d9a45b', dark: '#9c6f2e', resource: 'Sun Crystals',
    value: 220, blurb: 'Dune seas that grow crystals in the heat.',
  },
  {
    id: 'mirelle', name: 'Mirelle', kind: 'Ocean World', orbit: 1520, angle: 4.4,
    radius: 66, color: '#3f8fd2', dark: '#1f5a8a', resource: 'Biosignatures',
    value: 320, blurb: 'A world ocean. Something below is alive.',
  },
  {
    id: 'keth', name: 'Keth', kind: 'Ringed Giant', orbit: 2050, angle: 1.5,
    radius: 110, color: '#c9a06a', dark: '#8a6a3c', resource: 'Helium-3',
    value: 420, blurb: 'A banded giant. Its rings hum with helium-3.',
    rings: true,
  },
  {
    id: 'sarn', name: 'Sarn', kind: 'Ice World', orbit: 2600, angle: 3.5,
    radius: 52, color: '#bcd8e8', dark: '#6f9ab5', resource: 'Water Ice',
    value: 260, blurb: 'Glaciers over a buried sea. Fuel for the long haul.',
  },
  {
    id: 'ostrum', name: 'Ostrum', kind: 'Volcanic World', orbit: 3050, angle: 5.5,
    radius: 48, color: '#c0392b', dark: '#6e1b12', resource: 'Obsidian Glass',
    value: 360, blurb: 'Lava rivers cool into perfect black glass.',
  },
  {
    id: 'nyx', name: 'Nyx', kind: 'Dark World', orbit: 3550, angle: 0.1,
    radius: 44, color: '#5b5f8a', dark: '#2e3050', resource: 'Ancient Relic',
    value: 600, blurb: 'It should not be here. It is older than the star.',
    relic: true,
  },
];

// Sites that are not planets: the station, the derelict and the anomaly.
export const SITES = [
  {
    id: 'station', name: 'Helios Station', kind: 'Refuel Station', orbit: 520, angle: 3.9,
    radius: 26, color: '#e8c15a', dark: '#8a6d1f', resource: 'Fuel Dock',
    value: 0, blurb: 'Dock here to refill fuel. Free for survey crews.',
  },
  {
    id: 'meridian', name: 'SS Meridian', kind: 'Derelict', orbit: 1780, angle: 5.9,
    radius: 22, color: '#9aa3ad', dark: '#565d66', resource: 'Relic Cache',
    value: 450, blurb: 'A lost colony ship, drifting for a century.',
    relic: true,
  },
  {
    id: 'anomaly', name: 'The Anomaly', kind: 'Unknown Signal', orbit: 2350, angle: 0.9,
    radius: 30, color: '#b06fd2', dark: '#5e2f7d', resource: 'Signal Source',
    value: 500, blurb: 'A signal with no sender. It answers back.',
    relic: true,
  },
  {
    id: 'comet', name: 'Comet Ilya', kind: 'Comet', orbit: 2900, angle: 2.0,
    radius: 20, color: '#a8d8c8', dark: '#4d7a6e', resource: 'Comet Ice',
    value: 300, blurb: 'A wanderer from beyond the system, trailing frozen volatiles.',
  },
];

export const BELT = {
  orbit: 2250, width: 160, count: 140, // asteroid belt between Mirelle and Keth
};

export const COLORS = {
  space: '#05070f',
  star: '#ffd27a',
  starCore: '#fff3c4',
  hudPanel: 'rgba(8, 14, 26, 0.78)',
  hudBorder: 'rgba(120, 170, 220, 0.35)',
  hudText: '#cfe3ff',
  hudDim: '#7d94b5',
  hudAccent: '#ffd27a',
  hudGood: '#7ddc8a',
  hudWarn: '#ff9d5c',
  hudBad: '#ff6b6b',
  scanRing: 'rgba(125, 220, 200, 0.9)',
  navLine: 'rgba(255, 210, 122, 0.65)',
  shipHull: '#dfe8f2',
  shipAccent: '#ff9d5c',
};
