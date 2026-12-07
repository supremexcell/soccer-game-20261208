// RIVERSIDE CUP — world.js
// The match itself. One clear job: players, ball, rules and AI —
// everything the game simulates, and nothing it draws.
//
// The match runs in phases: title (players idle in formation), playing,
// celebrate (after a goal, the ball rolls and the crowd roars), fulltime.
// The world emits events (goal, pass, shot, whistle, ...) that main.js
// turns into sound and juice; it never touches the screen itself.
//
// Coordinates are world units = screen pixels, y up, origin bottom-left.
// Reds defend the left goal and attack right; Blues the mirror image.

import {
  PITCH, PITCH_CX, PITCH_CY, GOAL, BALL, PLAYER, STAMINA,
  PASS, SHOT, STEAL_SECONDS, AI_SHOOT_RANGE,
  MATCH_SECONDS, CELEBRATE_SECONDS, KICKOFF_SECONDS,
} from './config.js';
import { clamp, dist, dot, len } from './random.js';

/** Formation homes: GK, two defenders, two forwards, per team. */
const HOMES = {
  red: [
    { role: 'GK', x: 108, y: 335 },
    { role: 'DF', x: 300, y: 200 },
    { role: 'DF', x: 300, y: 470 },
    { role: 'FW', x: 520, y: 240 },
    { role: 'FW', x: 520, y: 430 },
  ],
  blue: [
    { role: 'GK', x: 1172, y: 335 },
    { role: 'DF', x: 980, y: 200 },
    { role: 'DF', x: 980, y: 470 },
    { role: 'FW', x: 760, y: 240 },
    { role: 'FW', x: 760, y: 430 },
  ],
};

export function createWorld() {
  const players = [];
  for (const team of ['red', 'blue']) {
    HOMES[team].forEach((home, i) => {
      players.push({
        id: `${team}${i + 1}`,
        team,
        role: home.role,
        num: i + 1,
        x: home.x, y: home.y, vx: 0, vy: 0,
        hx: home.x, hy: home.y,
        facing: { x: team === 'red' ? 1 : -1, y: 0 },
        stamina: STAMINA.max,
        exhausted: false,
        diveT: 0,
        diveX: 0, diveY: 0,
        moving: false,
      });
    });
  }
  const W = {
    players,
    ball: { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 'red' },
    scoreRed: 0,
    scoreBlue: 0,
    clock: MATCH_SECONDS,
    phase: 'title',
    celebrateTimer: 0,
    kickoffTimer: 0,
    kickoffTeam: 'red',
    scorer: null,
    controlled: players[3],
    stealTimer: 0,
    aiShootCooldown: 0,
    aiPassCooldown: 0,
    crowdEnergy: 0,
    stats: { shotsRed: 0, shotsBlue: 0, passesRed: 0, passesBlue: 0, possRed: 0, possBlue: 0 },
  };
  resetKickoff(W, 'red');
  return W;
}

export function reds(W) { return W.players.filter((p) => p.team === 'red'); }
export function blues(W) { return W.players.filter((p) => p.team === 'blue'); }

