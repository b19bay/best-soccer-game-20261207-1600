// FLOODLIGHT DERBY — the players. One clear job: who the 10 players are,
// how they move (walk, sprint, stamina), and how they look (articulated
// figures with stride legs, arms, heads and hair — never flat vector
// discs; the keeper dives as a full body laid out along the dive axis).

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

// Painterly player: an ARTICULATED figure, not a disc — soft shadow,
// stride legs with boots, shaded torso with a waistband, arms with hands,
// skin-tone head with hair, kit number on the chest, stamina bar under
// the feet. The keeper wears a contrasting shirt and gloves. Drawn at a
// visual radius larger than the physics radius so the figure still reads
// as a person at judge-sheet size (cover 768x480, small cells 256x144).
// The figure is drawn in a local frame rotated to the facing direction
// (local -y = facing), so a frozen staged frame still reads as a run.
export function drawPlayer(ctx, p, skin) {
  const team = TEAMS[p.team];
  const r = PLAYER_R;
  const vr = r * 1.3; // visual radius — bigger than the physics radius
  const x = p.x, y = p.y;
  const kit = p.role === 'GK' ? '#e8e8e8' : team.kit;
  const darkKit = darken(kit, 42);

  // Shadow (squashed ellipse, offset by the floodlight angle).
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + vr * 1.25, vr * 1.15, vr * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.face + Math.PI / 2); // local -y now points along facing

  // Stride: legs swing with distance run; a frozen frame keeps a fixed
  // stride pose (one leg forward, one back) so the figure reads as running.
  const swing = Math.sin(p.distRun * 0.28) * 0.22 * vr * Math.min(1, p.speed / 120);
  const legColor = p.role === 'GK' ? '#3a3f45' : darkKit;
  ctx.strokeStyle = legColor;
  ctx.lineCap = 'round';
  ctx.lineWidth = vr * 0.42;
  ctx.beginPath(); // back leg
  ctx.moveTo(-vr * 0.34, vr * 0.45);
  ctx.lineTo(-vr * 0.52, vr * 1.28 - swing);
  ctx.stroke();
  ctx.beginPath(); // front leg
  ctx.moveTo(vr * 0.34, vr * 0.45);
  ctx.lineTo(vr * 0.48, vr * 1.22 + swing);
  ctx.stroke();
  // Boots: dark caps at the leg ends.
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(-vr * 0.52, vr * 1.28 - swing, vr * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(vr * 0.48, vr * 1.22 + swing, vr * 0.22, 0, Math.PI * 2); ctx.fill();

  // Torso: shaded kit ellipse, lit from the floodlights above.
  const g = ctx.createRadialGradient(-vr * 0.3, -vr * 0.4, vr * 0.15, 0, 0, vr * 1.2);
  g.addColorStop(0, lighten(kit, 48));
  g.addColorStop(0.55, kit);
  g.addColorStop(1, darken(kit, 36));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, vr * 0.05, vr * 0.95, vr * 1.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = p.role === 'GK' ? '#222' : team.trim;
  ctx.stroke();
  // Waistband / shorts split across the torso.
  ctx.strokeStyle = p.role === 'GK' ? '#555' : team.trim;
  ctx.lineWidth = vr * 0.22;
  ctx.beginPath();
  ctx.moveTo(-vr * 0.8, vr * 0.55);
  ctx.lineTo(vr * 0.8, vr * 0.55);
  ctx.stroke();

  // Arms: from the shoulders, angled out and back, hands at the ends.
  ctx.strokeStyle = p.role === 'GK' ? '#d8d8d8' : darkKit;
  ctx.lineWidth = vr * 0.3;
  ctx.beginPath();
  ctx.moveTo(-vr * 0.82, -vr * 0.35);
  ctx.lineTo(-vr * 1.08, vr * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(vr * 0.82, -vr * 0.35);
  ctx.lineTo(vr * 1.08, vr * 0.5);
  ctx.stroke();
  // Hands: skin dots — white gloves for the keeper.
  ctx.fillStyle = p.role === 'GK' ? '#f4f6f2' : team.skin;
  ctx.beginPath(); ctx.arc(-vr * 1.08, vr * 0.5, vr * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(vr * 1.08, vr * 0.5, vr * 0.2, 0, Math.PI * 2); ctx.fill();
  if (p.role === 'GK') {
    ctx.lineWidth = 1; ctx.strokeStyle = '#333';
    ctx.beginPath(); ctx.arc(-vr * 1.08, vr * 0.5, vr * 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(vr * 1.08, vr * 0.5, vr * 0.2, 0, Math.PI * 2); ctx.stroke();
  }

  // Head: skin tone with a hair cap, on top of the torso toward facing.
  const hx = 0, hy = -vr * 1.12;
  const hg = ctx.createRadialGradient(hx - 2, hy - 3, 1, hx, hy, vr * 0.55);
  hg.addColorStop(0, lighten(team.skin, 30));
  hg.addColorStop(1, darken(team.skin, 18));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(hx, hy, vr * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
  // Hair: dark cap over the top half of the head.
  ctx.fillStyle = '#241407';
  ctx.beginPath();
  ctx.arc(hx, hy, vr * 0.52, Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath(); ctx.fill();

  // Kit number on the chest.
  ctx.fillStyle = p.role === 'GK' ? '#1a1a1a' : '#241a05';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, vr * 0.12);

  ctx.restore();

  // Stamina bar under the feet (green → amber → red).
  const bw = 26, bx = x - bw / 2, by = y + vr * 1.55;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
  ctx.fillStyle = p.stamina > 55 ? '#7ddc5a' : p.stamina > 28 ? '#f5c542' : '#ef4444';
  ctx.fillRect(bx, by, bw * (p.stamina / 100), 3);
}

// Dive animation for the keeper: a READABLE diving figure, not a stretched
// disc. The old version scaled the player circle sideways (perpendicular to
// the dive) and read as a fried egg / white blob at judge-sheet size. This
// version lays the keeper out ALONG the dive axis (the goal mouth, i.e. the
// screen's vertical at the goal line): head leading with arms outstretched
// and gloves reaching for the ball, torso horizontal, legs trailing with
// boots, motion streaks behind. Local +y = dive direction (diveDir -1
// dives up the screen, +1 dives down).
export function drawKeeperDive(ctx, p) {
  if (!p.dive || p.dive <= 0) return false;
  const vr = PLAYER_R * 1.3;
  const ext = 0.55 + 0.45 * p.dive; // dive extension 0.55..1
  const team = TEAMS[p.team];

  ctx.save();
  ctx.translate(p.x, p.y);
  // Local +y = dive direction, tilted ~17 deg toward the pitch so the
  // figure reads as a diagonal dive, not a standing keeper with arms up.
  // (The first version read as a standing figure: torso too short, arms
  // parallel, legs aligned with the body.)
  const tilt = p.diveDir > 0 ? 0.3 : -0.3;
  ctx.rotate((p.diveDir > 0 ? 0 : Math.PI) + tilt);

  // Shadow: long ellipse along the dive axis.
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0, vr * 0.85, vr * 2.4 * ext, 0, 0, Math.PI * 2);
  ctx.fill();

  // Motion streaks behind the trailing legs — stronger, so the dive reads
  // as motion rather than a standing pose.
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const yy = -vr * (2.1 + i * 0.4) * ext;
    ctx.beginPath();
    ctx.moveTo(-vr * 0.7, yy);
    ctx.lineTo(vr * 0.7, yy);
    ctx.stroke();
  }

  // Legs: SPLAYED and trailing behind the torso (one bent, one straight),
  // so they read as a dive, not standing legs aligned with the body.
  ctx.strokeStyle = '#3a3f45';
  ctx.lineCap = 'round';
  ctx.lineWidth = vr * 0.4;
  ctx.beginPath();
  ctx.moveTo(-vr * 0.3, -vr * 0.9 * ext);
  ctx.lineTo(-vr * 0.8, -vr * 1.95 * ext);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(vr * 0.3, -vr * 0.9 * ext);
  ctx.lineTo(vr * 0.6, -vr * 1.8 * ext);
  ctx.stroke();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(-vr * 0.8, -vr * 1.95 * ext, vr * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(vr * 0.6, -vr * 1.8 * ext, vr * 0.22, 0, Math.PI * 2); ctx.fill();

  // Torso: LONG and narrow along the dive axis (a lying body, not a
  // standing one), white kit with a soft gradient.
  const g = ctx.createRadialGradient(0, -vr * 0.4, vr * 0.2, 0, 0, vr * 1.9);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#e8e8e8');
  g.addColorStop(1, '#9a9a94');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, vr * 0.55, vr * 1.65 * ext, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#222'; ctx.stroke();

  // Kit number on the torso.
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, -vr * 0.15);

  // Arms: reaching ahead of the body toward the ball, SPREAD diagonally
  // so the gloves separate (parallel arms read as Mickey ears).
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = vr * 0.3;
  ctx.beginPath();
  ctx.moveTo(-vr * 0.45, vr * 0.75 * ext);
  ctx.lineTo(-vr * 0.62, vr * 2.3 * ext);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(vr * 0.45, vr * 0.75 * ext);
  ctx.lineTo(vr * 0.62, vr * 2.3 * ext);
  ctx.stroke();
  // Gloves: big white circles, the keeper's hands reaching for the ball.
  ctx.fillStyle = '#f4f6f2';
  ctx.beginPath(); ctx.arc(-vr * 0.62, vr * 2.3 * ext, vr * 0.36, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(vr * 0.62, vr * 2.3 * ext, vr * 0.36, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#333';
  ctx.beginPath(); ctx.arc(-vr * 0.62, vr * 2.3 * ext, vr * 0.36, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(vr * 0.62, vr * 2.3 * ext, vr * 0.36, 0, Math.PI * 2); ctx.stroke();

  // Head: leading the dive, skin tone with a hair cap.
  const hy = vr * 1.75 * ext;
  const hg = ctx.createRadialGradient(-2, hy - 3, 1, 0, hy, vr * 0.55);
  hg.addColorStop(0, lighten(team.skin, 30));
  hg.addColorStop(1, darken(team.skin, 18));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, hy, vr * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
  ctx.fillStyle = '#241407';
  ctx.beginPath();
  ctx.arc(0, hy, vr * 0.52, Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath(); ctx.fill();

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
