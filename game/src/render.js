// RIVERSIDE CUP — render.js
// All painting of the match. One clear job: draw the stadium, the pitch,
// the crowd, the players and the ball — every pixel procedural, no image
// files.
//
// Coordinates are world units = screen pixels, y up, origin bottom-left.
// LittleJS draw calls take a CENTER position, so the helpers below take
// bottom-left rectangles and convert. Seeded crowd dots and grass
// mottling are precomputed once at init, so the scene is identical on
// every run.

import {
  vec2, rgb, hsl, drawRect, drawRectGradient, drawCircle, drawEllipse,
  drawLine, drawLineList, drawText,
} from '../vendor/littlejs.esm.min.js';
import { PITCH, PITCH_CX, PITCH_CY, GOAL, CANVAS, PALETTE, FONT } from './config.js';
import { SeededRandom } from './random.js';

// ---- helpers: bottom-left rects, since LittleJS draws from the centre ----

function rect(x, y, w, h, color, angle = 0) {
  drawRect(vec2(x + w / 2, y + h / 2), vec2(w, h), color, angle);
}

function rectGrad(x, y, w, h, top, bottom) {
  drawRectGradient(vec2(x + w / 2, y + h / 2), vec2(w, h), top, bottom);
}

function circle(x, y, r, color) {
  drawCircle(vec2(x, y), r, color);
}

function ellipse(x, y, w, h, color) {
  drawEllipse(vec2(x, y), vec2(w, h), color);
}

function line(x1, y1, x2, y2, color, width = 2) {
  drawLine(vec2(x1, y1), vec2(x2, y2), width, color);
}

function ring(x, y, r, color, width = 2.5) {
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    pts.push(vec2(x + Math.cos(a) * r, y + Math.sin(a) * r));
  }
  drawLineList(pts, width, color);
}

function arc(x, y, r, a0, a1, color, width = 2.5) {
  const pts = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(vec2(x + Math.cos(a) * r, y + Math.sin(a) * r));
  }
  drawLineList(pts, width, color);
}

function text(str, x, y, size, color, align = 'center', font = FONT) {
  drawText(str, vec2(x, y), size, color, 0, rgb(0, 0, 0), align, font);
}

function hexColor(hex, alpha = 1) {
  const r = ((hex >> 16) & 0xff) / 255;
  const g = ((hex >> 8) & 0xff) / 255;
  const b = (hex & 0xff) / 255;
  return rgb(r, g, b, alpha);
}

// ---- precomputed texture: crowd dots and grass mottling (seeded) ----

const tex = new SeededRandom(20261208);
const CROWD_COLOURS = [
  PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD, PALETTE.crowdE,
];
const crowd = [];
function crowdBand(x0, y0, x1, y1, count) {
  for (let i = 0; i < count; i++) {
    crowd.push({
      x: tex.float(x0, x1),
      y: tex.float(y0, y1),
      r: tex.float(2, 3.4),
      color: CROWD_COLOURS[tex.int(0, CROWD_COLOURS.length - 1)],
      phase: tex.float(0, Math.PI * 2),
    });
  }
}
crowdBand(20, 608, 1260, 712, 420);
crowdBand(20, 8, 1260, 60, 300);
crowdBand(8, 68, 72, 602, 90);
crowdBand(1208, 68, 1272, 602, 90);

const grassMottle = [];
for (let i = 0; i < 160; i++) {
  grassMottle.push({
    x: tex.float(PITCH.x0, PITCH.x1),
    y: tex.float(PITCH.y0, PITCH.y1),
    r: tex.float(2, 6),
    a: tex.float(0.03, 0.08),
  });
}

// ---- the stadium ----

