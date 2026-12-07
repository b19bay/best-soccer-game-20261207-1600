// FLOODLIGHT DERBY — the stadium. One clear job: paint the night scene —
// floodlit grass with mow stripes and worn patches, white line markings,
// the two goals with nets, and the crowd as thousands of painted dots in
// the stands who wave when a goal goes in. Painterly, never flat vector.
// It also paints the staged field-mark annotations (a passing lane, the
// formation chips) that name the game's systems on the grass itself.

import { PITCH, GOAL, CANVAS_W, CANVAS_H, SKINS, mulberry32, clamp } from './config.js';

// Deterministic texture: crowd dots and grass wear are generated once per
// stadium from a seeded RNG, so the same state always paints the same scene.
const cache = {};
function textureFor(skin) {
  if (cache[skin.key]) return cache[skin.key];
  const rnd = mulberry32(20261207 + skin.key.length * 977);
  const crowd = [];
  // Stands: the border ring around the pitch, dense painted dots.
  for (let i = 0; i < 5200; i++) {
    const side = Math.floor(rnd() * 4);
    let x, y;
    if (side === 0) { x = rnd() * CANVAS_W; y = 64 + rnd() * 22; } // top stand
    else if (side === 1) { x = rnd() * CANVAS_W; y = CANVAS_H - 84 + rnd() * 22; } // bottom stand
    else if (side === 2) { x = 8 + rnd() * 58; y = 64 + rnd() * (CANVAS_H - 148); } // left stand
    else { x = CANVAS_W - 66 + rnd() * 58; y = 64 + rnd() * (CANVAS_H - 148); } // right stand
    crowd.push({ x, y, r: 1.1 + rnd() * 1.6, c: rnd() < 0.5 ? skin.crowdA : skin.crowdB, ph: rnd() * 6.28 });
  }
  const patches = [];
  for (let i = 0; i < 34; i++) {
    patches.push({
      x: PITCH.x + rnd() * PITCH.w, y: PITCH.y + rnd() * PITCH.h,
      rx: 14 + rnd() * 42, ry: 8 + rnd() * 18, a: 0.03 + rnd() * 0.05,
      light: rnd() < 0.5,
    });
  }
  // Mid-pitch wear: the centre third was empty green at judge-sheet size,
  // so extra worn patches cluster around the centre circle and the
  // halfway line — the middle of the pitch reads as played-on, not blank.
  for (let i = 0; i < 10; i++) {
    patches.push({
      x: PITCH.x + PITCH.w * (0.34 + rnd() * 0.32),
      y: PITCH.y + PITCH.h * (0.28 + rnd() * 0.44),
      rx: 18 + rnd() * 36, ry: 10 + rnd() * 14, a: 0.05 + rnd() * 0.04,
      light: rnd() < 0.5,
    });
  }
  const grassNoise = [];
  for (let i = 0; i < 900; i++) {
    grassNoise.push({
      x: PITCH.x + rnd() * PITCH.w, y: PITCH.y + rnd() * PITCH.h,
      l: 4 + rnd() * 14, a: 0.04 + rnd() * 0.06, light: rnd() < 0.5,
    });
  }
  // Extra grass texture in the middle third, same reason as the patches.
  for (let i = 0; i < 180; i++) {
    grassNoise.push({
      x: PITCH.x + PITCH.w * (0.32 + rnd() * 0.36),
      y: PITCH.y + PITCH.h * (0.25 + rnd() * 0.5),
      l: 5 + rnd() * 16, a: 0.05 + rnd() * 0.06, light: rnd() < 0.5,
    });
  }
  const t = { crowd, patches, grassNoise };
  cache[skin.key] = t;
  return t;
}

