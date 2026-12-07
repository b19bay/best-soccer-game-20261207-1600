// FLOODLIGHT DERBY — the HUD. One clear job: everything drawn over the
// pitch that tells the match story — scoreboard and clock, set-play label,
// event ticker, charge meter, controls legend, and the full-time result
// screen with stats. All canvas-drawn so it is identical in screenshots.

import { CANVAS_W, CANVAS_H, PITCH, TEAMS, fmtClock } from './config.js';

export function drawHUD(ctx, state) {
  const { score, clock, goldenGoal, skin, phase } = state;
  // Top bar: dark slab with a gold rule.
  ctx.fillStyle = 'rgba(5,9,18,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(0, 64, CANVAS_W, 3);

  // Team names.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px Verdana, sans-serif';
  ctx.fillStyle = TEAMS.amber.kit;
  ctx.fillText('AMBER ATHLETIC', 220, 26);
  ctx.fillStyle = TEAMS.teal.kit;
  ctx.fillText('TEAL TOWN', CANVAS_W - 220, 26);

  // Score in the middle, big and readable.
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText(`${score.amber} — ${score.teal}`, CANVAS_W / 2, 26);
  // Clock under the score (or GOLDEN GOAL in sudden death).
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillStyle = goldenGoal ? '#ffd76a' : '#dfe9dc';
  ctx.fillText(goldenGoal ? 'GOLDEN GOAL' : fmtClock(clock), CANVAS_W / 2, 50);

  // Stadium name + match minute, left and right of the bar.
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#9fb3a8';
  ctx.textAlign = 'left';
  ctx.fillText(skin.name + ' STADIUM · 5-A-SIDE', 16, 52);
  ctx.textAlign = 'right';
  ctx.fillText(phase === 'title' ? '1/2/3 STADIUM' : '2:00 CUP TIE', CANVAS_W - 16, 52);

  // Set-play label under the top bar, centred.
  if (state.setPlay && state.setPlay.t < 2.2) {
    ctx.save();
    ctx.globalAlpha = state.setPlay.t < 1.8 ? 1 : (2.2 - state.setPlay.t) / 0.4;
    ctx.fillStyle = 'rgba(6,10,20,0.85)';
    ctx.fillRect(CANVAS_W / 2 - 210, 76, 420, 30);
    ctx.strokeStyle = '#f5a623';
    ctx.lineWidth = 2;
    ctx.strokeRect(CANVAS_W / 2 - 210, 76, 420, 30);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '900 17px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.setPlay.label, CANVAS_W / 2, 92);
    ctx.restore();
  }

  drawTicker(ctx, state);
  drawLegend(ctx, state);
}

