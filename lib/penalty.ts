// The penalty game's rules. No clock, no randomness of its own: the same seed and kicks always give
// the same result, so the server can replay a run and work out the streak itself.

// t: ticks waited before the kick (60 a second). x: aim, -1 to 1 is post to post. p: power, which is
// also the height, over 1 clears the bar. c: curve, -1 to 1. All sent as whole hundredths, except t.
export type Kick = [t: number, x: number, p: number, c: number];
export type Outcome = "goal" | "save" | "post" | "wide" | "over";
export type Shot = {
  outcome: Outcome;
  ticks: number; // time the ball takes to reach the goal
  x: number; // where the ball crosses the line
  y: number;
  bend: number; // how much of x came from curve and wind
  from: number; // where the keeper sets off
  to: number; // where he ends up
  high: number; // the height he dives at
  react: number; // ticks before he moves
};

// How far his gloves reach to each side of him. It grows a little with the streak.
export const reachFor = (n: number) => 0.21 + 0.08 * hard(n);
export const MAX_KICKS = 500;
export const BEND = 0.4;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function noise(seed: number, n: number) {
  let t = (seed + Math.imul(n + 1, 0x6d2b79f5)) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// 0 at the first kick, closing in on 1 as the streak grows.
const hard = (n: number) => 1 - Math.exp(-n / 15);

// Ticks on the shot clock: 8 seconds at first, 4 in the end.
export const clockFor = (n: number) => Math.round(480 - 240 * hard(n));

export const windFor = (seed: number, n: number) =>
  n < 20 ? 0 : Math.round((noise(seed, n * 4 + 3) - 0.5) * 50) / 100;

// Where the keeper stands while he waits: small steps around the middle of his line. From 10 he edges
// towards the side you keep choosing, and from 20 his rhythm is harder to follow.
export function keeperAt(seed: number, n: number, tick: number, past: number[]) {
  const d = hard(n);
  const phase = noise(seed, n * 4) * Math.PI * 2;
  const speed = 0.026 + 0.022 * d + noise(seed, n * 4 + 1) * 0.012;
  const recent = past.slice(-5);
  const habit = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const lean = n < 10 ? 0 : clamp(habit, -1, 1) * Math.min(0.2, (n - 9) * 0.04);
  const feint = n < 20 ? 0 : 0.1 * Math.sin(phase * 2 + tick * speed * 2.7);
  return clamp(lean + (0.16 + 0.1 * d) * Math.sin(phase + tick * speed) + feint, -0.75, 0.75);
}

export function shoot(seed: number, n: number, kick: Kick, past: number[]): Shot {
  const [t, ax, ap, ac] = kick;
  const d = hard(n);
  const p = ap / 100;
  const bend = (ac / 100) * BEND + windFor(seed, n);
  const x = ax / 100 + bend;
  const ticks = Math.round(46 - 25 * Math.min(1, p));
  const react = Math.round(16 - 9 * d);
  const from = keeperAt(seed, n, t + react, past);
  // Curve fools him: early on he dives where the ball seemed to be going.
  const read = x - (ac / 100) * BEND * (0.8 - 0.45 * d);
  const range = Math.max(0, ticks - react) * (0.022 + 0.03 * d);
  // Most of the time he picks a side and commits, right or wrong, or now and then stays put. Only
  // sometimes does he read the shot, and that gets likelier as the streak grows.
  const luck = (k: number) => noise(seed ^ 0x5bd1e995, n * 5 + k);
  const reads = luck(0) < 0.1 + 0.4 * d;
  const recent = past.slice(-5);
  const habit = n < 10 ? 0 : clamp(recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length), -1, 1);
  const side = luck(1) < 0.5 + habit * 0.35 ? 1 : -1;
  const guess = luck(2) < 0.12 ? from : side * (0.45 + 0.3 * luck(3));
  const to = from + clamp((reads ? clamp(read, -0.9, 0.9) : guess) - from, -range, range);
  const high = reads ? p : 0.15 + 0.7 * luck(4);

  let outcome: Outcome = "goal";
  if (Math.abs(x) > 1.05) outcome = "wide";
  else if (p > 1.06) outcome = "over";
  else if (Math.abs(x) > 0.98 || p > 1) outcome = "post";
  else if (Math.abs(to - x) < reachFor(n) - 0.11 * p) outcome = "save";
  return { outcome, ticks, x, y: p, bend, from, to, high, react };
}

export function isKick(k: unknown): k is Kick {
  return (
    Array.isArray(k) &&
    k.length === 4 &&
    k.every(Number.isInteger) &&
    k[0] >= 0 &&
    Math.abs(k[1]) <= 300 &&
    k[2] >= 10 &&
    k[2] <= 130 &&
    Math.abs(k[3]) <= 100
  );
}

// Replays a whole run. Returns the streak and the least time it could have taken, in ticks, or null
// if the run breaks a rule. The last kick has to be the one that ended it, or the clock ran out.
export function replay(seed: number, kicks: Kick[]): { streak: number; ticks: number } | null {
  const past: number[] = [];
  let ticks = 0;
  for (let n = 0; n < kicks.length; n++) {
    if (kicks[n][0] > clockFor(n)) return null;
    const shot = shoot(seed, n, kicks[n], past);
    ticks += kicks[n][0] + shot.ticks;
    if (shot.outcome !== "goal") return n === kicks.length - 1 ? { streak: n, ticks } : null;
    past.push(shot.x);
  }
  return { streak: kicks.length, ticks };
}
