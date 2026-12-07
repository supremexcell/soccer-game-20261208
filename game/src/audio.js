// RIVERSIDE CUP — audio.js
// Synthesised sound effects via LittleJS ZzFX. One clear job: every kick,
// whistle and cheer the game makes, generated in code — no audio files,
// no network, nothing to load.
//
// ZzFX parameter order is (volume, randomness, frequency, attack,
// sustain, release, shape, shapeCurve, slide, ...). Attack must never be
// negative: a negative attack makes the sample length negative, the
// generated buffer empty, and createBuffer throws — which kills the
// whole module.

import { Sound } from '../vendor/littlejs.esm.min.js';

const PRESETS = {
  // A short thump for a kick or a tackle.
  kick:    [0.30, 0.1, 170, 0, 0.05, 0.08, 0, 1, -0.4],
  // A lighter tap for a pass.
  pass:    [0.20, 0.1, 540, 0, 0.04, 0.06, 0, 1, 0.3],
  // A bounce off the woodwork / touchline.
  bounce:  [0.14, 0.2, 300, 0, 0.03, 0.05, 0, 1, -0.2],
  // The referee's whistle: a piercing blast.
  whistle: [0.28, 0.05, 2350, 0, 0.18, 0.28, 0, 1, 0.1],
  // A low goal horn that swells.
  horn:    [0.34, 0.05, 170, 0, 0.45, 0.55, 0, 1, -0.25],
  // The crowd rising after a goal: bright noise-like swell.
  cheer:   [0.26, 0.6, 950, 0.12, 0.55, 0.7, 0, 1, 0.15],
  // A UI click for starting and restarting.
  click:   [0.16, 0, 720, 0, 0.04, 0.05, 0, 1, 0],
};

const sounds = {};
for (const [name, params] of Object.entries(PRESETS)) {
  sounds[name] = new Sound(params);
}

let muted = false;

export function playSound(name) {
  if (muted || !sounds[name]) return;
  sounds[name].play();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }
