// FLOODLIGHT DERBY — match constants, teams, stadiums and shared helpers.
// One clear job: every number the game balances lives here, so the other
// files read the match from this file instead of hiding magic numbers.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Pitch rectangle (the playing surface inside the stands).
export const PITCH = { x: 80, y: 92, w: 1120, h: 540 };
export const GOAL = { depth: 30, mouth: 150 }; // goal mouth height, centred
export const MATCH_SECONDS = 120; // 2:00 cup tie, then golden goal on a draw

export const TEAMS = {
  amber: {
    key: 'amber', name: 'AMBER ATHLETIC', short: 'AMB', kit: '#f5a623',
    trim: '#7a4a00', skin: '#c98a5a', numbers: [1, 2, 3, 4, 9],
    formation: '2-1-1', attacksRight: true,
  },
  teal: {
    key: 'teal', name: 'TEAL TOWN', short: 'TEA', kit: '#17b8a6',
    trim: '#04403a', skin: '#8a6a4a', numbers: [1, 2, 3, 4, 9],
    formation: '1-2-1', attacksRight: false,
  },
};

// Three stadiums, one renderer: same pitch code, different light and weather.
export const SKINS = [
  {
    key: 'night', name: 'NIGHT', grassA: '#1e6b34', grassB: '#175a2b',
    line: '#e8f2e4', sky: '#0b1e3a', glow: 'rgba(255,214,120,0.55)',
    crowdA: '#ffd27a', crowdB: '#7fb3ff', rain: false,
  },
  {
    key: 'dusk', name: 'DUSK', grassA: '#2a7a3a', grassB: '#1f6330',
    line: '#ffe9c4', sky: '#3a1e4d', glow: 'rgba(255,150,90,0.6)',
    crowdA: '#ffb37a', crowdB: '#ff8a7a', rain: false,
  },
  {
    key: 'rain', name: 'RAIN', grassA: '#174f2e', grassB: '#123f26',
    line: '#dfe9dc', sky: '#0e2438', glow: 'rgba(190,220,255,0.5)',
    crowdA: '#9fc4e8', crowdB: '#c4d8ea', rain: true,
  },
];

export const PLAYER_R = 13;
export const BALL_R = 7;
export const MAX_SPEED = 235; // px/s, fresh legs
export const SPRINT_MULT = 1.45;
export const STAMINA_DRAIN = 24; // per second while sprinting
export const STAMINA_REGEN = 11; // per second while jogging

// Seeded RNG (mulberry32): every random-looking thing in the game — crowd
// dots, grass texture, confetti — is deterministic, so a screenshot staged
// from the same state renders the same pixels every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
export const fmtClock = (s) => {
  const t = Math.max(0, Math.ceil(s));
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' +
    String(t % 60).padStart(2, '0');
};
