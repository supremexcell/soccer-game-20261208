// RIVERSIDE CUP — config.js
// Tuning, layout and palette. One clear job: every number the rest of
// the game balances on lives here, so a layout fix is one edit.
//
// Coordinates are world units = screen pixels, y up, origin bottom-left.
// The canvas is 1280x720 and the camera sits at its centre, so a world
// position is a screen pixel with y flipped (screen y = 720 - world y).

export const WORLD_SEED = 20261208;
export const CANVAS = { x: 1280, y: 720 };
export const CAMERA_SCALE = 1; // 1 world unit = 1 screen pixel

/** A full match lasts two minutes of play. */
export const MATCH_SECONDS = 120;

/** Seconds the goal celebration holds before the next kickoff. */
export const CELEBRATE_SECONDS = 2.2;

/** Brief freeze at kickoff so the player sees the reset. */
export const KICKOFF_SECONDS = 0.6;

/** The pitch: x0..x1 touchline to touchline, y0..y1 goal-line to goal-line. */
export const PITCH = { x0: 80, y0: 68, x1: 1200, y1: 602 };
export const PITCH_CX = (PITCH.x0 + PITCH.x1) / 2; // 640
export const PITCH_CY = (PITCH.y0 + PITCH.y1) / 2; // 335

/** Goal mouth: centred on the pitch's middle, 110 tall, 26 deep (the net). */
export const GOAL = { halfHeight: 55, depth: 26, cy: PITCH_CY };

export const BALL = {
  radius: 7,
  /** Rolling friction: velocity decays by this factor per second. */
  friction: 1.15,
  /** Gravity on the ball's height while a shot is in the air. */
  gravity: 900,
  /** A loose ball slower than this can be trapped by a player. */
  trapSpeed: 320,
  /** How close a player must be to trap or steal the ball. */
  controlRadius: 22,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 235,
  sprintSpeed: 325,
  /** Carrying the ball costs a little pace. */
  dribbleFactor: 0.92,
  /** Keeper burst speed while diving at a shot. */
  diveSpeed: 540,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 34,
  regen: 24,
  /** Below this a player cannot sprint until it recovers past `recover`. */
  exhaustedAt: 14,
  recoverAt: 42,
};

/** Pass speed and how far ahead of a moving target the ball is aimed. */
export const PASS = { speed: 560, lead: 0.16 };

/** Shot power: base + per-pixel of distance to the click, clamped. */
export const SHOT = { base: 520, perPixel: 0.4, max: 900, rise: 0.14 };

/** A steal needs the tackler glued to the carrier this long. */
export const STEAL_SECONDS = 0.45;

/** The AI shoots from inside this distance to the goal it attacks. */
export const AI_SHOOT_RANGE = 300;

export const PALETTE = {
  surround: 0x141a24,
  standTop: 0x232c3d,
  standBottom: 0x1d2534,
  standEdge: 0x0e131c,
  grassA: 0x3f9e4d,
  grassB: 0x379143,
  line: 0xeef4ee,
  lineDim: 0xd6e2d6,
  net: 0xdfe8df,
  redShirt: 0xd23b2e,
  redShorts: 0x8f1f16,
  blueShirt: 0x2e6fd2,
  blueShorts: 0x173f8f,
  skin: 0xe8b98a,
  skinDark: 0xc98d5f,
  ballWhite: 0xf5f5f0,
  ballBlack: 0x1c1c22,
  shadow: 0x000000,
  panel: 0x10151f,
  panelEdge: 0xf2c94c,
  text: 0xf5f2e8,
  muted: 0xb9c2b9,
  gold: 0xf2c94c,
  banner: 0xffd94d,
  crowdA: 0xe8e4d8,
  crowdB: 0x9fb4d8,
  crowdC: 0xe8a0a0,
  crowdD: 0xa0d8a0,
  crowdE: 0xe8d28a,
};

export const FONT = 'Verdana, sans-serif';
export const FONT_DISPLAY = 'Georgia, serif';
