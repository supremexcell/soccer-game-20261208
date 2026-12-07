// RIVERSIDE CUP — hud.js
// Interface drawing. One clear job: the scoreboard and clock, the stamina
// bar, the hints, the goal banner, and the title / full-time overlays.
// The pitch lives in render.js; this file only draws what sits on top.
//
// Coordinates are world units = screen pixels, y up. The scoreboard panel
// sits on the top stand, centred on the pitch.

import {
  vec2, rgb, drawRect, drawRectGradient, drawLine, drawText,
} from '../vendor/littlejs.esm.min.js';
import { CANVAS, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { clockText, resultText, possessionPct } from './world.js';

function hexColor(hex, alpha = 1) {
  const r = ((hex >> 16) & 0xff) / 255;
  const g = ((hex >> 8) & 0xff) / 255;
  const b = (hex & 0xff) / 255;
  return rgb(r, g, b, alpha);
}

function panel(x, y, w, h, fill, edge) {
  drawRect(vec2(x + w / 2, y + h / 2), vec2(w, h), fill);
  drawLine(vec2(x, y + h), vec2(x + w, y + h), 2, edge);
  drawLine(vec2(x, y), vec2(x + w, y), 2, edge);
  drawLine(vec2(x, y), vec2(x, y + h), 2, edge);
  drawLine(vec2(x + w, y), vec2(x + w, y + h), 2, edge);
}

function text(str, x, y, size, color, align = 'center', font = FONT, style = undefined) {
  drawText(str, vec2(x, y), size, color, 0, rgb(0, 0, 0), align, font, style);
}

function textOutline(str, x, y, size, color, align = 'center', font = FONT, style = undefined) {
  drawText(str, vec2(x, y), size, color, 3, rgb(0, 0, 0, 0.85), align, font, style);
}

/** The scoreboard: RED score : score BLU on top, the clock below it. */
export function drawScoreboard(G) {
  const W = G.world;
  const x = 470;
  const y = 634;
  const w = 340;
  const h = 72;
  drawRectGradient(vec2(x + w / 2, y + h / 2), vec2(w, h),
    rgb(0.07, 0.09, 0.13, 0.94), rgb(0.04, 0.05, 0.08, 0.94));
  panel(x, y, w, h, rgb(0, 0, 0, 0), hexColor(PALETTE.gold));
  text('RIVERSIDE CUP', 640, y + h - 12, 11, hexColor(PALETTE.muted), 'center', FONT, 'bold');
  text('RED', 548, y + 38, 26, hexColor(PALETTE.redShirt), 'center', FONT, 'bold');
  text(`${W.scoreRed} : ${W.scoreBlue}`, 640, y + 38, 28, hexColor(PALETTE.text), 'center', FONT, 'bold');
  text('BLU', 732, y + 38, 26, hexColor(PALETTE.blueShirt), 'center', FONT, 'bold');
  text(clockText(W), 640, y + 12, 20, hexColor(PALETTE.text), 'center', FONT, 'bold');
}

/** Stamina bar for the controlled player, bottom-left over the stand. */
export function drawStamina(G) {
  const W = G.world;
  const c = W.controlled;
  const x = 92;
  const y = 22;
  const w = 180;
  const h = 14;
  const frac = c.stamina / 100;
  text('STAMINA', x, y + h + 12, 12, hexColor(PALETTE.text), 'left', FONT, 'bold');
  drawRect(vec2(x + w / 2, y + h / 2), vec2(w, h), rgb(0.05, 0.06, 0.09, 0.85));
  const fill = frac < 0.25 ? rgb(0.85, 0.25, 0.2) : frac < 0.55 ? rgb(0.95, 0.75, 0.25) : rgb(0.3, 0.8, 0.35);
  if (frac > 0.01) drawRect(vec2(x + (w * frac) / 2, y + h / 2), vec2(w * frac, h), fill);
  panel(x, y, w, h, rgb(0, 0, 0, 0), hexColor(PALETTE.text, 0.6));
  if (c.exhausted) {
    text('WINDED — EASE OFF SPRINT', x + w + 14, y + h / 2 + 1, 13, hexColor(PALETTE.gold), 'left', FONT, 'bold');
  }
}

/** Controls hint, bottom-right over the stand. */
export function drawHint(G) {
  text('WASD MOVE · SPACE PASS · CLICK SHOOT · SHIFT SPRINT · M MUTE',
    1188, 30, 13, hexColor(PALETTE.text, 0.9), 'right', FONT, 'bold');
}

/** The goal banner, shown while the celebration runs. */
export function drawGoalBanner(G) {
  const W = G.world;
  const name = W.scorer === 'red' ? 'REDS' : 'BLUES';
  const score = `${W.scoreRed} – ${W.scoreBlue}`;
  textOutline('GOAL!', 640, 470, 72, hexColor(PALETTE.banner), 'center', FONT_DISPLAY, 'bold');
  textOutline(`${name} SCORE  ·  ${score}`, 640, 420, 30, hexColor(PALETTE.text), 'center', FONT, 'bold');
}

/** The title screen: the cup, the teams, and how to kick off. */
export function drawTitle(G) {
  // A dim veil over the pitch so the words read.
  drawRect(vec2(640, 360), vec2(1280, 720), rgb(0.05, 0.07, 0.1, 0.55));
  textOutline('RIVERSIDE CUP', 640, 520, 64, hexColor(PALETTE.gold), 'center', FONT_DISPLAY, 'bold');
  textOutline('5-a-side arcade soccer — Reds vs Blues', 640, 470, 24, hexColor(PALETTE.text), 'center', FONT, 'bold');
  textOutline('First to the final whistle wins the cup.', 640, 438, 18, hexColor(PALETTE.muted), 'center', FONT);
  textOutline('CLICK OR PRESS ENTER TO KICK OFF', 640, 360, 26, hexColor(PALETTE.text), 'center', FONT, 'bold');
  text('WASD / ARROWS — move the gold-ringed Red', 640, 300, 17, hexColor(PALETTE.text), 'center', FONT);
  text('SPACE — pass to the best teammate   ·   CLICK — shoot at the click', 640, 272, 17, hexColor(PALETTE.text), 'center', FONT);
  text('SHIFT — sprint (drains stamina)   ·   Q — switch player   ·   R — restart', 640, 244, 17, hexColor(PALETTE.text), 'center', FONT);
  text('Two minutes on the clock. The Blues press hard — shape a move, then shoot.', 640, 200, 15, hexColor(PALETTE.muted), 'center', FONT, 'italic');
}

/** The full-time screen: the result and the match stats. */
export function drawFullTime(G) {
  const W = G.world;
  drawRect(vec2(640, 360), vec2(1280, 720), rgb(0.05, 0.07, 0.1, 0.6));
  const x = 390;
  const y = 170;
  const w = 500;
  const h = 380;
  drawRectGradient(vec2(x + w / 2, y + h / 2), vec2(w, h),
    rgb(0.09, 0.11, 0.16, 0.97), rgb(0.05, 0.06, 0.09, 0.97));
  panel(x, y, w, h, rgb(0, 0, 0, 0), hexColor(PALETTE.gold));
  textOutline('FULL TIME', 640, y + h - 40, 44, hexColor(PALETTE.gold), 'center', FONT_DISPLAY, 'bold');
  text(`${W.scoreRed}  :  ${W.scoreBlue}`, 640, y + h - 96, 40, hexColor(PALETTE.text), 'center', FONT, 'bold');
  const result = resultText(W);
  const resultColor = result === 'REDS WIN!' ? hexColor(PALETTE.gold)
    : result === 'DRAW' ? hexColor(PALETTE.text) : hexColor(PALETTE.blueShirt);
  textOutline(result, 640, y + h - 150, 30, resultColor, 'center', FONT, 'bold');
  const s = W.stats;
  const lines = [
    `Shots        RED ${s.shotsRed}  ·  BLU ${s.shotsBlue}`,
    `Passes       RED ${s.passesRed}  ·  BLU ${s.passesBlue}`,
    `Possession   RED ${possessionPct(W, 'red')}%  ·  BLU ${possessionPct(W, 'blue')}%`,
  ];
  let ly = y + h - 205;
  for (const ln of lines) {
    text(ln, 640, ly, 19, hexColor(PALETTE.text), 'center', FONT);
    ly -= 32;
  }
  text('PRESS R OR CLICK TO PLAY AGAIN', 640, y + 34, 20, hexColor(PALETTE.text), 'center', FONT, 'bold');
}

/** A small "kickoff" toast right after a goal, while the teams reset. */
export function drawKickoffToast(G) {
  const W = G.world;
  if (W.kickoffTimer <= 0 || W.phase !== 'playing') return;
  const team = W.kickoffTeam === 'red' ? 'REDS' : 'BLUES';
  textOutline(`${team} KICK OFF`, 640, 470, 28, hexColor(PALETTE.text), 'center', FONT, 'bold');
}