export function drawStadium(G) {
  rect(0, 0, CANVAS.x, CANVAS.y, hexColor(PALETTE.surround));
  // Stands: darker bands hugging the pitch on all four sides.
  rectGrad(0, 604, CANVAS.x, 116, hexColor(PALETTE.standTop), hexColor(PALETTE.standBottom));
  rectGrad(0, 0, CANVAS.x, 64, hexColor(PALETTE.standBottom), hexColor(PALETTE.standTop));
  rectGrad(0, 64, 76, 540, hexColor(PALETTE.standTop), hexColor(PALETTE.standBottom));
  rectGrad(1204, 64, 76, 540, hexColor(PALETTE.standBottom), hexColor(PALETTE.standTop));
  line(0, 604, CANVAS.x, 604, hexColor(PALETTE.standEdge), 3);
  line(0, 64, CANVAS.x, 64, hexColor(PALETTE.standEdge), 3);
  line(76, 64, 76, 604, hexColor(PALETTE.standEdge), 3);
  line(1204, 64, 1204, 604, hexColor(PALETTE.standEdge), 3);

  // The crowd: dots that bob gently, and jump when a goal goes in.
  const energy = G.world.crowdEnergy;
  for (const d of crowd) {
    const bob = Math.sin(G.animTime * 3 + d.phase) * (1 + 6 * energy);
    circle(d.x, d.y + bob, d.r, hexColor(d.color, 0.92));
  }
}

// ---- the pitch ----

export function drawPitch(G) {
  // Mown stripes, alternating down the pitch.
  const stripes = 10;
  const sw = (PITCH.x1 - PITCH.x0) / stripes;
  for (let i = 0; i < stripes; i++) {
    rect(PITCH.x0 + i * sw, PITCH.y0, sw, PITCH.y1 - PITCH.y0,
      hexColor(i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB));
  }
  // Mottling so the grass does not read flat.
  for (const m of grassMottle) {
    circle(m.x, m.y, m.r, rgb(0, 0, 0, m.a));
  }

  const W = hexColor(PALETTE.line);
  const lw = 3;
  // Touchlines and goal-lines.
  line(PITCH.x0, PITCH.y0, PITCH.x1, PITCH.y0, W, lw);
  line(PITCH.x0, PITCH.y1, PITCH.x1, PITCH.y1, W, lw);
  line(PITCH.x0, PITCH.y0, PITCH.x0, PITCH.y1, W, lw);
  line(PITCH.x1, PITCH.y0, PITCH.x1, PITCH.y1, W, lw);
  // Halfway line and centre circle.
  line(PITCH_CX, PITCH.y0, PITCH_CX, PITCH.y1, W, lw);
  ring(PITCH_CX, PITCH_CY, 70, W, lw);
  circle(PITCH_CX, PITCH_CY, 3.5, W);
  // Penalty boxes (110 deep, 260 wide) and goal boxes (55 deep, 160 wide).
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x0 : PITCH.x1;
    const dir = side === 0 ? 1 : -1;
    const by0 = PITCH_CY - 130;
    const by1 = PITCH_CY + 130;
    line(gx, by0, gx + dir * 110, by0, W, lw);
    line(gx, by1, gx + dir * 110, by1, W, lw);
    line(gx + dir * 110, by0, gx + dir * 110, by1, W, lw);
    const gy0 = PITCH_CY - 80;
    const gy1 = PITCH_CY + 80;
    line(gx, gy0, gx + dir * 55, gy0, W, lw);
    line(gx, gy1, gx + dir * 55, gy1, W, lw);
    line(gx + dir * 55, gy0, gx + dir * 55, gy1, W, lw);
    // Penalty arc, facing the pitch.
    const spotX = gx + dir * 80;
    arc(spotX, PITCH_CY, 70, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9, W, lw);
    circle(spotX, PITCH_CY, 3.5, W);
  }
  // Corner arcs.
  arc(PITCH.x0, PITCH.y0, 14, 0, Math.PI / 2, W, lw);
  arc(PITCH.x1, PITCH.y0, 14, Math.PI / 2, Math.PI, W, lw);
  arc(PITCH.x1, PITCH.y1, 14, Math.PI, Math.PI * 1.5, W, lw);
  arc(PITCH.x0, PITCH.y1, 14, Math.PI * 1.5, Math.PI * 2, W, lw);

  drawGoal(0);
  drawGoal(1);
}

function drawGoal(side) {
  const gx = side === 0 ? PITCH.x0 : PITCH.x1;
  const dir = side === 0 ? -1 : 1;
  const y0 = GOAL.cy - GOAL.halfHeight;
  const y1 = GOAL.cy + GOAL.halfHeight;
  const x0 = Math.min(gx, gx + dir * GOAL.depth);
  const x1 = Math.max(gx, gx + dir * GOAL.depth);
  // Net: pale mesh inside the box.
  rect(x0, y0, x1 - x0, y1 - y0, rgb(0.9, 0.93, 0.9, 0.22));
  const net = rgb(0.88, 0.92, 0.88, 0.5);
  for (let x = x0 + 6; x < x1; x += 7) line(x, y0, x, y1, net, 1);
  for (let y = y0 + 6; y < y1; y += 7) line(x0, y, x1, y, net, 1);
  // Frame and posts.
  const frame = hexColor(PALETTE.line);
  line(x0, y0, x1, y0, frame, 3);
  line(x0, y1, x1, y1, frame, 3);
  line(x1, y0, x1, y1, frame, 3);
  circle(gx, y0, 4.5, frame);
  circle(gx, y1, 4.5, frame);
}

// ---- the players and the ball ----

function shirtColor(p) {
  if (p.role === 'GK') return hexColor(0xe8c832);
  return hexColor(p.team === 'red' ? PALETTE.redShirt : PALETTE.blueShirt);
}

export function drawPlayers(G) {
  const W = G.world;
  // The controlled Red gets a gold ring and a marker, so the eye finds them.
  const c = W.controlled;
  if (W.phase === 'playing' || W.phase === 'celebrate') {
    ring(c.x, c.y, 18, hexColor(PALETTE.gold), 2.5);
    // A small downward triangle above the controlled player.
    const ty = c.y + 26;
    drawLine(vec2(c.x - 6, ty + 6), vec2(c.x + 6, ty + 6), 2, hexColor(PALETTE.gold));
    drawLine(vec2(c.x - 6, ty + 6), vec2(c.x, ty - 2), 2, hexColor(PALETTE.gold));
    drawLine(vec2(c.x + 6, ty + 6), vec2(c.x, ty - 2), 2, hexColor(PALETTE.gold));
  }
  for (const p of W.players) {
    // Shadow.
    ellipse(p.x, p.y - 10, 26, 8, rgb(0, 0, 0, 0.25));
    // Body: shirt circle, number in the middle, head at the shirt's edge
    // toward the facing direction.
    circle(p.x, p.y, 13, shirtColor(p));
    text(String(p.num), p.x, p.y - 1, 11, rgb(1, 1, 1, 0.95), 'center', FONT);
    circle(p.x + p.facing.x * 9.5, p.y + p.facing.y * 9.5, 4.5,
      hexColor(p.team === 'red' ? PALETTE.skin : PALETTE.skinDark));
  }
}

export function drawBall(G) {
  const b = G.world.ball;
  // Ground shadow, then the ball itself, lifted by its height.
  ellipse(b.x, b.y, 18, 7, rgb(0, 0, 0, 0.3));
  const r = 7 + b.z * 0.02;
  circle(b.x, b.y + b.z, r, hexColor(PALETTE.ballWhite));
  circle(b.x - 1.5, b.y + b.z + 1.5, 2.6, hexColor(PALETTE.ballBlack));
  circle(b.x + 3, b.y + b.z - 2.5, 1.6, hexColor(PALETTE.ballBlack));
  circle(b.x + 2, b.y + b.z + 3.5, 1.4, hexColor(PALETTE.ballBlack));
  // A fast ball gets a motion streak behind it.
  const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (speed > 380 && !b.owner) {
    const d = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
    line(b.x, b.y + b.z, b.x - (b.vx / d) * 26, b.y + b.z - (b.vy / d) * 26,
      rgb(1, 1, 1, 0.45), 4);
  }
}
