// RIVERSIDE CUP — juice.js
// Hand-rolled game feel. One clear job: screen shake, hitstop, particles
// and floating text. Juice reads the event queue only — it never changes
// gameplay state. Flashing and shake are gated behind
// prefers-reduced-motion and stay at or below 3 Hz.
//
// World units here are screen pixels (camera scale 1), so particle sizes
// are in pixels: a grass kick-up is ~3px, a confetti burst ~6px.

import { vec2, drawCircle, drawText, cameraShake, timeReal, rgb } from '../vendor/littlejs.esm.min.js';
import { SeededRandom } from './random.js';

const MAX_PARTICLES = 500;
const MAX_FLOATERS = 16;

export class Juice {
  constructor() {
    this.trauma = 0;          // 0..1, squared on use, decays 1.8/s
    this.hitstopTimer = 0;    // real seconds left frozen
    this.hitstopUntil = 0;    // timeReal value when the freeze ends
    this.flash = 0;           // warm flash alpha 0..1
    this.particles = [];
    this.floaters = [];
    this.rng = new SeededRandom(777008);
    this.reducedMotion = false;
    try {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch { /* no window in some test harnesses */ }
  }

  addTrauma(amount) {
    if (this.reducedMotion) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  hitstop(seconds) {
    if (this.reducedMotion) return;
    this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
    this.hitstopUntil = timeReal + this.hitstopTimer;
  }

  flashWarm(alpha = 0.5) {
    if (this.reducedMotion) return;
    this.flash = Math.max(this.flash, alpha);
  }

  burst(pos, color, count = 14, speed = 60, size = 3, life = 0.8, gravity = 0) {
    // pos may be a plain {x, y} from a world event, not a LittleJS vec2.
    const origin = vec2(pos.x, pos.y);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = this.rng.angle();
      const s = this.rng.float(speed, speed * 0.25);
      this.particles.push({
        pos: origin.copy(),
        vel: vec2(Math.cos(a) * s, Math.sin(a) * s),
        life: this.rng.float(life, life * 0.4),
        maxLife: life,
        size: this.rng.float(size, size * 0.5),
        color,
        gravity,
      });
    }
  }

  // Confetti rain over the goal: coloured paper that flutters down.
  confetti(x, y, count = 90) {
    const colours = [
      rgb(0.95, 0.79, 0.30), rgb(0.82, 0.23, 0.18), rgb(0.18, 0.44, 0.82),
      rgb(0.25, 0.62, 0.30), rgb(0.96, 0.96, 0.94),
    ];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({
        pos: vec2(x + this.rng.float(-260, 260), y + this.rng.float(0, 220)),
        vel: vec2(this.rng.float(-24, 24), this.rng.float(-90, -30)),
        life: this.rng.float(1.4, 2.4),
        maxLife: 2.4,
        size: this.rng.float(3, 6),
        color: colours[i % colours.length],
        gravity: -60,
      });
    }
  }

  // A puff of kicked-up grass where a shot is struck.
  grassKick(pos) {
    this.burst(pos, rgb(0.55, 0.75, 0.35), 10, 70, 2.5, 0.5, -40);
  }

  floatText(pos, text, color) {
    if (this.floaters.length >= MAX_FLOATERS) this.floaters.shift();
    this.floaters.push({ pos: vec2(pos.x, pos.y), text, life: 1.6, color });
  }

  // Called every frame from gameUpdatePost: shake decay, hitstop release,
  // flash decay. Returns true while the world should stay frozen.
  update(dt) {
    this.trauma = Math.max(0, this.trauma - 1.8 * dt);
    if (this.trauma > 0.001) cameraShake(this.trauma * this.trauma * 4);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    if (this.hitstopTimer > 0 && timeReal >= this.hitstopUntil) {
      this.hitstopTimer = 0;
      return false;
    }
    return this.hitstopTimer > 0;
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.vel.y += p.gravity * dt;
      p.vel.x *= 1 - 0.6 * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.pos.y += 14 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }
}

// Draw particles and floating text in world space.
export function drawParticles(juice) {
  for (const p of juice.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    const c = p.color.copy();
    c.a = a * 0.95;
    drawCircle(p.pos, p.size * (0.5 + a * 0.5), c);
  }
  for (const f of juice.floaters) {
    const a = Math.min(1, f.life);
    const c = f.color.copy();
    c.a = a;
    drawText(f.text, f.pos, 22, c, 3, rgb(0, 0, 0, a));
  }
}
