// Aurelia Drift — input. One file, one job: read the keyboard and the mouse
// and hand the game a clean state (which thrust keys are held, where the
// pointer is, what was clicked), with no game logic of its own.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0 },
    clicked: null, // {x, y} in canvas pixels, consumed by the game each frame
    wheel: 0, // accumulated wheel steps, consumed by the game each frame
    pressed: new Set(), // keys pressed since the last frame, consumed each frame
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    KeyQ: 'scan', KeyE: 'survey', KeyM: 'map',
    Enter: 'confirm', Space: 'confirm', Escape: 'escape',
    KeyR: 'restart',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!keys.has(action)) input.pressed.add(action);
    keys.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheel += event.deltaY > 0 ? 1 : -1;
  }, { passive: false });

  // The game calls this once per frame after reading the transient state.
  input.endFrame = () => {
    input.clicked = null;
    input.wheel = 0;
    input.pressed.clear();
  };

  input.isDown = (action) => keys.has(action);
  input.wasPressed = (action) => input.pressed.has(action);
  return input;
}
