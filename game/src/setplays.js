// FLOODLIGHT DERBY — set plays. One clear job: every restart after the
// ball leaves play or a goal is scored — kickoff, goal kick, kick-in,
// corner — plus the golden-goal rule that ends a drawn cup tie.

import { PITCH, GOAL, clamp } from './config.js';
import { resetBall } from './ball.js';
import { formationSpot } from './players.js';

// Places every player back on their formation spot (attackers kick off).
export function resetPositions(amber, teal, attackingTeam) {
  for (const team of [amber, teal]) {
    for (const p of team.players) {
      const s = formationSpot(p);
      p.x = s.x; p.y = s.y; p.vx = 0; p.vy = 0;
      p.dive = 0; p.hasBall = false; p.stamina = Math.min(100, p.stamina + 20);
    }
  }
  // Kickoff taker stands next to the ball at the centre spot.
  const taker = (attackingTeam === 'amber' ? amber : teal).players[4];
  taker.x = PITCH.x + PITCH.w / 2 - 24;
  taker.y = PITCH.y + PITCH.h / 2 + 18;
}

// Kickoff: ball at the centre spot, teams in formation, label on screen.
export function kickoff(state, attackingTeam) {
  resetPositions(state.amber, state.teal, attackingTeam);
  resetBall(state.ball, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  const taker = (attackingTeam === 'amber' ? state.amber : state.teal).players[4];
  taker.hasBall = true;
  state.possession = attackingTeam;
  state.setPlay = { type: 'KICK-OFF', label: attackingTeam === 'amber' ? 'AMBER TO KICK OFF' : 'TEAL TO KICK OFF', t: 0 };
  state.phase = 'setplay';
}

// Goal kick: keeper places the ball at the edge of the six-yard box.
export function goalKick(state, team) {
  const gx = team === 'amber' ? PITCH.x + 70 : PITCH.x + PITCH.w - 70;
  const gy = PITCH.y + PITCH.h / 2;
  resetBall(state.ball, gx, gy);
  const keeper = (team === 'amber' ? state.amber : state.teal).players[0];
  keeper.x = gx + (team === 'amber' ? -34 : 34);
  keeper.y = gy;
  keeper.hasBall = true;
  state.possession = team;
  state.setPlay = { type: 'GOAL KICK', label: (team === 'amber' ? 'AMBER' : 'TEAL') + ' GOAL KICK', t: 0 };
  state.phase = 'setplay';
}

// Kick-in: nearest player of the team awarded the throw takes it from the
// touchline where the ball crossed.
export function kickIn(state, team, x, y) {
  const taker = nearestPlayer((team === 'amber' ? state.amber : state.teal).players, x, y);
  const yy = y < PITCH.y + PITCH.h / 2 ? PITCH.y + 16 : PITCH.y + PITCH.h - 16;
  resetBall(state.ball, clamp(x, PITCH.x + 20, PITCH.x + PITCH.w - 20), yy);
  taker.x = state.ball.x; taker.y = yy + (y < PITCH.y + PITCH.h / 2 ? 22 : -22);
  taker.hasBall = true;
  state.possession = team;
  state.setPlay = { type: 'KICK-IN', label: (team === 'amber' ? 'AMBER' : 'TEAL') + ' KICK-IN', t: 0 };
  state.phase = 'setplay';
}

// Corner: ball on the corner arc, taker beside it, a runner at the far post.
export function corner(state, team) {
  const attackingRight = team === 'amber'; // Amber attacks right
  const top = state.ball.y < PITCH.y + PITCH.h / 2;
  const cx = attackingRight ? PITCH.x + PITCH.w - 14 : PITCH.x + 14;
  const cy = top ? PITCH.y + 14 : PITCH.y + PITCH.h - 14;
  resetBall(state.ball, cx, cy);
  const taker = (team === 'amber' ? state.amber : state.teal).players[3];
  taker.x = cx + (attackingRight ? -26 : 26);
  taker.y = cy + (top ? 26 : -26);
  taker.hasBall = true;
  // Far-post runner for the cross to find.
  const runner = (team === 'amber' ? state.amber : state.teal).players[4];
  runner.x = attackingRight ? PITCH.x + PITCH.w - 120 : PITCH.x + 120;
  runner.y = PITCH.y + PITCH.h / 2 + (top ? 90 : -90);
  state.possession = team;
  state.setPlay = { type: 'CORNER', label: (team === 'amber' ? 'AMBER' : 'TEAL') + ' CORNER', t: 0 };
  state.phase = 'setplay';
}

export function nearestPlayer(players, x, y) {
  let best = players[0], bd = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Decide the restart from a ball-out event (ball.js event strings).
// Returns a short human line for the event ticker.
export function handleBallOut(state, event) {
  const ball = state.ball;
  if (event === 'goal-amber' || event === 'goal-teal') return null; // goals handled in main.js
  if (event === 'out-touch') {
    // The team that did NOT touch it last throws it in.
    const team = ball.lastTouch === 'amber' ? 'teal' : 'amber';
    kickIn(state, team, ball.x, ball.y);
    return 'Kick-in — ' + (team === 'amber' ? 'Amber' : 'Teal') + ' ball';
  }
  if (event === 'out-goal-amber' || event === 'out-goal-teal') {
    const lastTouch = event === 'out-goal-amber' ? 'amber' : 'teal';
    const leftSide = ball.x < PITCH.x + PITCH.w / 2;
    // Out behind the left goal line (Amber's goal) off Teal = goal kick
    // Amber; off Amber = corner Teal. Mirror on the right.
    const ownGoalTeam = leftSide ? 'amber' : 'teal';
    if (lastTouch === ownGoalTeam) {
      corner(state, lastTouch === 'amber' ? 'teal' : 'amber');
      return 'Corner — ' + (lastTouch === 'amber' ? 'Teal' : 'Amber') + ' to cross';
    }
    goalKick(state, ownGoalTeam);
    return 'Goal kick — ' + (ownGoalTeam === 'amber' ? 'Amber' : 'Teal');
  }
  return null;
}

// Golden goal: a draw at 2:00 goes to sudden death — next goal wins the tie.
export function startGoldenGoal(state) {
  state.goldenGoal = true;
  state.setPlay = { type: 'GOLDEN GOAL', label: 'GOLDEN GOAL — NEXT GOAL WINS', t: 0 };
  state.phase = 'setplay';
  kickoff(state, 'amber');
  state.setPlay = { type: 'GOLDEN GOAL', label: 'GOLDEN GOAL — NEXT GOAL WINS', t: 0 };
}
