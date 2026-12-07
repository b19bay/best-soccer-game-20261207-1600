// FLOODLIGHT DERBY — the players. One clear job: who the 10 players are,
// how they move (walk, sprint, stamina), and how they look (shaded,
// numbered kit figures with shadows — never flat vector icons).

import { PITCH, TEAMS, PLAYER_R, MAX_SPEED, SPRINT_MULT, STAMINA_DRAIN, STAMINA_REGEN, clamp, lerp } from './config.js';

// Formation spots as fractions of the pitch (x: 0 = own goal, 1 = enemy
// goal; y: 0 = top touchline, 1 = bottom). Amber attacks right.
const FORMATIONS = {
  amber: [ // 2-1-1: keeper, 2 defenders, 1 midfield, 1 forward
    { x: 0.03, y: 0.50 }, { x: 0.22, y: 0.28 }, { x: 0.22, y: 0.72 },
    { x: 0.48, y: 0.50 }, { x: 0.74, y: 0.50 },
  ],
  teal: [ // 1-2-1: keeper, 1 defender, 2 midfield, 1 forward (attacks left)
    { x: 0.97, y: 0.50 }, { x: 0.78, y: 0.50 },
    { x: 0.52, y: 0.28 }, { x: 0.52, y: 0.72 }, { x: 0.26, y: 0.50 },
  ],
};

export function makeTeam(key) {
  const team = TEAMS[key];
  const spots = FORMATIONS[key];
  const players = spots.map((s, i) => {
    const px = PITCH.x + s.x * PITCH.w;
    const py = PITCH.y + s.y * PITCH.h;
    return {
      team: key, num: team.numbers[i], role: i === 0 ? 'GK' : (i < 3 ? 'DEF' : i === 3 ? 'MID' : 'FWD'),
      homeX: px, homeY: py, x: px, y: py, vx: 0, vy: 0,
      face: team.attacksRight ? 0 : Math.PI, stamina: 100,
      sprinting: false, hasBall: false, dive: 0, diveDir: 0,
      distRun: 0, speed: 0,
    };
  });
  return { key, team, players };
}

export function formationSpot(player) {
  return { x: player.homeX, y: player.homeY };
}

// Move a player toward a target at up to maxSpeed, with stamina.
// Returns nothing; mutates the player. Sprinting drains stamina, tired
// legs are slower and pass weaker (players.js owns the stamina rule).
export function movePlayer(p, tx, ty, dt, wantSprint) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const tired = p.stamina < 30;
  const sprint = wantSprint && p.stamina > 1 && d > 4;
  const speed = MAX_SPEED * (sprint ? SPRINT_MULT : 1) * (tired ? 0.62 : 1);
  p.sprinting = sprint;
  if (d > 2) {
    const vx = (dx / d) * speed, vy = (dy / d) * speed;
    p.x += vx * dt; p.y += vy * dt;
    p.vx = vx; p.vy = vy;
    p.face = Math.atan2(vy, vx);
    p.speed = speed;
    p.distRun += speed * dt;
  } else {
    p.vx = 0; p.vy = 0; p.speed = 0;
  }
  if (sprint) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  // Keep players on the pitch (keepers may step into the goal mouth).
  p.x = clamp(p.x, PITCH.x - 8, PITCH.x + PITCH.w + 8);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
}

// Painterly player: soft shadow, shaded round body with a kit gradient,
// darker trim, skin-tone head, kit number on the chest, stamina bar under
// the feet. The keeper wears a contrasting shirt.
export function drawPlayer(ctx, p, skin) {
  const team = TEAMS[p.team];
  const r = PLAYER_R;
  const x = p.x, y = p.y;
  // Shadow (squashed ellipse, offset by the floodlight angle).
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + r * 0.85, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body: radial kit gradient (lit from the floodlights above).
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.15, x, y, r * 1.15);
  const kit = p.role === 'GK' ? '#e8e8e8' : team.kit;
  g.addColorStop(0, lighten(kit, 46));
  g.addColorStop(0.55, kit);
  g.addColorStop(1, darken(kit, 34));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = p.role === 'GK' ? '#222' : team.trim;
  ctx.stroke();

  // Head: skin tone, offset toward the facing direction.
  const hx = x + Math.cos(p.face) * r * 0.28;
  const hy = y + Math.sin(p.face) * r * 0.28 - r * 0.32;
  const hg = ctx.createRadialGradient(hx - 2, hy - 3, 1, hx, hy, r * 0.52);
  hg.addColorStop(0, lighten(team.skin, 30));
  hg.addColorStop(1, darken(team.skin, 18));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(hx, hy, r * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();

  // Kit number on the chest.
  ctx.fillStyle = p.role === 'GK' ? '#1a1a1a' : '#241a05';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), x, y + r * 0.28);

  // Stamina bar under the feet (green → amber → red).
  const bw = 26, bx = x - bw / 2, by = y + r + 4;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
  ctx.fillStyle = p.stamina > 55 ? '#7ddc5a' : p.stamina > 28 ? '#f5c542' : '#ef4444';
  ctx.fillRect(bx, by, bw * (p.stamina / 100), 3);
}

// Dive animation for the keeper: stretches the body sideways toward diveDir.
// Kept modest — a full flatten reads as a disc, not a diving keeper.
export function drawKeeperDive(ctx, p) {
  if (!p.dive || p.dive <= 0) return false;
  const stretch = 1 + p.dive * 0.45;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));
  ctx.rotate(p.diveDir * 0.22 * p.dive);
  drawPlayer(ctx, { ...p, x: 0, y: 0, dive: 0 });
  ctx.restore();
  return true;
}

export function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt);
  const b = Math.min(255, (n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}
export function darken(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (n >> 16) - amt), g = Math.max(0, ((n >> 8) & 255) - amt);
  const b = Math.max(0, (n & 255) - amt);
  return `rgb(${r},${g},${b})`;
}
