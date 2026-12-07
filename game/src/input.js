// FLOODLIGHT DERBY — keyboard and mouse input. One clear job: turn raw
// browser events into the game's control state (move vector, pass/shoot
// edges, sprint, switch, pause, mute) and nothing else.

const keys = new Set();
const pressed = new Set(); // edge-triggered: cleared once per frame
let mouse = { x: 0, y: 0, down: false, clicked: false };
let shootHeld = 0; // seconds the shoot key / mouse has been held

const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function moveVector() {
  let x = 0, y = 0;
  for (const code of keys) {
    const v = MOVE_KEYS[code];
    if (v) { x += v[0]; y += v[1]; }
  }
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

export function isSprinting() { return keys.has('ShiftLeft') || keys.has('ShiftRight'); }
export function passPressed() { return pressed.has('Space'); }
export function switchPressed() { return pressed.has('Tab') || pressed.has('KeyQ'); }
export function pausePressed() { return pressed.has('KeyP'); }
export function mutePressed() { return pressed.has('KeyM'); }
export function rematchPressed() { return pressed.has('KeyR'); }
export function skinPressed() {
  if (pressed.has('Digit1')) return 0;
  if (pressed.has('Digit2')) return 1;
  if (pressed.has('Digit3')) return 2;
  return -1;
}

// Shooting is a hold-and-release: J or the left mouse button. Returns the
// charge (0..1) built while held, and whether the player just released.
export function updateShoot(dt) {
  const holding = keys.has('KeyJ') || mouse.down;
  if (holding) shootHeld = Math.min(1, shootHeld + dt / 0.7);
  const released = !holding && shootHeld > 0.08;
  const charge = shootHeld;
  if (!holding) shootHeld = 0;
  return { charge, released, aiming: mouse };
}

export function mouseClicked() { return mouse.clicked; }
export function endFrame() { pressed.clear(); mouse.clicked = false; }
