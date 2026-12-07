// RIVERSIDE CUP — input.js
// Keyboard and pointer input. One clear job: turn LittleJS key and mouse
// state into the moves the game asks about — a direction, a pass, a shot
// at a point, a sprint, a confirm, a restart.
//
// Held keys give a steering direction; one-shot presses (pass, confirm,
// restart) are taken once by the loop through LittleJS's keyWasPressed /
// mouseWasPressed, so a press between two frames is never lost and never
// counted twice. The mouse position is already in world units (y up), so
// a click point lands exactly where the player aimed.

import {
  keyIsDown, keyWasPressed, mousePos, mouseWasPressed,
} from '../vendor/littlejs.esm.min.js';

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const UP = ['ArrowUp', 'KeyW'];
const DOWN = ['ArrowDown', 'KeyS'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const PASS = ['Space'];
const CONFIRM = ['Enter', 'Space'];
const RESTART = ['KeyR'];
const MUTE = ['KeyM'];
const SWITCH = ['KeyQ'];

function anyDown(codes) {
  for (const c of codes) if (keyIsDown(c)) return true;
  return false;
}

function anyPressed(codes) {
  for (const c of codes) if (keyWasPressed(c)) return true;
  return false;
}

export function createInput() {
  return {
    /** Normalised steering direction from WASD / arrow keys. */
    moveDir() {
      let x = 0;
      let y = 0;
      if (anyDown(LEFT)) x -= 1;
      if (anyDown(RIGHT)) x += 1;
      if (anyDown(UP)) y += 1;
      if (anyDown(DOWN)) y -= 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const l = Math.sqrt(x * x + y * y);
      return { x: x / l, y: y / l };
    },

    sprintHeld() {
      return anyDown(SPRINT);
    },

    /** True once when SPACE is pressed: pass to the best teammate. */
    passPressed() {
      return anyPressed(PASS);
    },

    /** True once when ENTER or SPACE is pressed: start / confirm. */
    confirmPressed() {
      return anyPressed(CONFIRM);
    },

    /** True once when R is pressed: play again after full-time. */
    restartPressed() {
      return anyPressed(RESTART);
    },

    /** True once when M is pressed: toggle the sound. */
    mutePressed() {
      return anyPressed(MUTE);
    },

    /** True once when Q is pressed: switch to the Red nearest the ball. */
    switchPressed() {
      return anyPressed(SWITCH);
    },

    /** True once when the left mouse button is pressed, with its world point. */
    clickPoint() {
      if (!mouseWasPressed(0)) return null;
      return { x: mousePos.x, y: mousePos.y };
    },

    /** The mouse position in world units, every frame. */
    mouse() {
      return { x: mousePos.x, y: mousePos.y };
    },
  };
}
