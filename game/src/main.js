// RIVERSIDE CUP — main.js
// The five-function LittleJS loop and the game state machine. One clear
// job: wire every module together — init the world, run the phases, draw
// the frame. All game rules live in world.js; all drawing in render.js
// and hud.js; all feel in juice.js; all sound in audio.js.
//
// The camera is 1:1 with the screen (1280x720, scale 1), so a mouse
// position in world units is a screen pixel with y flipped — clicks land
// exactly where the player aimed.
//
// ?shot=cover|attack|goal|fulltime stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.

import {
  engineInit, vec2, cameraPos, setCanvasFixedSize, setCameraScale,
  setShowSplashScreen, setCanvasClearColor, timeDelta, rgb,
} from '../vendor/littlejs.esm.min.js';
import { CANVAS, CAMERA_SCALE } from './config.js';
import { createWorld, stepWorld, resetMatch } from './world.js';
import { createInput } from './input.js';
import { Juice, drawParticles } from './juice.js';
import { drawStadium, drawPitch, drawPlayers, drawBall } from './render.js';
import {
  drawScoreboard, drawStamina, drawHint, drawGoalBanner,
  drawTitle, drawFullTime, drawKickoffToast,
} from './hud.js';
import { playSound, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

// ---- game state (one object, shared by every module) ----
const G = {
  world: createWorld(),
  juice: new Juice(),
  animTime: 0,       // single clock for crowd bob and pulses
  shotMode: null,    // ?shot=cover|attack|goal|fulltime — posed, deterministic
  frozen: false,     // hitstop freeze flag
  fulltimeAt: -10,   // animTime when the full-time whistle blew
  shotFrames: 0,     // frames painted in shot mode
};

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const input = createInput();
const status = document.getElementById('status');

function announce(message) {
  if (status) status.textContent = message;
}

function gameInit() {
  setCanvasFixedSize(vec2(CANVAS.x, CANVAS.y));
  setCameraScale(CAMERA_SCALE);
  setShowSplashScreen(false);
  setCanvasClearColor(rgb(0.08, 0.1, 0.14, 1));
  cameraPos.set(CANVAS.x / 2, CANVAS.y / 2);
  if (shotParam) applyShot(G, shotParam);
}

/** Turn world events into sound and juice. */
function handleEvents(events) {
  const W = G.world;
  for (const ev of events) {
    if (ev.type === 'goal') {
      playSound('horn');
      playSound('cheer');
      G.juice.addTrauma(0.7);
      G.juice.hitstop(0.09);
      G.juice.confetti(ev.x, 480, 90);
      G.juice.flashWarm(0.25);
      const name = ev.team === 'red' ? 'Reds' : 'Blues';
      announce(`Goal! ${name} score. ${W.scoreRed} — ${W.scoreBlue}.`);
    } else if (ev.type === 'pass') {
      playSound('pass');
    } else if (ev.type === 'shot') {
      playSound('kick');
      G.juice.grassKick({ x: ev.x, y: ev.y });
      G.juice.addTrauma(0.15);
    } else if (ev.type === 'whistle') {
      playSound('whistle');
    } else if (ev.type === 'bounce') {
      playSound('bounce');
    } else if (ev.type === 'steal') {
      playSound('kick');
    } else if (ev.type === 'fulltime') {
      G.fulltimeAt = G.animTime;
      announce(`Full time. Reds ${W.scoreRed}, Blues ${W.scoreBlue}.`);
    }
  }
}

function gameUpdate() {
  const dt = timeDelta;
  cameraPos.set(CANVAS.x / 2, CANVAS.y / 2);

  // Shot poses are fully frozen: the state is set, the clock holds still,
  // nothing advances — the render is identical on every run.
  if (G.shotMode) return;

  G.animTime += dt;
  if (input.mutePressed()) toggleMute();

  const W = G.world;

  // Title screen: any click or Enter kicks off.
  if (W.phase === 'title') {
    if (input.confirmPressed() || input.clickPoint()) {
      resetMatch(W);
      playSound('whistle');
      playSound('click');
      announce('Kick off. Reds against Blues, two minutes on the clock.');
    }
    return;
  }

  // Full-time screen: R or a click (after a beat) plays again.
  if (W.phase === 'fulltime') {
    if (G.animTime - G.fulltimeAt > 0.8 && (input.restartPressed() || input.clickPoint())) {
      resetMatch(W);
      playSound('whistle');
      playSound('click');
      announce('Kick off. Reds against Blues, two minutes on the clock.');
    }
    return;
  }

  // Hitstop: the world holds still this frame.
  if (G.frozen) return;

  const events = [];
  const ctl = {
    move: input.moveDir(),
    sprint: input.sprintHeld(),
    pass: input.passPressed(),
    click: W.phase === 'playing' ? input.clickPoint() : null,
    switch: input.switchPressed(),
  };
  stepWorld(W, dt, ctl, events);
  handleEvents(events);
}

function gameUpdatePost() {
  // Juice runs even while the world is frozen: shake decays, hitstop ends.
  if (G.shotMode) return;
  G.frozen = G.juice.update(timeDelta);
  G.juice.updateParticles(timeDelta);
}

function gameRender() {
  drawStadium(G);
  drawPitch(G);
  drawPlayers(G);
  drawBall(G);
  drawParticles(G.juice);
}

function gameRenderPost() {
  const W = G.world;
  if (W.phase === 'title') {
    drawScoreboard(G);
    drawTitle(G);
  } else if (W.phase === 'fulltime') {
    drawScoreboard(G);
    drawFullTime(G);
  } else {
    drawScoreboard(G);
    drawStamina(G);
    drawHint(G);
    if (W.phase === 'celebrate') drawGoalBanner(G);
    else drawKickoffToast(G);
  }

  // In shot mode, flag readiness after two paints so the screenshot
  // catches a settled frame.
  if (G.shotMode) {
    G.shotFrames += 1;
    if (G.shotFrames >= 2) window.__shotReady = true;
  }
}

engineInit(gameInit, gameUpdate, gameUpdatePost, gameRender, gameRenderPost);

// Read-only debug handle for play-testing (lets a test harness read the
// live state without touching it): window.__soccer.world, .animTime…
window.__soccer = G;
