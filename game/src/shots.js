// RIVERSIDE CUP — shots.js
// Scripted screenshot poses. One clear job: put the game into a fixed,
// readable state for each screenshot (?shot=cover|attack|goal|fulltime)
// so the images are real renders of the game's own code, identical on
// every run. Nothing here edits pixels — it only sets game state.
//
// The main loop freezes the world while a shot is staged (shotMode),
// so the ball, the players and the crowd hold exactly this pose.

function place(W, id, x, y, fx = 0, fy = 0) {
  const p = W.players.find((q) => q.id === id);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  if (fx !== 0 || fy !== 0) p.facing = { x: fx, y: fy };
}

function setBall(W, x, y, vx, vy, z = 0) {
  const b = W.ball;
  b.owner = null;
  b.x = x; b.y = y; b.z = z;
  b.vx = vx; b.vy = vy; b.vz = 0;
}

export function applyShot(G, shot) {
  const W = G.world;
  G.shotMode = shot;
  G.animTime = 1.234; // frozen: crowd bob, pulses and confetti hold still
  W.phase = 'playing';
  W.kickoffTimer = 0;
  W.celebrateTimer = 0;
  W.crowdEnergy = 0;
  W.stealTimer = 0;

  if (shot === 'cover') {
    // The cover: everything the brief asks for in one frame — the striped
    // pitch, both goals, both teams spread out, the ball travelling toward
    // the Blues' goal, the scoreboard reading RED 1 : 0 BLU at 01:36.
    W.scoreRed = 1; W.scoreBlue = 0;
    W.clock = 96;
    setBall(W, 820, 380, 420, 60, 18);
    W.ball.lastTouch = 'red';
    place(W, 'red1', 108, 335);
    place(W, 'red2', 560, 220);
    place(W, 'red3', 560, 470);
    place(W, 'red4', 780, 358, 1, 0.1);
    place(W, 'red5', 700, 452, 1, -0.2);
    place(W, 'blue1', 1170, 348);
    place(W, 'blue2', 950, 280, -1, 0.2);
    place(W, 'blue3', 950, 432, -1, -0.1);
    place(W, 'blue4', 700, 250, -1, 0);
    place(W, 'blue5', 640, 432, -1, 0.1);
    W.controlled = W.players.find((p) => p.id === 'red4');
    W.crowdEnergy = 0.35;
  } else if (shot === 'attack') {
    // The attack: a Red forward has just struck the ball, the Blues'
    // keeper is diving at it, and the scoreboard is still 0–0 at 01:11.
    W.scoreRed = 0; W.scoreBlue = 0;
    W.clock = 71;
    setBall(W, 1010, 350, 760, -40, 30);
    W.ball.lastTouch = 'red';
    place(W, 'red1', 108, 335);
    place(W, 'red2', 620, 200);
    place(W, 'red3', 620, 480);
    place(W, 'red4', 952, 352, 1, -0.05);
    place(W, 'red5', 880, 424, 1, -0.2);
    place(W, 'blue1', 1150, 372, -1, 0);
    place(W, 'blue2', 1000, 432, -1, -0.2);
    place(W, 'blue3', 1040, 250, -1, 0.2);
    place(W, 'blue4', 760, 240, -1, 0);
    place(W, 'blue5', 700, 430, -1, 0);
    const gk = W.players.find((p) => p.id === 'blue1');
    gk.diveT = 0.4; gk.diveX = 1190; gk.diveY = 330;
    W.controlled = W.players.find((p) => p.id === 'red4');
  } else if (shot === 'goal') {
    // The payoff: the ball is in the net, the Reds lead 2–1, confetti
    // hangs over the goal, the crowd is on its feet, and the GOAL!
    // banner is up with 00:34 on the clock.
    W.scoreRed = 2; W.scoreBlue = 1;
    W.clock = 34;
    W.phase = 'celebrate';
    W.scorer = 'red';
    W.celebrateTimer = 1.2;
    setBall(W, 1210, 335, 30, 0, 0);
    W.ball.lastTouch = 'red';
    place(W, 'red1', 108, 335);
    place(W, 'red2', 560, 210);
    place(W, 'red3', 560, 480);
    place(W, 'red4', 1105, 300, 1, 0.3);
    place(W, 'red5', 1080, 382, 1, -0.3);
    place(W, 'blue1', 1152, 300, -1, 0);
    place(W, 'blue2', 1000, 260, -1, 0);
    place(W, 'blue3', 1000, 430, -1, 0);
    place(W, 'blue4', 820, 260, -1, 0);
    place(W, 'blue5', 820, 430, -1, 0);
    W.controlled = W.players.find((p) => p.id === 'red4');
    W.crowdEnergy = 1;
    G.juice.confetti(1150, 480, 90);
  } else if (shot === 'fulltime') {
    // The end: full-time, Reds 2–1 Blues, the result card and the match
    // stats over the pitch.
    W.scoreRed = 2; W.scoreBlue = 1;
    W.clock = 0;
    W.phase = 'fulltime';
    W.scorer = 'red';
    W.stats = { shotsRed: 9, shotsBlue: 6, passesRed: 24, passesBlue: 18, possRed: 62, possBlue: 38 };
    setBall(W, 640, 335, 0, 0, 0);
    W.ball.lastTouch = 'red';
    for (const p of W.players) { p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; }
    W.controlled = W.players.find((p) => p.id === 'red4');
  }
}
