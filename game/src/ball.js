// FLOODLIGHT DERBY — the ball. One clear job: ball physics (roll, friction,
// bounce, shot rise) plus the two questions only the ball can answer:
// did it cross a goal line, and did it leave the pitch (and how)?

import { PITCH, GOAL, BALL_R, clamp } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0, z: 0, vz: 0, // z = height off the grass (shots rise)
    spin: 0, trail: [], lastTouch: null, // 'amber' | 'teal'
  };
}

export function resetBall(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.trail.length = 0;
}

export function kickBall(ball, vx, vy, vz, team) {
  ball.vx = vx; ball.vy = vy; ball.vz = vz || 0;
  ball.lastTouch = team;
}

// One physics step. Returns an event string or null:
// 'goal-amber' | 'goal-teal' | 'out-touch' | 'out-goal-amber' |
// 'out-goal-teal' | 'post' (shot hit the woodwork).
export function stepBall(ball, dt) {
  const goalTop = PITCH.y + (PITCH.h - GOAL.mouth) / 2;
  const goalBottom = goalTop + GOAL.mouth;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 520 * dt; // gravity pulls a rising shot down
  if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }

  // Rolling friction on the grass (less while airborne).
  const f = ball.z > 2 ? 0.995 : 0.90;
  ball.vx *= Math.pow(f, dt * 60);
  ball.vy *= Math.pow(f, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }

  // Trail for the pass/shot "travels" feel (capped, newest last).
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const left = PITCH.x, right = PITCH.x + PITCH.w;
  const top = PITCH.y, bottom = PITCH.y + PITCH.h;
  const inMouth = ball.y > goalTop && ball.y < goalBottom;

  // Goal lines: inside the mouth the ball crosses into the net for a goal;
  // outside the mouth it is out (corner or goal kick, decided by lastTouch).
  // There is deliberately no wall on the goal line outside the mouth — a
  // shot that misses must leave the pitch for a goal kick, not bounce back.
  if (ball.x < left - GOAL.depth) {
    if (inMouth) return 'goal-teal'; // Teal scores in Amber's (left) goal
    return ball.lastTouch === 'amber' ? 'out-goal-amber' : 'out-goal-teal';
  }
  if (ball.x > right + GOAL.depth) {
    if (inMouth) return 'goal-amber';
    return ball.lastTouch === 'teal' ? 'out-goal-teal' : 'out-goal-amber';
  }
  // Out behind the goal line but not yet at net depth: the ball has left
  // the pitch outside the mouth — award the restart now.
  if ((ball.x < left || ball.x > right) && !inMouth) {
    if (ball.x < left) return ball.lastTouch === 'amber' ? 'out-goal-amber' : 'out-goal-teal';
    return ball.lastTouch === 'teal' ? 'out-goal-teal' : 'out-goal-amber';
  }
  // Goal posts: small circles at the mouth corners. A fast ball that
  // touches one deflects off the woodwork; anything else sails past.
  for (const [px, py] of [[left, goalTop], [left, goalBottom], [right, goalTop], [right, goalBottom]]) {
    const dx = ball.x - px, dy = ball.y - py;
    const d = Math.hypot(dx, dy);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (d < BALL_R + 4 && d > 0.01 && speed > 200) {
      const nx = dx / d, ny = dy / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx = (ball.vx - 2 * dot * nx) * 0.55;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.55;
        return 'post';
      }
    }
  }
  // Touchlines: bounce back in (a kick-in is awarded by the caller when
  // the ball actually crosses; the bounce keeps play readable).
  if (ball.y < top + BALL_R) { ball.y = top + BALL_R; ball.vy = Math.abs(ball.vy) * 0.5; return 'out-touch'; }
  if (ball.y > bottom - BALL_R) { ball.y = bottom - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.5; return 'out-touch'; }
  return null;
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }

// Render scale of the ball while it rises: the ball grows and its shadow
// shrinks, so a shot reads as rising off the grass.
export function ballScale(ball) { return 1 + clamp(ball.z / 220, 0, 0.45); }
export function ballShadowScale(ball) { return 1 - clamp(ball.z / 260, 0, 0.55); }
