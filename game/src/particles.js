// FLOODLIGHT DERBY — particles and feel. One clear job: the things that
// make the game feel alive — goal confetti, the crowd wave, screen shake
// on a shot, and the pass-trail sparks — each with a tiny update/draw pair.

import { CANVAS_W, CANVAS_H, mulberry32, clamp } from './config.js';

export function makeFx() {
  return { confetti: [], shake: 0, crowdWave: 0, sparks: [], rnd: mulberry32(99) };
}

export function goalBurst(fx, x, y) {
  fx.shake = 9;
  fx.crowdWave = 1;
  const rnd = fx.rnd;
  const colours = ['#f5a623', '#17b8a6', '#ffffff', '#ffd76a', '#ff8a7a', '#7ddc5a'];
  for (let i = 0; i < 180; i++) {
    confettiPush(fx, {
      x, y,
      vx: (rnd() - 0.5) * 520, vy: -80 - rnd() * 420,
      w: 5 + rnd() * 6, h: 3 + rnd() * 4,
      c: colours[Math.floor(rnd() * colours.length)],
      rot: rnd() * 6.28, vr: (rnd() - 0.5) * 12, life: 1.6 + rnd() * 1.2,
    });
  }
}

function confettiPush(fx, p) { fx.confetti.push(p); }

export function kickSparks(fx, x, y, dirX, dirY) {
  for (let i = 0; i < 8; i++) {
    fx.sparks.push({
      x, y, vx: dirX * (60 + i * 18) + (Math.random() - 0.5) * 60,
      vy: dirY * (60 + i * 18) + (Math.random() - 0.5) * 60,
      life: 0.25 + i * 0.02,
    });
  }
}

export function stepFx(fx, dt) {
  fx.shake = Math.max(0, fx.shake - dt * 26);
  fx.crowdWave = Math.max(0, fx.crowdWave - dt * 0.22);
  for (const p of fx.confetti) {
    p.vy += 420 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += p.vr * dt; p.life -= dt;
  }
  fx.confetti = fx.confetti.filter((p) => p.life > 0 && p.y < CANVAS_H + 20);
  for (const s of fx.sparks) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
  }
  fx.sparks = fx.sparks.filter((s) => s.life > 0);
}

export function drawFx(ctx, fx, time) {
  // Screen shake: translate the whole scene briefly after a goal or a big shot.
  if (fx.shake > 0.2) {
    const dx = (Math.random() - 0.5) * fx.shake;
    const dy = (Math.random() - 0.5) * fx.shake;
    ctx.translate(dx, dy);
  }
  for (const s of fx.sparks) {
    ctx.fillStyle = `rgba(255,240,180,${clamp(s.life * 3, 0, 0.9)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of fx.confetti) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.c;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Big centre-screen banner (GOAL!, FULL TIME, GOLDEN GOAL) with a painted
// slab behind the text so it reads over any frame.
export function drawBanner(ctx, text, sub, progress) {
  // progress 0..1: slides in, holds, slides out.
  const slide = progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
  const alpha = clamp(slide, 0, 1);
  const y = CANVAS_H / 2 - 40 + (1 - slide) * 24;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(6,10,20,0.82)';
  const w = ctx.measureText(text).width;
  ctx.fillRect(CANVAS_W / 2 - 330, y - 46, 660, 108);
  ctx.strokeStyle = '#f5a623';
  ctx.lineWidth = 3;
  ctx.strokeRect(CANVAS_W / 2 - 330, y - 46, 660, 108);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 56px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_W / 2, y);
  if (sub) {
    ctx.fillStyle = '#e8f2e4';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText(sub, CANVAS_W / 2, y + 42);
  }
  ctx.restore();
}