export function nearestToBall(W, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of W.players) {
    if (team && p.team !== team) continue;
    const d = dist(p.x, p.y, W.ball.x, W.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** Put everyone in formation, the ball at the centre spot, `team` to kick off. */
export function resetKickoff(W, team) {
  for (const p of W.players) {
    p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0;
    p.facing = { x: p.team === 'red' ? 1 : -1, y: 0 };
    p.diveT = 0; p.stamina = STAMINA.max; p.exhausted = false;
  }
  const kicker = W.players.find((p) => p.team === team && p.role === 'FW' && p.num === 4);
  const partner = W.players.find((p) => p.team === team && p.role === 'FW' && p.num === 5);
  kicker.x = PITCH_CX - 22; kicker.y = PITCH_CY;
  partner.x = PITCH_CX + 24; partner.y = PITCH_CY + 4;
  W.ball.x = PITCH_CX; W.ball.y = PITCH_CY; W.ball.z = 0;
  W.ball.vx = 0; W.ball.vy = 0; W.ball.vz = 0;
  W.ball.owner = kicker;
  W.ball.lastTouch = team;
  W.kickoffTeam = team;
  W.kickoffTimer = KICKOFF_SECONDS;
  W.stealTimer = 0;
  W.controlled = nearestToBall(W, 'red');
}

/** A fresh match: 0–0, a full clock, Reds to kick off. */
export function resetMatch(W) {
  W.scoreRed = 0;
  W.scoreBlue = 0;
  W.clock = MATCH_SECONDS;
  W.scorer = null;
  W.stats = { shotsRed: 0, shotsBlue: 0, passesRed: 0, passesBlue: 0, possRed: 0, possBlue: 0 };
  W.aiShootCooldown = 0;
  W.aiPassCooldown = 0;
  W.crowdEnergy = 0;
  W.phase = 'playing';
  resetKickoff(W, 'red');
}

/** Steer a player toward a point at a speed; returns true while moving. */
function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = len(dx, dy);
  if (d < 4) { p.vx = 0; p.vy = 0; p.moving = false; return false; }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.facing = { x: dx / d, y: dy / d };
  p.moving = true;
  return true;
}

/** Keep a player inside the pitch (goalkeepers may step into their net). */
function clampToPitch(p) {
  const margin = p.role === 'GK' ? 30 : 4;
  p.x = clamp(p.x, PITCH.x0 - margin, PITCH.x1 + margin);
  p.y = clamp(p.y, PITCH.y0 + 5, PITCH.y1 - 5);
}

/** The best pass target: a teammate ahead of the carrier, in the facing direction. */
function bestPassTarget(W, carrier) {
  const mates = W.players.filter((p) => p.team === carrier.team && p !== carrier);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - carrier.x;
    const dy = m.y - carrier.y;
    const d = len(dx, dy) || 1;
    const align = dot(dx / d, dy / d, carrier.facing.x, carrier.facing.y);
    const score = align * 2 - d * 0.0015;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

/** Kick the ball loose toward a point with a speed and a little lift. */
function kickBall(W, tx, ty, speed, rise, events, type) {
  const b = W.ball;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = len(dx, dy) || 1;
  b.owner = null;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = rise;
  events.push({ type, x: b.x, y: b.y });
}

function passBall(W, carrier, events) {
  const target = bestPassTarget(W, carrier);
  if (!target) return;
  const tx = target.x + target.vx * PASS.lead;
  const ty = target.y + target.vy * PASS.lead;
  kickBall(W, tx, ty, PASS.speed, 50, events, 'pass');
  if (carrier.team === 'red') W.stats.passesRed++;
  else W.stats.passesBlue++;
  W.ball.lastTouch = carrier.team;
}

function shootBall(W, carrier, tx, ty, events) {
  const b = W.ball;
  const d = dist(b.x, b.y, tx, ty);
  const power = clamp(SHOT.base + d * SHOT.perPixel, SHOT.base, SHOT.max);
  kickBall(W, tx, ty, power, power * SHOT.rise, events, 'shot');
  if (carrier.team === 'red') W.stats.shotsRed++;
  else W.stats.shotsBlue++;
  W.ball.lastTouch = carrier.team;
  // The keeper on the far side dives at the shot.
  const keeper = W.players.find((p) => p.team !== carrier.team && p.role === 'GK');
  if (keeper) {
    const gx = carrier.team === 'red' ? PITCH.x1 : PITCH.x0;
    const t = Math.abs((gx - b.x) / (b.vx || 1));
    keeper.diveX = gx;
    keeper.diveY = clamp(b.y + b.vy * t, GOAL.cy - GOAL.halfHeight, GOAL.cy + GOAL.halfHeight);
    keeper.diveT = 0.55;
  }
}

/** The AI brain for one outfield player: where should they run? */
function aiTarget(W, p) {
  const b = W.ball;
  const ownGoalX = p.team === 'red' ? PITCH.x0 : PITCH.x1;
  const attackX = p.team === 'red' ? PITCH.x1 : PITCH.x0;
  // Loose ball: the closest of the team chases it.
  if (!b.owner) {
    const closest = nearestToBall(W, p.team);
    if (closest === p) return { x: b.x + b.vx * 0.12, y: b.y + b.vy * 0.12, speed: PLAYER.walkSpeed * 1.05 };
  }
  if (b.owner && b.owner.team === p.team) {
    // We have the ball: spread out to support, shifted up the pitch.
    const shift = (b.x - PITCH_CX) * 0.22 * (p.team === 'red' ? 1 : -1);
    return {
      x: clamp(p.hx + shift, PITCH.x0 + 20, PITCH.x1 - 20),
      y: clamp(p.hy + (b.y - PITCH_CY) * 0.3, PITCH.y0 + 20, PITCH.y1 - 20),
      speed: PLAYER.walkSpeed * 0.9,
    };
  }
  // They have the ball: the nearest presses, the rest track back.
  const closest = nearestToBall(W, p.team);
  if (closest === p && p.role !== 'GK') {
    return { x: b.x, y: b.y, speed: PLAYER.walkSpeed * 1.08 };
  }
  return {
    x: clamp(p.hx + (b.x - PITCH_CX) * 0.1, PITCH.x0 + 20, PITCH.x1 - 20),
    y: clamp(p.hy + (b.y - PITCH_CY) * 0.25, PITCH.y0 + 20, PITCH.y1 - 20),
    speed: PLAYER.walkSpeed * 0.9,
  };
}

/** The AI brain for a goalkeeper: shuffle on the line, dive at shots. */
function aiKeeper(W, p, dt) {
  const b = W.ball;
  const lineX = p.team === 'red' ? PITCH.x0 + 14 : PITCH.x1 - 14;
  if (p.diveT > 0) {
    p.diveT -= dt;
    steer(p, p.diveX, p.diveY, PLAYER.diveSpeed, dt);
    return;
  }
  const ty = clamp(b.y * 0.6 + GOAL.cy * 0.4, GOAL.cy - 70, GOAL.cy + 70);
  steer(p, lineX, ty, PLAYER.walkSpeed * 0.9, dt);
}

/** The AI brain for a Blue ball carrier: dribble upfield, shoot, pass under pressure. */
function aiCarrier(W, p, dt, events) {
  const b = W.ball;
  W.aiShootCooldown -= dt;
  W.aiPassCooldown -= dt;
  const goalX = PITCH.x0 + 24;
  const dGoal = dist(b.x, b.y, goalX, GOAL.cy);
  if (dGoal < AI_SHOOT_RANGE && W.aiShootCooldown <= 0) {
    const aimY = GOAL.cy + (Math.random() * 2 - 1) * 42;
    shootBall(W, p, goalX, aimY, events);
    W.aiShootCooldown = 2.5 + Math.random() * 1.5;
    return;
  }
  const presser = nearestToBall(W, 'red');
  if (presser && dist(presser.x, presser.y, b.x, b.y) < 26 && W.aiPassCooldown <= 0) {
    passBall(W, p, events);
    W.aiPassCooldown = 3;
    return;
  }
  // Dribble toward the Reds' goal, sidestepping a presser in the way.
  let ty = GOAL.cy + (Math.random() * 2 - 1) * 10;
  if (presser && Math.abs(presser.x - b.x) < 40 && Math.abs(presser.y - b.y) < 40) {
    ty = presser.y > b.y ? b.y - 60 : b.y + 60;
  }
  steer(p, goalX, clamp(ty, PITCH.y0 + 30, PITCH.y1 - 30), PLAYER.walkSpeed * PLAYER.dribbleFactor, dt);
}

/**
 * One fixed step of the match. `ctl` is the player's input for this step
 * ({ move, sprint, pass, click, switch }); `events` collects what happened.
 * Only runs the live match — title and full-time screens are idle.
 */
export function stepWorld(W, dt, ctl, events) {
  if (W.phase === 'celebrate') {
    W.celebrateTimer -= dt;
    stepBall(W, dt, events);
    W.crowdEnergy = Math.max(0, W.crowdEnergy - dt * 0.3);
    if (W.celebrateTimer <= 0) {
      W.phase = 'playing';
      resetKickoff(W, W.scorer === 'red' ? 'blue' : 'red');
    }
    return;
  }
  if (W.phase !== 'playing') return;

  W.crowdEnergy = Math.max(0, W.crowdEnergy - dt * 0.3);
  if (W.kickoffTimer > 0) {
    W.kickoffTimer -= dt;
    stepBall(W, dt, events);
    return;
  }

  // The clock runs while the ball is live.
  W.clock -= dt;
  if (W.clock <= 0) {
    W.clock = 0;
    W.phase = 'fulltime';
    events.push({ type: 'whistle' });
    events.push({ type: 'fulltime' });
    return;
  }

  const b = W.ball;
  if (b.owner) {
    if (b.owner.team === 'red') W.stats.possRed += dt;
    else W.stats.possBlue += dt;
  }

  // ---- the controlled Red ----
  const c = W.controlled;
  const sprinting = ctl.sprint && !c.exhausted && c.stamina > 0;
  if (sprinting) {
    c.stamina = Math.max(0, c.stamina - STAMINA.sprintDrain * dt);
    if (c.stamina <= STAMINA.exhaustedAt) c.exhausted = true;
  } else {
    c.stamina = Math.min(STAMINA.max, c.stamina + STAMINA.regen * dt);
    if (c.stamina > STAMINA.recoverAt) c.exhausted = false;
  }
  let speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (b.owner === c) speed *= PLAYER.dribbleFactor;
  if (ctl.move.x !== 0 || ctl.move.y !== 0) {
    c.x += ctl.move.x * speed * dt;
    c.y += ctl.move.y * speed * dt;
    c.facing = { x: ctl.move.x, y: ctl.move.y };
    c.vx = ctl.move.x * speed;
    c.vy = ctl.move.y * speed;
    c.moving = true;
  } else {
    c.vx = 0; c.vy = 0; c.moving = false;
  }
  clampToPitch(c);

  // Pass and shoot belong to whoever has the ball — only the controlled
  // Red can be told to do them.
  if (ctl.pass && b.owner === c) passBall(W, c, events);
  if (ctl.click && b.owner === c) {
    const click = ctl.click;
    let tx = click.x;
    let ty = click.y;
    if (dist(click.x, click.y, b.x, b.y) < 30) { tx = PITCH.x1; ty = GOAL.cy; }
    shootBall(W, c, tx, ty, events);
  }
  if (ctl.switch) W.controlled = nearestToBall(W, 'red');

  // ---- everyone else ----
  for (const p of W.players) {
    if (p === c) continue;
    if (p.role === 'GK') { aiKeeper(W, p, dt); continue; }
    if (b.owner === p) {
      if (p.team === 'blue') aiCarrier(W, p, dt, events);
      else steer(p, PITCH.x1, GOAL.cy, PLAYER.walkSpeed * PLAYER.dribbleFactor, dt);
      clampToPitch(p);
      continue;
    }
    const t = aiTarget(W, p);
    steer(p, t.x, t.y, t.speed, dt);
    clampToPitch(p);
  }

  // ---- steals: a tackler glued to the carrier pops the ball loose ----
  if (b.owner) {
    const carrier = b.owner;
    const foes = W.players.filter((p) => p.team !== carrier.team);
    let tackler = null;
    let tacklerD = Infinity;
    for (const f of foes) {
      const d = dist(f.x, f.y, carrier.x, carrier.y);
      if (d < tacklerD) { tacklerD = d; tackler = f; }
    }
    if (tackler && tacklerD < 18) {
      W.stealTimer += dt;
      if (W.stealTimer >= STEAL_SECONDS) {
        const a = Math.random() * Math.PI * 2;
        b.owner = null;
        b.vx = Math.cos(a) * 130;
        b.vy = Math.sin(a) * 130;
        b.vz = 40;
        W.stealTimer = 0;
        events.push({ type: 'steal', x: b.x, y: b.y });
      }
    } else {
      W.stealTimer = 0;
    }
  }

  stepBall(W, dt, events);

  // Possession changes hand the armband to the Red nearest the ball.
  if (b.owner && b.owner.team === 'red' && W.controlled !== b.owner) {
    W.controlled = b.owner;
  }
  if (!b.owner) {
    const near = nearestToBall(W, 'red');
    if (near && dist(near.x, near.y, b.x, b.y) < 40) W.controlled = near;
  }
}

/** Ball physics: roll, bounce, trap, and goals. */
function stepBall(W, dt, events) {
  const b = W.ball;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + o.facing.x * 17;
    b.y = o.y + o.facing.y * 17;
    b.z = Math.max(0, b.z - 400 * dt);
    b.vx = 0; b.vy = 0;
    return;
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  b.vz -= BALL.gravity * dt;
  if (b.z < 0) {
    b.z = 0;
    b.vz = Math.abs(b.vz) > 60 ? -b.vz * 0.35 : 0;
  }
  const damp = Math.exp(-BALL.friction * dt);
  b.vx *= damp;
  b.vy *= damp;

  const speed = len(b.vx, b.vy);
  // Touchlines (top and bottom) always bounce.
  if (b.y < PITCH.y0 + BALL.radius) {
    b.y = PITCH.y0 + BALL.radius;
    b.vy = Math.abs(b.vy) * 0.6;
    if (speed > 200) events.push({ type: 'bounce', x: b.x, y: b.y });
  } else if (b.y > PITCH.y1 - BALL.radius) {
    b.y = PITCH.y1 - BALL.radius;
    b.vy = -Math.abs(b.vy) * 0.6;
    if (speed > 200) events.push({ type: 'bounce', x: b.x, y: b.y });
  }
  // Goal-lines: through the mouth is a goal, anywhere else it bounces.
  // During the celebration the ball rests in the net instead.
  const inMouth = Math.abs(b.y - GOAL.cy) < GOAL.halfHeight;
  if (W.phase === 'celebrate') {
    if (b.x < PITCH.x0 - GOAL.depth) { b.x = PITCH.x0 - GOAL.depth; b.vx = Math.abs(b.vx) * 0.3; }
    else if (b.x > PITCH.x1 + GOAL.depth) { b.x = PITCH.x1 + GOAL.depth; b.vx = -Math.abs(b.vx) * 0.3; }
  } else if (b.x < PITCH.x0 + BALL.radius) {
    if (inMouth && W.phase === 'playing') return scoreGoal(W, 'blue', events);
    b.x = PITCH.x0 + BALL.radius;
    b.vx = Math.abs(b.vx) * 0.6;
    if (speed > 200) events.push({ type: 'bounce', x: b.x, y: b.y });
  } else if (b.x > PITCH.x1 - BALL.radius) {
    if (inMouth && W.phase === 'playing') return scoreGoal(W, 'red', events);
    b.x = PITCH.x1 - BALL.radius;
    b.vx = -Math.abs(b.vx) * 0.6;
    if (speed > 200) events.push({ type: 'bounce', x: b.x, y: b.y });
  }

  // A loose, slow ball close to a player is trapped — only while the
  // match is live, never while the ball rests in the net after a goal.
  if (W.phase === 'playing' && speed < BALL.trapSpeed && b.z < 12) {
    const p = nearestToBall(W, null);
    if (p && dist(p.x, p.y, b.x, b.y) < BALL.controlRadius) {
      b.owner = p;
      b.lastTouch = p.team;
      b.vx = 0; b.vy = 0; b.vz = 0;
      events.push({ type: 'trap', x: b.x, y: b.y });
    }
  }
}

function scoreGoal(W, team, events) {
  if (team === 'red') W.scoreRed++;
  else W.scoreBlue++;
  W.scorer = team;
  W.phase = 'celebrate';
  W.celebrateTimer = CELEBRATE_SECONDS;
  W.crowdEnergy = 1;
  W.ball.owner = null;
  events.push({ type: 'goal', team, x: W.ball.x, y: W.ball.y });
}

/** "MM:SS" for the clock, counting down. */
export function clockText(W) {
  const total = Math.max(0, Math.ceil(W.clock));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** WIN / DRAW / LOSE from the Reds' point of view. */
export function resultText(W) {
  if (W.scoreRed > W.scoreBlue) return 'REDS WIN!';
  if (W.scoreRed < W.scoreBlue) return 'BLUES WIN';
  return 'DRAW';
}

/** Possession share for a team, 0..100. */
export function possessionPct(W, team) {
  const total = W.stats.possRed + W.stats.possBlue;
  if (total < 0.5) return 50;
  return Math.round((team === 'red' ? W.stats.possRed : W.stats.possBlue) / total * 100);
}