// Event ticker: last three events, bottom bar, most recent first.
export function drawTicker(ctx, state) {
  ctx.fillStyle = 'rgba(5,9,18,0.92)';
  ctx.fillRect(0, CANVAS_H - 52, CANVAS_W, 52);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(0, CANVAS_H - 52, CANVAS_W, 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14px Verdana, sans-serif';
  const events = state.events.slice(-3);
  events.forEach((e, i) => {
    ctx.fillStyle = i === events.length - 1 ? '#ffffff' : '#9fb3a8';
    // Stack the three lines in the 52px bar.
    ctx.fillText(e, 16, CANVAS_H - 42 + i * 14);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb3a8';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('P pause · M mute · R rematch', CANVAS_W - 16, CANVAS_H - 18);
}

export function drawLegend(ctx, state) {
  if (state.phase === 'fulltime') return;
  // Dark slab behind the legend so it reads over the crowd dots.
  ctx.fillStyle = 'rgba(5,9,18,0.72)';
  ctx.fillRect(8, CANVAS_H - 72, 760, 18);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(223,233,220,0.92)';
  ctx.fillText(
    'WASD move · SPACE pass · hold J / click to shoot (release to fire) · SHIFT sprint · TAB switch player',
    16, CANVAS_H - 62,
  );
}

// Charge meter above the controlled player while shooting is held.
export function drawCharge(ctx, x, y, charge) {
  const w = 54, h = 8;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  const g = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
  g.addColorStop(0, '#7ddc5a');
  g.addColorStop(0.6, '#f5c542');
  g.addColorStop(1, '#ef4444');
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, y, w * charge, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(charge > 0.85 ? 'POWER SHOT!' : 'SHOT', x, y - 10);
}

// Title screen: the game name, the three stadiums, controls, and the
// "press SPACE" call to action — also the kickoff screenshot's frame.
export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,16,0.66)';
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 64px Verdana, sans-serif';
  ctx.fillText('FLOODLIGHT DERBY', CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('5-a-side under the lights — 2-minute cup ties, 1 golden goal', CANVAS_W / 2, 248);
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillStyle = '#dfe9dc';
  ctx.fillText('AMBER ATHLETIC  vs  TEAL TOWN', CANVAS_W / 2, 292);
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillStyle = '#9fb3a8';
  ctx.fillText('Pick a stadium:  1  NIGHT      2  DUSK      3  RAIN', CANVAS_W / 2, 340);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.fillText('WASD move · SPACE pass · hold J or click to shoot · SHIFT sprint · TAB switch', CANVAS_W / 2, 396);
  ctx.fillText('4 set plays: kickoff, goal kick, kick-in, corner · 2 formations · stamina matters', CANVAS_W / 2, 424);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '900 26px Verdana, sans-serif';
    ctx.fillText('PRESS SPACE TO KICK OFF', CANVAS_W / 2, 486);
  }
}

// Full-time result screen: winner, final score, and the match stats.
export function drawResult(ctx, state) {
  const { score, stats } = state;
  const winner = score.amber > score.teal ? 'AMBER ATHLETIC' :
    score.teal > score.amber ? 'TEAL TOWN' : 'DRAW';
  ctx.fillStyle = 'rgba(4,8,16,0.78)';
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 46px Verdana, sans-serif';
  ctx.fillText(state.goldenGoal && winner !== 'DRAW' ? 'GOLDEN GOAL — ' + winner + ' WIN' :
    winner === 'DRAW' ? 'FULL TIME — DRAW' : 'FULL TIME — ' + winner + ' WIN', CANVAS_W / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px Verdana, sans-serif';
  ctx.fillText(`${score.amber} — ${score.teal}`, CANVAS_W / 2, 250);

  // Stats panel: shots, passes, possession, distance run.
  const rows = [
    ['SHOTS', stats.shots.amber, stats.shots.teal],
    ['PASSES', `${stats.passes.amber.ok}/${stats.passes.amber.all}`, `${stats.passes.teal.ok}/${stats.passes.teal.all}`],
    ['POSSESSION', stats.possession.amber + '%', stats.possession.teal + '%'],
    ['DISTANCE RUN', (stats.distance.amber / 1000).toFixed(1) + ' km', (stats.distance.teal / 1000).toFixed(1) + ' km'],
  ];
  ctx.font = 'bold 19px Verdana, sans-serif';
  const y0 = 330;
  ctx.fillStyle = '#f5a623';
  ctx.fillText('AMBER', CANVAS_W / 2 - 190, y0);
  ctx.fillStyle = '#17b8a6';
  ctx.fillText('TEAL', CANVAS_W / 2 + 190, y0);
  ctx.fillStyle = '#dfe9dc';
  rows.forEach((r, i) => {
    const y = y0 + 34 + i * 30;
    ctx.fillText(r[0], CANVAS_W / 2, y);
    ctx.fillStyle = '#f5a623';
    ctx.fillText(String(r[1]), CANVAS_W / 2 - 190, y);
    ctx.fillStyle = '#17b8a6';
    ctx.fillText(String(r[2]), CANVAS_W / 2 + 190, y);
    ctx.fillStyle = '#dfe9dc';
  });
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '900 24px Verdana, sans-serif';
    ctx.fillText('PRESS R FOR A REMATCH', CANVAS_W / 2, y0 + 34 + rows.length * 30 + 22);
  }
}
