// Aurelia Drift — the mission log and banners. One file, one job: remember
// what was found, in order, and hold the short banner that lands each
// discovery on screen.

export function createLog() {
  return {
    entries: [], // {time, text} newest last; the panel shows the newest first
    banner: null, // {title, sub, until} while a discovery banner is up
    clock: 0, // mission time in seconds; the log stamps entries with it
  };
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addEntry(log, text) {
  log.entries.push({ time: formatClock(log.clock), text });
  if (log.entries.length > 40) log.entries.shift();
}

export function showBanner(log, title, sub, seconds = 3.2) {
  log.banner = { title, sub, until: log.clock + seconds };
}

export function updateLog(log, dt) {
  log.clock += dt;
  if (log.banner && log.clock >= log.banner.until) log.banner = null;
}