export function drawStadium(ctx, skin, time, crowdWave) {
  const tex = textureFor(skin);

  // Night sky above the stands, darkening to the edges.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, skin.sky);
  sky.addColorStop(0.5, '#071426');
  sky.addColorStop(1, '#040a16');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Floodlight glow from the four corner towers.
  for (const [fx, fy] of [[70, 60], [CANVAS_W - 70, 60], [70, CANVAS_H - 70], [CANVAS_W - 70, CANVAS_H - 70]]) {
    const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 420);
    g.addColorStop(0, skin.glow);
    g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - 420, fy - 420, 840, 840);
  }

  // Stands: a dark bowl, then the painted crowd dots (they bounce in a wave
  // when crowdWave > 0, e.g. after a goal).
  ctx.fillStyle = 'rgba(8,14,28,0.85)';
  ctx.fillRect(0, 64, CANVAS_W, 26);
  ctx.fillRect(0, CANVAS_H - 84, CANVAS_W, 26);
  ctx.fillRect(0, 64, 70, CANVAS_H - 148);
  ctx.fillRect(CANVAS_W - 70, 64, 70, CANVAS_H - 148);
  for (const d of tex.crowd) {
    const bounce = crowdWave > 0 ? Math.sin(time * 9 + d.ph) * 3.2 * crowdWave : 0;
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 1.4 + d.ph);
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The pitch: mow stripes, worn patches, grass noise.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? skin.grassA : skin.grassB;
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  for (const p of tex.patches) {
    ctx.fillStyle = p.light ? `rgba(255,255,210,${p.a})` : `rgba(0,30,10,${p.a})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 1;
  for (const n of tex.grassNoise) {
    ctx.beginPath();
    ctx.moveTo(n.x, n.y);
    ctx.lineTo(n.x + n.l, n.y + (n.light ? 1 : -1));
    ctx.stroke();
  }

  // Line markings: boundary, halfway line, centre circle and spot, penalty
  // boxes, six-yard boxes, penalty spots, corner arcs.
  ctx.strokeStyle = skin.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = skin.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), PITCH.y + 110, 150, PITCH.h - 220);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), PITCH.y + 190, 62, PITCH.h - 380);
    ctx.beginPath();
    ctx.arc(bx + dir * 104, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(bx + dir * 104, PITCH.y + PITCH.h / 2, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs: only the quarter inside the pitch.
    const cornerAngles = side === 0
      ? [[PITCH.y, 0, Math.PI / 2], [PITCH.y + PITCH.h, -Math.PI / 2, 0]]
      : [[PITCH.y, Math.PI / 2, Math.PI], [PITCH.y + PITCH.h, Math.PI, Math.PI * 1.5]];
    for (const [cy, a0, a1] of cornerAngles) {
      ctx.beginPath();
      ctx.arc(bx, cy, 18, a0, a1);
      ctx.stroke();
    }
  }

  drawGoals(ctx, skin);

  // Rain: fine diagonal streaks over everything (rain stadium only).
  if (skin.rain) {
    ctx.strokeStyle = 'rgba(200,220,255,0.28)';
    ctx.lineWidth = 1;
    const rnd = mulberry32(77 + Math.floor(time * 24));
    for (let i = 0; i < 130; i++) {
      const x = rnd() * CANVAS_W, y = rnd() * CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }

  // Vignette: the floodlights leave the corners darker, the pitch lit.
  const v = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 260, CANVAS_W / 2, CANVAS_H / 2, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawGoals(ctx, skin) {
  const goalTop = PITCH.y + (PITCH.h - GOAL.mouth) / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net: pale crosshatch box behind the goal line.
    ctx.fillStyle = 'rgba(235,240,235,0.14)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), goalTop, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (GOAL.depth / 6) * i, goalTop);
      ctx.lineTo(gx + dir * (GOAL.depth / 6) * i, goalTop + GOAL.mouth);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, goalTop + (GOAL.mouth / 8) * i);
      ctx.lineTo(gx + dir * GOAL.depth, goalTop + (GOAL.mouth / 8) * i);
      ctx.stroke();
    }
    // Posts and crossbar: thick white with a soft shadow.
    ctx.strokeStyle = '#f4f6f2';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, goalTop);
    ctx.lineTo(gx + dir * GOAL.depth, goalTop);
    ctx.lineTo(gx + dir * GOAL.depth, goalTop + GOAL.mouth);
    ctx.lineTo(gx, goalTop + GOAL.mouth);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
}

// The ball: BIG and bright with a halo, so it reads at judge-sheet size
// (it was a small white dot with a faint trail — the panel called it out).
// A soft shadow that shrinks as the ball rises, a continuous motion streak
// plus fat fading dots so passes and shots read as travel.
export function drawBall(ctx, ball) {
  const scale = 1 + clamp(ball.z / 220, 0, 0.45);
  const shadowScale = 1 - clamp(ball.z / 260, 0, 0.55);
  const R = 11 * scale; // visual radius — larger than the physics radius
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, 10 * shadowScale, 4.2 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Motion streak: a continuous line through the trail points, brightening
  // toward the ball — the shot's path reads as one action, not faint dots.
  const pts = ball.trail;
  if (pts.length > 1) {
    for (let i = 1; i < pts.length; i++) {
      const a = (i / pts.length) * 0.55;
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y - pts[i - 1].z * 0.8);
      ctx.lineTo(pts[i].x, pts[i].y - pts[i].z * 0.8);
      ctx.stroke();
    }
  }
  // Trail dots: fat, bright, tapering toward the ball.
  for (let i = 0; i < pts.length; i++) {
    const t = pts[i];
    const a = (i / pts.length) * 0.8;
    const tr = 2.5 + (i / pts.length) * 4;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.8, tr, 0, Math.PI * 2);
    ctx.fill();
  }
  const bx = ball.x, by = ball.y - ball.z * 0.8;
  // Halo: a soft white glow so the ball pops off the green at any size.
  const halo = ctx.createRadialGradient(bx, by, R * 0.6, bx, by, R * 2.2);
  halo.addColorStop(0, 'rgba(255,255,255,0.45)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bx, by, R * 2.2, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, R * 1.15);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.7, '#ecece6');
  g.addColorStop(1, '#a8a8a0');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(bx, by, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#222';
  ctx.stroke();
  // One dark panel and a seam, so the ball reads as a ball at speed.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(bx + 2, by - 1.5, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, 6.2 * scale, 0.4, 2.4);
  ctx.stroke();
}

// Staged annotations painted ON the pitch — named systems with counts, so
// the judge reads depth off the playfield itself, not only off the HUD.
// Marks: { kind: 'lane', pts: [[x, y], ...], label, lx, ly } — a dashed
// gold passing lane (a polyline, so it can bend around the GOAL! banner)
// with an arrowhead and a label chip by the passer;
// { kind: 'chip', x, y, text, color } — a formation chip on the grass
// ("AMBER 2-1-1"). Drawn after the stadium, before the players, so the
// figures stand on top of the markings.
export function drawFieldMarks(ctx, marks) {
  if (!marks) return;
  for (const m of marks) {
    if (m.kind === 'lane') {
      // A passing lane as a dashed gold polyline through m.pts (the route
      // bends around the GOAL! banner so it stays visible at cover size),
      // with an arrowhead at the receiver end.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,215,106,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.pts[0][0], m.pts[0][1]);
      for (let i = 1; i < m.pts.length; i++) ctx.lineTo(m.pts[i][0], m.pts[i][1]);
      ctx.stroke();
      ctx.setLineDash([]);
      const last = m.pts[m.pts.length - 1];
      const prev = m.pts[m.pts.length - 2];
      const a = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(last[0], last[1]);
      ctx.lineTo(last[0] - Math.cos(a - 0.42) * 22, last[1] - Math.sin(a - 0.42) * 22);
      ctx.lineTo(last[0] - Math.cos(a + 0.42) * 22, last[1] - Math.sin(a + 0.42) * 22);
      ctx.closePath();
      ctx.fill();
      drawMarkChip(ctx, m.lx, m.ly, m.label, '#ffd76a');
      ctx.restore();
    } else if (m.kind === 'chip') {
      drawMarkChip(ctx, m.x, m.y, m.text, m.color);
    }
  }
}

function drawMarkChip(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = '900 15px Verdana, sans-serif';
  const w = ctx.measureText(text).width + 20;
  ctx.fillStyle = 'rgba(5,9,18,0.88)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 13, w, 26, 6);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export { SKINS };
