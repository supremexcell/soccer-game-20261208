// RIVERSIDE CUP — random.js
// Seeded randomness. One clear job: deterministic numbers, so crowd dots,
// grass mottling and confetti poses look identical on every run.
//
// Mulberry32 + a tiny lattice value-noise, both seeded from one integer.
// Gameplay itself uses Math.random (it never has to repeat); only the
// painted texture and the screenshot poses read this class.

export class SeededRandom {
  constructor(seed) {
    this.s = seed >>> 0;
  }

  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  float(min, max) {
    return min + (max - min) * this.next();
  }

  int(min, max) {
    return Math.floor(this.float(min, max + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  angle() {
    return this.next() * Math.PI * 2;
  }

  // Smooth 1-D value noise in [-1, 1] for mottling and grain.
  noise1(x) {
    const i = Math.floor(x);
    const f = x - i;
    const a = this.hash(i);
    const b = this.hash(i + 1);
    const u = f * f * (3 - 2 * f);
    return (a + (b - a) * u) * 2 - 1;
  }

  hash(i) {
    let t = (i * 374761393 + 668265263) ^ (this.s >>> 0);
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  }
}

/** Clamp a number into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** Length of a 2-D vector. */
export function len(x, y) {
  return Math.sqrt(x * x + y * y);
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return len(ax - bx, ay - by);
}

/** Dot product of two unit-ish vectors. */
export function dot(ax, ay, bx, by) {
  return ax * bx + ay * by;
}
