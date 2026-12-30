import { bayer, onThemeChange, prefersReducedMotion } from "@/components/effects/bayer";
import { BEND, clockFor, keeperAt, reachFor, shoot, windFor, type Kick, type Outcome, type Shot } from "@/lib/penalty";
import {
  dot, drawBall, drawBoard, drawFans, drawFrame, drawGoal, drawKeeper, drawKicker, drawText, HALF, LINE, makeFans, makePitch,
  palette, ROWS, SPOT, TALL
} from "./art";
import { sounds } from "./sound";

export type Ending = Outcome | "slow";
export type Result = { streak: number; ending: Ending; kicks: Kick[] };
type Events = { onStreak: (n: number) => void; onOver: (result: Result) => void; onAim: () => void };

const PIXEL = 3;
const FULL = 150; // how far to drag for full power, in CSS px
const WORDS: Record<Ending, string> = { goal: "GOAL", save: "SAVED", post: "POST", wide: "WIDE", over: "OVER", slow: "TOO SLOW" };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function createPenalty(canvas: HTMLCanvasElement, events: Events) {
  const ctx = canvas.getContext("2d")!;
  const calm = prefersReducedMotion();
  let cols = 0;
  let pal = palette();
  let fans = makeFans(120, pal);
  let pitch = makePitch(120, pal);

  let phase: "idle" | "ready" | "fly" | "after" | "over" = "idle";
  let t = 0; // always counting, for idle movement
  let tick = 0; // ticks in this phase
  let seed = Math.floor(Math.random() * 2 ** 31);
  let n = 0;
  let best = 0;
  let past: number[] = [];
  let kicks: Kick[] = [];
  let shot: Shot | null = null;
  let ending: Ending = "goal";
  let settle = 0; // ticks left of the ball rolling back to the spot
  let keeperX = 0;
  let board: { rows: { name: string; streak: number }[]; mine: number } | null = null;
  let bits: { x: number; y: number; vx: number; vy: number; color: string; life: number }[] = [];

  /* ---- layout ---- */
  const resize = () => {
    const width = canvas.clientWidth;
    if (!width) return;
    cols = Math.max(112, Math.round(width / PIXEL));
    canvas.width = cols;
    canvas.height = ROWS;
    canvas.style.height = `${(width * ROWS) / cols}px`;
    repaint();
  };
  const repaint = () => {
    pal = palette();
    fans = makeFans(cols, pal);
    pitch = makePitch(cols, pal);
    draw();
  };

  /* ---- aiming ---- */
  let path: [number, number][] = [];
  let pointer: number | null = null;
  let aimX = 0; // keyboard aim
  let charge = -1; // keyboard power, -1 when not held

  function read(): { x: number; p: number; c: number } | null {
    if (charge >= 0) return { x: aimX, p: charge, c: 0 };
    if (path.length < 2) return null;
    const [x0, y0] = path[0];
    const [x1, y1] = path[path.length - 1];
    const dx = x1 - x0;
    const up = y0 - y1;
    const length = Math.hypot(dx, up);
    if (up < 8 || length < 18) return null;
    const p = clamp(length / FULL, 0.1, 1.3);
    // The drag points straight at a spot in the goal, as seen from the ball.
    const x = clamp(((dx / up) * (SPOT - LINE + TALL * p)) / HALF, -2, 2);
    // The most the path bows away from a straight line sets the curve.
    let bow = 0;
    for (const [px, py] of path) {
      const off = ((px - x0) * up + (py - y0) * dx) / (length * length);
      if (Math.abs(off) > Math.abs(bow)) bow = off;
    }
    const c = -Math.sign(bow) * clamp((Math.abs(bow) - 0.05) * 4, 0, 1);
    return { x, p, c };
  }

  function release() {
    const aim = read();
    path = [];
    pointer = null;
    charge = -1;
    if (!aim || phase !== "ready" || settle > 0) return;
    // The curve is taken off the aim, so the ball sets off wide and still comes round to where you pointed.
    const c = Math.round(aim.c * 100);
    const kick: Kick = [tick, Math.round((aim.x - (c / 100) * BEND) * 100), Math.round(aim.p * 100), c];
    kicks.push(kick);
    shot = shoot(seed, n, kick, past);
    ending = shot.outcome;
    phase = "fly";
    tick = 0;
    sounds.kick();
  }

  const down = (event: PointerEvent) => {
    if (phase !== "ready" || pointer !== null || event.button > 0) return;
    pointer = event.pointerId;
    path = [[event.clientX, event.clientY]];
    canvas.setPointerCapture(event.pointerId);
    events.onAim();
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId === pointer) path.push([event.clientX, event.clientY]);
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    path.push([event.clientX, event.clientY]);
    release();
  };
  const cancel = () => {
    path = [];
    pointer = null;
    charge = -1;
  };
  const keydown = (event: KeyboardEvent) => {
    if (phase === "idle" || phase === "over") return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      aimX = clamp(aimX + (event.key === "ArrowLeft" ? -0.1 : 0.1), -1.2, 1.2);
    } else if (event.key === " ") {
      if (!event.repeat && phase === "ready" && settle <= 0) charge = 0.1;
    } else return;
    event.preventDefault();
    events.onAim();
  };
  const keyup = (event: KeyboardEvent) => {
    if (event.key === " " && charge >= 0) release();
  };

  /* ---- game ---- */
  const burst = (x: number, y: number, count: number, colors: string[]) => {
    if (calm) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 1.5;
      bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.7, color: colors[i % colors.length], life: 24 + Math.random() * 40 });
    }
  };

  function finish(why: Ending) {
    ending = why;
    phase = "over";
    tick = 0;
    events.onOver({ streak: n, ending, kicks });
  }

  function land() {
    phase = "after";
    tick = 0;
    const x = cols / 2 + shot!.x * HALF;
    const y = LINE - shot!.y * TALL;
    if (ending === "goal") {
      past.push(shot!.x);
      n++;
      events.onStreak(n);
      sounds.goal(n);
      burst(x, y, 12, [pal.ink, pal.accent]);
      if (n % 10 === 0 || n === 5) {
        for (const side of [0.15, 0.5, 0.85]) burst(cols * side, 16, 26, [pal.gold, pal.accent, pal.red, pal.ink]);
      }
    } else if (ending === "save") {
      sounds.save();
      burst(x, y, 10, [pal.gold]);
    } else if (ending === "post") {
      sounds.post();
      burst(x, y, 10, [pal.ink]);
    } else sounds.miss();
  }

  function step() {
    t++;
    bits = bits.filter((b) => --b.life > 0);
    for (const b of bits) {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.045;
    }
    if (phase === "ready") {
      if (settle > 0) {
        settle--;
        if (settle === 0 && n === 0) sounds.whistle();
        return;
      }
      tick++;
      if (charge >= 0) charge = Math.min(1.3, charge + 0.016);
      // The first kick has no clock, so people can read how to play.
      if (n > 0 && tick >= clockFor(n)) {
        cancel();
        sounds.miss();
        finish("slow");
      } else if (n === 0 && tick >= clockFor(0)) tick = 0;
    } else if (phase === "fly") {
      tick++;
      if (tick >= shot!.ticks) land();
    } else if (phase === "after") {
      tick++;
      if (ending === "goal" ? tick >= 52 : tick >= 48) {
        if (ending !== "goal") return finish(ending);
        phase = "ready";
        tick = 0;
        settle = 18;
        shot = null;
      }
    } else tick++;
  }

  /* ---- drawing ---- */
  function draw() {
    if (!cols) return;
    const cx = Math.round(cols / 2);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cols, ROWS);

    const scored = phase === "after" && ending === "goal";
    const missed = (phase === "after" && ending !== "goal") || (phase === "over" && tick < 160);
    const mood = scored && (n % 5 === 0 || n > 10 || (best > 0 && n > best)) ? "cheer" : missed && n >= 3 ? "sad" : n >= 5 && phase !== "over" && phase !== "idle" ? "awake" : "sleep";
    drawFans(ctx, fans, pal, t, mood);
    ctx.globalAlpha = 1;
    // The crowd thins out at both ends instead of stopping at the canvas edge.
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < LINE; y++)
        if (bayer(x, y) > (x + 1) / 16) {
          ctx.clearRect(x, y, 1, 1);
          ctx.clearRect(cols - 1 - x, y, 1, 1);
        }
    ctx.drawImage(pitch, 0, 0);

    const ballX = shot ? cx + shot.x * HALF : cx;
    const ballY = shot ? LINE - shot.y * TALL : SPOT;
    drawGoal(ctx, cx, pal, scored ? { x: ballX, y: ballY, push: Math.exp(-tick / 14) * Math.cos(tick * 0.25) * 1.6 } : null);

    // The keeper: pacing, then diving once he has reacted.
    let dive: { hx: number; hy: number; q: number } | null = null;
    if (shot && phase !== "ready") {
      const last = kicks[kicks.length - 1];
      const k = phase === "fly" ? tick : shot.ticks;
      if (k < shot.react) keeperX = keeperAt(seed, phase === "fly" ? n : kicks.length - 1, last[0] + k, past.slice(0, kicks.length - 1));
      else {
        const q = clamp((k - shot.react) / Math.max(1, shot.ticks - shot.react), 0, 1);
        keeperX = shot.from + (shot.to - shot.from) * q;
        const reach = reachFor(kicks.length - 1);
        // Only a save puts his gloves on the ball. Otherwise they go where he chose to dive.
        const far = shot.to - shot.from;
        const hand = ending === "save" ? shot.x : shot.to + (Math.abs(far) > 0.08 ? Math.sign(far) * reach * 0.8 : 0);
        const drop = phase === "fly" ? 0 : Math.min(1, tick / 16);
        const high = LINE - clamp(ending === "save" ? shot.y : shot.high, 0.12, 0.95) * TALL;
        dive = { hx: cx + hand * HALF, hy: high + (LINE - 4 - high) * drop, q: Math.min(1, q * 1.15) };
      }
    } else {
      const goal = keeperAt(seed, n, phase === "ready" ? tick : t, past);
      keeperX = settle > 0 ? keeperX + (goal - keeperX) * 0.2 : goal;
    }
    drawKeeper(ctx, cx + keeperX * HALF, t, pal, dive);

    const flying = phase === "fly" && shot;
    const done = shot && (phase === "after" || phase === "over");
    const behind = done && ending !== "save";
    if (behind) ball();
    drawFrame(ctx, cx, pal, done && ending === "post" && tick < 20 ? 20 - tick : 0);
    const aim = phase === "ready" && settle <= 0 ? read() : null;
    const swing = flying ? tick : done ? shot!.ticks + tick : -1;
    drawKicker(ctx, cx, t, pal, aim ? Math.min(1, aim.p) : 0, phase === "ready" || phase === "idle" ? -1 : swing, scored);
    if (!behind) ball();

    function ball() {
      if (flying) {
        const u = 1 - (1 - tick / shot!.ticks) ** 1.25;
        const x = cx + ((shot!.x - shot!.bend) * u + shot!.bend * u * u) * HALF;
        const ground = SPOT + 5 + (LINE - SPOT - 4) * u;
        const y = SPOT + (ballY - SPOT) * u - Math.sin(u * Math.PI) * 5 * shot!.y;
        dot(ctx, x - 3 + u, ground, Math.round(7 - 3 * u), 1, "#000", pal.light ? 0.18 : 0.4);
        for (let i = 1; i < 5 && !calm; i++) {
          const v = Math.max(0, u - i * 0.05);
          dot(ctx, cx + ((shot!.x - shot!.bend) * v + shot!.bend * v * v) * HALF, SPOT + (ballY - SPOT) * v - Math.sin(v * Math.PI) * 5 * shot!.y, 1, 1, pal.ink, 0.4 - i * 0.07);
        }
        drawBall(ctx, x, y, 9 - 4 * u, tick * 3, pal, shot!.x * 0.7);
      } else if (done) {
        const k = phase === "after" ? tick : 48 + tick;
        const fall = Math.min(LINE - 2, ballY + k * k * 0.05);
        if (ending === "goal") drawBall(ctx, ballX, fall, 5, fall < LINE - 2 ? k * 2 : 0, pal);
        else if (ending === "save") {
          const y = Math.min(LINE - 3, ballY + (LINE - 4 - ballY) * Math.min(1, k / 16));
          drawBall(ctx, ballX, y, 5, 0, pal);
        } else if (ending === "post") {
          const away = shot!.y > 1 && Math.abs(shot!.x) < 0.98 ? 0 : -Math.sign(shot!.x) * Math.min(k, 40) * 0.5;
          drawBall(ctx, ballX + away, Math.min(SPOT - 6, ballY + k * k * 0.03), 6, Math.min(k, 40) * 2, pal);
        } else if (k < 26) {
          drawBall(ctx, ballX + (shot!.x - (shot!.x - shot!.bend) * 0.4) * k * 0.6, ballY - (shot!.y > 1 ? k * 0.7 : 0), Math.max(3, 5 - k * 0.08), k * 3, pal);
        }
      } else if (settle > 0) drawBall(ctx, cx + settle * 1.6, SPOT, 9, settle * 4, pal, -Math.PI / 2);
      else drawBall(ctx, cx, SPOT, 9, 0, pal);
    }

    if (aim) {
      // Aim dots cover the first part of the flight only. The rest is up to you.
      const hot = aim.p > 1;
      const ex = aim.x * HALF;
      const ey = LINE - aim.p * TALL - SPOT;
      const bend = aim.c * BEND * HALF;
      for (let i = 2; i < 9; i++) {
        const u = i * 0.065;
        dot(ctx, cx + (ex - bend) * u + bend * u * u, SPOT + ey * u, 1, 1, hot ? pal.red : pal.ink, 1 - i * 0.07);
      }
      for (let i = 0; i < 13; i++) {
        const lit = aim.p * 10 > i;
        dot(ctx, cx + 11, SPOT + 3 - i * 2, 4, 1, lit ? (i > 9 ? pal.red : i > 6 ? pal.gold : pal.ink) : pal.ink, lit ? 1 : 0.18);
      }
    } else if (phase === "ready" && n === 0 && settle <= 0 && pointer === null) {
      // A ghost swipe shows the move until the first kick.
      const u = (t % 80) / 55;
      if (u < 1) for (let i = 0; i < 6; i++) {
        const v = Math.max(0, u - i * 0.05);
        dot(ctx, cx + v * 26, SPOT - 5 - v * 34, 2, 2, pal.gold, 0.9 - i * 0.15);
      }
    }

    const wind = phase === "ready" || phase === "fly" ? windFor(seed, n) : 0;
    if (wind) {
      const dir = Math.sign(wind);
      const force = Math.ceil(Math.abs(wind) / 0.09);
      drawText(ctx, "WIND", 14, 66, 1, pal.gold, pal.bg);
      for (let i = 0; i < force; i++) {
        const x = 14 + dir * (i * 5 - force * 2 + (Math.floor(t / 10) % 2));
        for (let k = 0; k < 3; k++) {
          dot(ctx, x + dir * k, 74 + k, 1, 1, pal.gold);
          dot(ctx, x + dir * k, 78 - k, 1, 1, pal.gold);
        }
      }
    }

    if (phase === "ready" || phase === "fly") {
      if (n > 0) drawText(ctx, String(n), cx, 6, 2, pal.ink, pal.bg);
      if (phase === "ready" && n > 0 && settle <= 0) {
        const left = 1 - tick / clockFor(n);
        dot(ctx, cx - 16, 19, 32, 1, pal.ink, 0.2);
        dot(ctx, cx - 16, 19, Math.ceil(32 * left), 1, left < 0.3 ? pal.red : pal.ink);
      }
    } else if (phase === "after") {
      const pop = tick < 5 ? 1 : 0;
      const word = ending === "goal" && n > best && best > 0 ? "NEW BEST" : WORDS[ending];
      drawText(ctx, ending === "goal" && word === "GOAL" ? `GOAL ${n}` : word, cx, 6 - pop, 2, ending === "goal" ? pal.accent : pal.red, pal.bg);
    } else if (phase === "over" && (!board || tick < 45)) {
      drawText(ctx, WORDS[ending], cx, 6, 2, pal.red, pal.bg);
    }
    // The top 10 hangs over the goal before a run, and again once the miss has sunk in.
    if (board && (phase === "idle" || (phase === "over" && tick >= 45))) drawBoard(ctx, cx, cols, pal, board.rows, board.mine, t);
    for (const b of bits) dot(ctx, b.x, b.y, 1, 1, b.color, Math.min(1, b.life / 16));
    ctx.globalAlpha = 1;
  }

  /* ---- loop, only while on screen ---- */
  let frame = 0;
  let last = 0;
  let acc = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    // The kick that would match or beat your best plays in slow motion.
    const tense = phase === "fly" && best >= 3 && n >= best - 1 && n <= best && !calm;
    acc += Math.min(100, now - last) * (tense ? 0.45 : 1);
    last = now;
    let moved = false;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      step();
      moved = true;
    }
    if (moved) draw();
  };
  const run = (on: boolean) => {
    cancelAnimationFrame(frame);
    if (!on) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const seen = new IntersectionObserver(([entry]) => run(entry.isIntersecting));
  const sized = new ResizeObserver(resize);
  const untheme = onThemeChange(repaint);
  resize();
  seen.observe(canvas);
  sized.observe(canvas);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("keydown", keydown);
  canvas.addEventListener("keyup", keyup);
  canvas.addEventListener("blur", cancel);

  return {
    start(nextSeed: number, bestSoFar: number) {
      seed = nextSeed;
      best = bestSoFar;
      n = 0;
      past = [];
      kicks = [];
      shot = null;
      bits = [];
      aimX = 0;
      cancel();
      phase = "ready";
      tick = 0;
      settle = 24;
      events.onStreak(0);
    },
    showBoard(rows: { name: string; streak: number }[] | null, mine: number) {
      board = rows && { rows, mine };
    },
    destroy() {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      untheme();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("keydown", keydown);
      canvas.removeEventListener("keyup", keyup);
      canvas.removeEventListener("blur", cancel);
    }
  };
}
