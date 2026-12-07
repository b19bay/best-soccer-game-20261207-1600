// FLOODLIGHT DERBY — the brains. One clear job: decide where every
// non-controlled player runs each frame — pressing, marking, supporting,
// and the keeper tracking the ball and diving on shots.

import { PITCH, GOAL, clamp, dist, angleTo } from './config.js';
import { movePlayer, formationSpot } from './players.js';

function nearestTo(players, x, y, exclude) {
  let best = null, bd = Infinity;
  for (const p of players) {
    if (p === exclude) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return { p: best, d: bd };
}

function ownGoalX(teamKey) {
  return teamKey === 'amber' ? PITCH.x : PITCH.x + PITCH.w;
}
function enemyGoalX(teamKey) {
  return teamKey === 'amber' ? PITCH.x + PITCH.w : PITCH.x;
}
function goalCenterY() { return PITCH.y + PITCH.h / 2; }

// The keeper stays on the goal line, shuffling with the ball's height, and
// dives when a shot is on target and close enough to reach.
export function keeperThink(keeper, ball, dt) {
  const gx = ownGoalX(keeper.team);
  const kx = keeper.team === 'amber' ? gx + 14 : gx - 14;
  const targetY = clamp(ball.y, PITCH.y + 120, PITCH.y + PITCH.h - 120);
  movePlayer(keeper, kx, targetY, dt, false);
  keeper.dive = Math.max(0, (keeper.dive || 0) - dt * 1.8);
  const ballComing = keeper.team === 'amber' ? ball.vx < -260 : ball.vx > 260;
  const inMouth = ball.y > PITCH.y + (PITCH.h - GOAL.mouth) / 2 &&
    ball.y < PITCH.y + (PITCH.h + GOAL.mouth) / 2;
  const close = dist(keeper.x, keeper.y, ball.x, ball.y) < 260;
  if (ballComing && inMouth && close && keeper.dive <= 0) {
    keeper.dive = 1;
    keeper.diveDir = ball.y > keeper.y ? 1 : -1;
  }
}

// Teal (the AI side) when it has the ball: carrier dribbles at the Amber
// goal and passes when pressed; the rest move to support spots.
export function aiAttack(team, ball, dt, onPass) {
  const carrier = team.players.reduce((a, p) => (p.hasBall ? p : a), null);
  for (const p of team.players) {
    if (p.role === 'GK') { keeperThink(p, ball, dt); continue; }
    if (p === carrier) {
      const gx = enemyGoalX(p.team);
      const tx = gx + (p.team === 'amber' ? -60 : 60);
      const ty = goalCenterY() + (p.num % 2 ? -40 : 40);
      movePlayer(p, tx, ty, dt, true);
      // Pressed hard? Lay it off to a teammate in space.
      const opp = team.opp;
      if (opp) {
        const press = nearestTo(opp.players, p.x, p.y);
        if (press.p && press.d < 55 && Math.random() < 0.02) {
          const mate = team.players.filter((q) => q !== p && q.role !== 'GK')
            .sort((a, b) => dist(b.x, b.y, gx, goalCenterY()) - dist(a.x, a.y, gx, goalCenterY()))[0];
          if (mate && onPass) onPass(p, mate);
        }
      }
    } else {
      // Support: push up into space ahead of the ball, keep shape.
      const spot = formationSpot(p);
      const push = p.team === 'amber' ? 90 : -90;
      const tx = clamp(spot.x + push * 0.4 + (ball.x - spot.x) * 0.35, PITCH.x + 30, PITCH.x + PITCH.w - 30);
      const ty = clamp(spot.y + (ball.y - spot.y) * 0.3, PITCH.y + 30, PITCH.y + PITCH.h - 30);
      movePlayer(p, tx, ty, dt, false);
    }
  }
}

// Defending: nearest player presses the carrier, the second cuts the
// passing lane, everyone else falls back toward their formation spot.
export function aiDefend(team, ball, carrier, dt) {
  for (const p of team.players) {
    if (p.role === 'GK') { keeperThink(p, ball, dt); continue; }
    const spot = formationSpot(p);
    const press = nearestTo(team.players, ball.x, ball.y);
    if (p === press.p) {
      movePlayer(p, ball.x, ball.y, dt, true);
    } else {
      // Fall back between the ball and our own goal, biased to home spot.
      const gx = ownGoalX(p.team);
      const tx = clamp(spot.x * 0.6 + (ball.x * 0.25 + gx * 0.15), PITCH.x + 30, PITCH.x + PITCH.w - 30);
      const ty = clamp(spot.y * 0.6 + ball.y * 0.4, PITCH.y + 30, PITCH.y + PITCH.h - 30);
      movePlayer(p, tx, ty, dt, false);
    }
  }
}

// Amber teammates (the human's side) when Amber has the ball: make runs
// into space ahead of the carrier so a pass always has a target.
export function teammateSupport(team, ball, controlled, dt) {
  for (const p of team.players) {
    if (p === controlled || p.role === 'GK') {
      if (p.role === 'GK') keeperThink(p, ball, dt);
      continue;
    }
    const spot = formationSpot(p);
    const dir = team.team.attacksRight ? 1 : -1;
    const tx = clamp(spot.x + dir * 110 + (ball.x - spot.x) * 0.3, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    const ty = clamp(spot.y + (ball.y - spot.y) * 0.35, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    movePlayer(p, tx, ty, dt, false);
  }
}

// Pick the best pass receiver: the teammate most in the direction the
// carrier is facing, weighted by openness (distance to nearest opponent).
export function bestReceiver(team, carrier, dirX, dirY) {
  let best = null, bestScore = -Infinity;
  for (const p of team.players) {
    if (p === carrier || p.role === 'GK') continue;
    const dx = p.x - carrier.x, dy = p.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const align = (dx * dirX + dy * dirY) / d; // 1 = straight ahead
    let openness = 400;
    if (team.opp) {
      const near = nearestTo(team.opp.players, p.x, p.y);
      openness = near.d;
    }
    const score = align * 2 + Math.min(openness, 400) / 200 - d / 900;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}
