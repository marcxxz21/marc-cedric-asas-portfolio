"use client";

import { useEffect, useRef } from "react";
import { bayer, isLightTheme, onThemeChange, prefersReducedMotion } from "./bayer";

const PIXEL = 3; // one motif pixel on screen, in CSS px
const FPS = 20; // stepped motion, like a little LCD
const HOVER_SPEED = 2.2; // the scene runs faster while the card is hovered

type Motif = "chat" | "candles" | "seismo" | "shark" | "covey" | "scanner" | "ming";
type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) => void;
type Scene = {
  paint: Paint;
  cols: number;
  rows: number;
  t: number;
  ink: string;
  light: boolean;
};

const UP = "#6fd39a";
const DOWN = "#f08a7e";
const HOT = ["#ffd9a8", "#ffb38a", "#ff8a5c"]; // seismic heat, mild to strong

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
// Two-digit hex alpha for an 0..1 opacity.
const a = (opacity: number) =>
  Math.round(clamp(opacity) * 255)
    .toString(16)
    .padStart(2, "0");

// The scenes are drawn for dark cards. On light ones, colors that would wash out are swapped for
// deeper ones; anything not listed stays as it is.
type Swap = Record<string, string>;
const LIGHT: Record<Motif, Swap> = {
  chat: { "#6fd39a": "#2a8f5b" },
  candles: {
    "#93cdf4": "#5fb0e6",
    "#6cb6e8": "#3a90cc",
    "#4b93c6": "#2874aa",
    "#f7c08a": "#f0a659",
    "#eda35f": "#df883a",
    "#c77f42": "#b86a2b",
  },
  seismo: { "#ffd9a8": "#e59a3c", "#ffb38a": "#e06f37", "#ff8a5c": "#c9411d" },
  shark: { "#6fd39a": "#2a8f5b", "#f08a7e": "#e0675a", "#081024": "#ffffff" },
  covey: {},
  ming: {}, // picks its own colors
  scanner: { "#f4f1ec": "#ffffff", "#dcd7d0": "#ebe6df", "#b9b2a9": "#c6bdb2" },
};
const LIGHT_BIRD: Swap = {
  "#e4f7ff": "#74c2f7",
  "#b5e8fc": "#459fec",
  "#5bb0f7": "#2a7fda",
  "#3799f9": "#1a62ba",
  "#ffd9a8": "#f0a254",
  "#ffb38a": "#d97c35",
};
// Colors may carry a two-digit opacity after the hex, which is kept.
const relight =
  (paint: Paint, swap: Swap): Paint =>
  (x, y, w, h, color) =>
    paint(
      x,
      y,
      w,
      h,
      (swap[color.slice(0, 7)] ?? color.slice(0, 7)) + color.slice(7),
    );

// Friday: a question arrives, a scan beam searches three sources, context flows into the answer,
// the answer types out, citation chips pop in, and a check lands. Loops every 9 seconds.
function drawChat({ paint, cols, rows, t, ink }: Scene) {
  const loop = 9;
  const s = t % loop;
  const fadeOut = s > 8.2 ? 1 - (s - 8.2) / 0.8 : 1;
  const fadeIn = clamp(s / 0.3);
  const o = fadeOut * fadeIn;

  // Sources: three document tiles on the left.
  const docW = Math.max(8, Math.round(cols * 0.15));
  const docH = Math.max(9, Math.round(rows * 0.24));
  const docX = 1;
  const docs = [0, 1, 2].map((i) => ({
    x: docX + (i % 2) * 2,
    y: 2 + i * (docH + 2),
  }));
  const scanning = s > 1.1 && s < 2.6;
  const hit = scanning ? Math.floor(((s - 1.1) / 1.5) * 3) : -1;
  docs.forEach((doc, i) => {
    const active = hit === i || (s > 2.6 && s < 7.4 && i !== 1);
    paint(doc.x, doc.y, docW, docH, `${ink}${a((active ? 0.32 : 0.14) * o)}`);
    paint(doc.x + docW - 3, doc.y, 3, 3, `${ink}${a(0.35 * o)}`); // folded corner
    for (let line = 0; line < 3; line++) {
      const width = docW - 4 - ((line * 3 + i) % 4);
      paint(
        doc.x + 2,
        doc.y + 3 + line * 2,
        width,
        1,
        `${ink}${a((active ? 0.85 : 0.4) * o)}`,
      );
    }
  });
  if (scanning) {
    // Scan beam sweeping down the stack.
    const beamY = Math.round(2 + ((s - 1.1) / 1.5) * (docs[2].y + docH - 2));
    paint(0, beamY, docW + 4, 1, `${ink}${a(0.95 * o)}`);
    paint(0, beamY - 1, docW + 4, 1, `${ink}${a(0.3 * o)}`);
  }

  // Question bubble, top right, slides in.
  const qW = Math.round(cols * 0.48);
  const qX = cols - qW - 1 + Math.round((1 - clamp(s / 0.6)) * 10);
  if (s > 0.1) {
    paint(qX, 2, qW, 8, `${ink}${a(0.3 * o)}`);
    paint(qX + qW - 3, 10, 2, 1, `${ink}${a(0.3 * o)}`); // tail
    paint(qX + 3, 4, qW - 8, 1, `${ink}${a(0.9 * o)}`);
    paint(qX + 3, 6, Math.round(qW * 0.5), 1, `${ink}${a(0.9 * o)}`);
  }

  // Answer bubble, lower right.
  const aX = docW + 7;
  const aY = 14;
  const aW = cols - aX - 1;
  const aH = rows - aY - 2;
  if (s > 2.2) {
    paint(aX, aY, aW, aH, `${ink}${a(0.18 * o)}`);
    paint(aX + 1, aY + aH, 2, 1, `${ink}${a(0.18 * o)}`);
  }

  // Context packets travel from the sources into the answer.
  if (s > 2.0 && s < 3.4) {
    for (let p = 0; p < 6; p++) {
      const progress = clamp((s - 2.0 - p * 0.12) / 0.8);
      if (progress <= 0 || progress >= 1) continue;
      const from = docs[p % 2 === 0 ? 0 : 2];
      const sx = from.x + docW;
      const sy = from.y + Math.round(docH / 2);
      const ex = aX + 3;
      const ey = aY + 4;
      const x = Math.round(sx + (ex - sx) * progress);
      const y = Math.round(
        sy + (ey - sy) * progress - Math.sin(progress * Math.PI) * 5,
      );
      paint(x, y, 2, 2, `${ink}${a(o)}`);
    }
  }

  if (s > 2.4 && s < 3.1) {
    // Thinking dots.
    for (let d = 0; d < 3; d++) {
      const lift = Math.floor(s * 8) % 3 === d ? 1 : 0;
      paint(aX + 3 + d * 3, aY + 4 - lift, 2, 2, `${ink}${a(0.9 * o)}`);
    }
  }

  // The answer types out, line by line, with a blinking block cursor.
  const lineWidths = [aW - 6, aW - 11, aW - 8, Math.round(aW * 0.45)];
  const typed = clamp((s - 3.1) / 2.2) * lineWidths.length;
  let cursor: [number, number] | null = null;
  lineWidths.forEach((width, index) => {
    const shown = Math.round(width * clamp(typed - index));
    const y = aY + 3 + index * 3;
    if (y > aY + aH - 6) return;
    if (shown > 0) paint(aX + 3, y, shown, 1, `${ink}${a(0.92 * o)}`);
    if (typed > index && typed < index + 1) cursor = [aX + 3 + shown, y - 1];
  });
  if (s > 3.1 && s < 5.4 && cursor && Math.floor(s * 4) % 2 === 0)
    paint(cursor[0], cursor[1], 1, 3, `${ink}${a(o)}`);

  // Citation chips pop with a one-pixel overshoot.
  const chipY = aY + aH - 5;
  [0, 1, 2].forEach((i) => {
    const appear = s - (5.4 + i * 0.25);
    if (appear <= 0) return;
    const bounce = appear < 0.12 ? -1 : 0;
    paint(aX + 3 + i * 8, chipY + bounce, 6, 3, `${ink}${a(0.7 * o)}`);
    paint(aX + 4 + i * 8, chipY + 1 + bounce, 1, 1, `${ink}${a(0.25 * o)}`);
  });

  // A check lands once the answer is grounded.
  if (s > 6.3) {
    const cx = aX + aW - 8;
    const cy = chipY - 1;
    const pop = s < 6.45 ? 1 : 0;
    const check = [
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 3],
      [4, 2],
      [5, 1],
      [6, 0],
    ];
    check.forEach(([dx, dy]) =>
      paint(cx + dx, cy + dy - pop, 1, 2, `${UP}${a(o)}`),
    );
  }
}

// StockSage: candles climb to a target line and fall to a stop line, over and over. The logo's two
// faces watch: the blue bull lights up and rises with the price, the orange bear takes over as it drops.
const BULL = ["#93cdf4", "#6cb6e8", "#4b93c6"]; // light, main, shade
const BEAR = ["#f7c08a", "#eda35f", "#c77f42"];
// The logo on a pixel grid: b bull, o bear, # eyes, - nose.
const MASK = [
  "...b.........................",
  "..bb.........................",
  ".bbb.........................",
  ".bbbb........................",
  "bbbbb..................ooo...",
  "bbbbbbb...............ooooo..",
  "bbbbbbbbbbbbb..ooooooooooooo.",
  "bbbbbbbbbbbbbb.ooooooooooooo.",
  "bbbbbbbbbbbbbb.oooooooooooooo",
  ".bbbbbbbbbbbbb.ooooooooooooo.",
  "..bbbbbbbbbbbb.ooooooooooooo.",
  "...bbbbbbbbbbb.oooooooooooo..",
  ".bbbbbbbbbbbbb.ooooooooooooo.",
  "bbbbbbbbbbbbbb.ooooooooooooo.",
  ".bbbbbb##bbbbb.ooooo##oooooo.",
  "..bbbbbb###bbb.ooo###ooooooo.",
  ".....bbbbbbbbb.ooooooooooooo.",
  ".....bbbbbbbbb.ooooooooooooo.",
  "......bbbbbbbb.oooooooooooo..",
  "......bbbbbbbb.oooooooooooo..",
  ".......bbbbbbb.ooooooooooo...",
  ".......bbbbbbb.---oooooo.....",
  ".......bbbbbbb.---ooooo......",
  "........bb--bb.--ooooo.......",
  "........bbbbbb..oooooo.......",
  "........bbbbbb.oooooo........",
  ".........bbbbb.ooooo.........",
  "...........bbb.oooo..........",
];
const MASK_W = MASK[0].length;
const SWING = 16; // candles in one rise and fall
const JITTER = Array.from({ length: SWING }, mulberry32(9));

function drawCandles({ paint, cols, rows, t, ink }: Scene) {
  const step = 4; // pixels per candle
  const perSecond = 1.5; // new candles per second
  const maskX = cols - MASK_W - 1;
  const chartW = maskX - 3;
  const visible = Math.floor(chartW / step);
  const head = Math.floor(t * perSecond);
  const forming = t * perSecond - head; // 0..1 through the newest candle
  const jitter = (i: number) => JITTER[((i % SWING) + SWING) % SWING];
  const closeAt = (i: number) =>
    0.5 +
    0.35 * Math.sin((i / SWING) * Math.PI * 2) +
    (jitter(i) - 0.5) * 0.16;
  const y = (value: number) => 4 + Math.round((1 - value) * (rows - 9));

  // Mood runs from -1 (at the stop) to 1 (at the target).
  const mood = clamp(
    Math.sin(((t * perSecond) / SWING) * Math.PI * 2) * 1.25,
    -1,
    1,
  );

  // Target and stop lines. Each turns solid while the price is touching it.
  const lines: [number, string, boolean][] = [
    [0.86, BULL[1], mood > 0.95],
    [0.14, BEAR[1], mood < -0.95],
  ];
  lines.forEach(([value, color, touched]) => {
    for (let x = 0; x < chartW; x++) {
      if (touched || x % 4 < 2)
        paint(x, y(value), 1, 1, touched ? color : `${color}88`);
    }
  });

  let previousAverage: number | null = null;
  for (let k = 0; k < visible; k++) {
    const index = head - (visible - 1 - k);
    const open = closeAt(index - 1);
    const newest = k === visible - 1;
    const close = newest
      ? open +
        (closeAt(index) - open) * forming +
        Math.sin(t * 9) * 0.015 * (1 - forming)
      : closeAt(index);
    const high = Math.max(open, close) + jitter(index + 5) * 0.07;
    const low = Math.min(open, close) - jitter(index + 9) * 0.07;
    const color = close >= open ? BULL[1] : BEAR[1];
    const x = k * step;
    paint(x + 1, y(high), 1, Math.max(1, y(low) - y(high)), `${color}99`);
    const top = y(Math.max(open, close));
    paint(x, top, 3, Math.max(1, y(Math.min(open, close)) - top), color);

    // Four-candle average, as a stepped ink line.
    let sum = 0;
    for (let m = 0; m < 4; m++) sum += closeAt(index - m);
    const average = y(sum / 4);
    if (previousAverage !== null) {
      paint(
        x - 2,
        Math.min(previousAverage, average),
        1,
        Math.abs(average - previousAverage) + 1,
        `${ink}40`,
      );
    }
    paint(x - 1, average, step, 1, `${ink}58`);
    previousAverage = average;
  }

  // The two faces. The one whose side is winning lifts a pixel and brightens; the other dims.
  const blink = t % 4.3 > 4.15;
  const maskY = Math.round((rows - MASK.length) / 2);
  MASK.forEach((row, dy) => {
    [...row].forEach((cell, dx) => {
      if (cell === ".") return;
      const bull = dx < 14;
      const lead = bull ? mood : -mood;
      const tones = bull ? BULL : BEAR;
      const shade = dy / MASK.length + (bayer(dx, dy) - 0.5) * 0.3;
      let color = tones[shade < 0.24 ? 0 : shade < 0.72 ? 1 : 2];
      let opacity = 0.72 + lead * 0.28;
      if (cell === "-") color = "#121316";
      if (cell === "#") {
        color = blink ? tones[2] : lead > 0.5 ? "#ffffff" : "#121316";
        opacity = 1;
      }
      paint(
        maskX + dx,
        maskY + dy - Math.round(lead * 0.9),
        1,
        1,
        `${color}${a(opacity)}`,
      );
    });
  });
}

// PH Daily Earthquake: a seismograph drum. Paper scrolls under a pen that writes the trace;
// each quake has a small P-wave then a large S-wave that heats up, while rings ripple out
// from an epicentre marker.
const QUIET = Array.from({ length: 512 }, mulberry32(11));
function seismicSample(sample: number) {
  const period = 150;
  const k = ((sample % period) + period) % period;
  const quiet = (QUIET[((sample % 512) + 512) % 512] - 0.5) * 0.08;
  let amplitude = 0;
  if (k >= 8 && k < 26)
    amplitude = Math.sin(k * 2.1) * 0.12 * Math.exp(-(k - 8) / 14); // P-wave
  if (k >= 26 && k < 110)
    amplitude = Math.sin(k * 1.15) * 0.92 * Math.exp(-(k - 26) / 17); // S-wave
  return { value: quiet + amplitude, energy: Math.abs(amplitude), k };
}

function drawSeismo({ paint, cols, rows, t, ink }: Scene) {
  const speed = 18; // samples per second
  const pen = cols - 9;
  const mid = Math.round(rows * 0.58);
  const scale = rows * 0.42;
  const now = Math.floor(t * speed);

  // Paper: horizontal rules and minute ticks that scroll with the trace.
  for (let g = mid - 12; g <= mid + 12; g += 6) {
    for (let x = 0; x < pen; x += 3) paint(x, g, 1, 1, `${ink}16`);
  }
  for (let x = 0; x < pen; x++) {
    if ((now - (pen - x)) % 20 === 0) paint(x, rows - 3, 1, 2, `${ink}30`);
  }

  // The trace up to the pen, oldest on the left.
  let previous = mid;
  let latest = { value: 0, energy: 0, k: 0 };
  for (let x = 0; x <= pen; x++) {
    const sample = seismicSample(now - (pen - x));
    const value = Math.round(mid - sample.value * scale);
    const from = Math.min(previous, value);
    const to = Math.max(previous, value);
    const heat =
      sample.energy > 0.45
        ? HOT[2]
        : sample.energy > 0.18
          ? HOT[1]
          : sample.energy > 0.06
            ? HOT[0]
            : `${ink}99`;
    paint(x, from, 1, Math.max(1, to - from + 1), heat);
    previous = value;
    latest = sample;
  }

  // The pen: a stylus head on an arm.
  const penY = previous;
  paint(pen + 1, penY, 3, 1, ink);
  paint(pen + 4, penY - 1, 1, 3, ink);
  paint(pen + 5, Math.min(penY, mid), 1, Math.abs(penY - mid) + 1, `${ink}55`);
  paint(pen + 5, mid, 4, 1, `${ink}55`);

  // Epicentre marker with rings during a quake.
  const ex = cols - 6;
  const ey = 5;
  paint(ex - 1, ey - 1, 3, 3, latest.energy > 0.06 ? HOT[2] : `${ink}66`);
  if (latest.k >= 8 && latest.k < 90) {
    const age = (latest.k - 8) / speed; // seconds since the first arrival
    for (let ring = 0; ring < 3; ring++) {
      const radius = (age * 9 + ring * 4) % 14;
      if (radius < 2) continue;
      const fade = 1 - radius / 14;
      const steps = Math.round(radius * 5);
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const px = Math.round(ex + Math.cos(angle) * radius);
        const py = Math.round(ey + Math.sin(angle) * radius * 0.7);
        if (py < 0 || px >= cols) continue;
        if (bayer(px, py) < fade) paint(px, py, 1, 1, `${HOT[1]}${a(fade)}`);
      }
    }
  }
}

// Mako: rough text drifts into the shark's mouth, it chews, and the tidy version types out in
// its fin-topped popup. The googly eyes follow whatever is moving. Loops every 9 seconds.
const HEAD = 28; // the face is drawn on a 28x28 grid, after the app icon
const ROUGH = [
  { y: 0, x: 1, words: [5, 3, 7, 4], wobble: [0, 1, 0, -1] },
  { y: 5, x: 0, words: [3, 6, 4, 5], wobble: [1, 0, -1, 1] },
];
const WORDS = ROUGH.flatMap((line) => {
  let x = line.x;
  return line.words.map((width, i) => {
    const word = { x, y: 3 + line.y + line.wobble[i], width };
    x += width + 2;
    return word;
  });
});
const BUBBLES = Array.from({ length: 9 }, mulberry32(17));

function drawFace(
  paint: Paint,
  ox: number,
  oy: number,
  jaw: number, // 0 shut, 1 wide open
  look: [number, number],
  blink: boolean,
) {
  const inBody = (x: number, y: number) => {
    const dx = Math.max(0, Math.abs(x - 13.5) - 6.5);
    const dy = Math.max(0, Math.abs(y - 13.5) - 6.5);
    return dx * dx + dy * dy < 7.4 ** 2;
  };
  const curve = (x: number) => ((x - 13.5) / 13.5) ** 2;
  for (let y = 0; y < HEAD; y++) {
    for (let x = 0; x < HEAD; x++) {
      if (!inBody(x, y)) continue;
      const belly = y > 13.5 + curve(x) * 4.8;
      const shade = y / HEAD + (bayer(x, y) - 0.5) * 0.16;
      let color = belly
        ? shade > 0.88
          ? "#b9c8e8"
          : "#eef3fd"
        : shade < 0.2
          ? "#6ba0ff"
          : shade < 0.45
            ? "#4a86f2"
            : "#2f63d4";
      // Mouth: a grin that drops open. A dark outline all round keeps the teeth off the chin.
      const lip = Math.round(16 + curve(x) * 1.6);
      const across = 1 - ((x - 13.5) / 11.8) ** 2;
      if (across > 0) {
        const floor = Math.round(lip + (3 + jaw * 6.5) * Math.sqrt(across));
        if (y >= lip && y <= floor) {
          color = "#080c18";
          const upper = y - lip; // 0 on the top outline
          const lower = floor - y; // 0 on the bottom outline
          const room = floor - lip;
          if (upper > 0 && lower > 0) {
            const slot = (x + 2) % 4; // teeth are 3 wide with a 1px gap
            const tip = slot === 1;
            if (room > 5 && Math.abs(x - 13.5) < 5 && lower < 4)
              color = "#f27463";
            if (slot < 3 && upper <= (tip ? 3 : 2) && upper < room - 1)
              color = "#ffffff";
            const fang = Math.min(Math.abs(x - 6), Math.abs(x - 21));
            if (room > 5 && fang < 2 && lower <= 3 - fang) color = "#ffffff";
          }
        }
      }
      paint(ox + x, oy + y, 1, 1, color);
    }
  }
  // Gills and nostrils.
  [0, 2].forEach((dx) => {
    paint(ox + 1 + dx, oy + 13, 1, 3, "#142a63");
    paint(ox + 26 - dx, oy + 13, 1, 3, "#142a63");
  });
  paint(ox + 12, oy + 15, 1, 1, "#4a5364");
  paint(ox + 15, oy + 15, 1, 1, "#4a5364");
  // Mismatched eyes. Pupils sit on whole pixels, offset toward what it is watching.
  const eyes = [
    { x: 8, y: 9, r: 3.6, size: 3 },
    { x: 18, y: 8, r: 4.6, size: 5 },
  ];
  eyes.forEach((eye) => {
    const half = (eye.size - 1) / 2;
    const travel = eye.r - half - 0.6;
    const px = Math.round(eye.x + look[0] * travel);
    const py = Math.round(eye.y + look[1] * travel);
    const reach = Math.floor(eye.r);
    for (let y = eye.y - reach; y <= eye.y + reach; y++) {
      for (let x = eye.x - reach; x <= eye.x + reach; x++) {
        if (Math.hypot(x - eye.x, y - eye.y) > eye.r) continue;
        const dx = Math.abs(x - px);
        const dy = Math.abs(y - py);
        const corner = eye.size > 3 && dx === half && dy === half;
        let color = "#ffffff";
        if (blink) color = y === eye.y ? "#0b1020" : "#4a86f2";
        else if (dx <= half && dy <= half && !corner) color = "#0b1020";
        paint(ox + x, oy + y, 1, 1, color);
      }
    }
    // Glint, top right of the pupil.
    if (!blink) paint(ox + px + 1, oy + py - 1, 1, 1, "#ffffff");
  });
  // Eyebrows: one low, one raised.
  paint(ox + 5, oy + 3, 4, 1, "#0b1020");
  paint(ox + 9, oy + 4, 2, 1, "#0b1020");
  paint(ox + 16, oy + 1, 5, 1, "#0b1020");
  paint(ox + 21, oy + 2, 1, 1, "#0b1020");
}

function drawShark({ paint, cols, rows, t, ink }: Scene) {
  const s = t % 9;
  const o = clamp(s / 0.4) * (s > 8.4 ? 1 - (s - 8.4) / 0.6 : 1);
  const ox = cols - HEAD - 1;
  const oy =
    Math.round((rows - HEAD) / 2) + Math.round(Math.sin(t * 1.6) * 0.9);
  const mouth: [number, number] = [ox + 11, oy + 20];

  // Bubbles drifting up behind everything.
  BUBBLES.forEach((seed, i) => {
    const x = Math.floor(seed * cols + Math.sin(t + i) * 1.2);
    const y = rows - Math.floor((t * (3 + seed * 4) + i * 11) % (rows + 4));
    paint(x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, `${ink}30`);
  });

  // Rough text, eaten word by word.
  let jaw = 0.12;
  let look: [number, number] = [-0.8, -0.3];
  const flying: [number, number, number][] = [];
  WORDS.forEach((word, i) => {
    const leaves = 1.4 + i * 0.27;
    const flight = clamp((s - leaves) / 0.55);
    if (flight >= 1) return;
    const typed = clamp((s - 0.2 - i * 0.09) / 0.15);
    if (flight <= 0) {
      paint(
        word.x,
        word.y,
        Math.round(word.width * typed),
        2,
        `${DOWN}${a(0.9 * o)}`,
      );
      return;
    }
    const ease = flight * flight;
    flying.push([
      Math.round(word.x + (mouth[0] - word.x) * ease),
      Math.round(
        word.y + (mouth[1] - word.y) * ease - Math.sin(flight * Math.PI) * 3,
      ),
      Math.max(1, Math.round(word.width * (1 - ease * 0.6))),
    ]);
  });
  if (s > 1.3 && s < 4) {
    // Snaps once per word.
    jaw = 0.35 + 0.65 * Math.abs(Math.cos(((s - 1.4) / 0.27) * Math.PI * 0.5));
    look = [-0.9, 0.2 + Math.sin(s * 6) * 0.3];
  } else if (s >= 4 && s < 4.9) {
    // Chewing, eyes rolling.
    jaw = Math.floor(s * 9) % 2 ? 0.05 : 0.25;
    look = [Math.cos(s * 11) * 0.8, Math.sin(s * 11) * 0.8];
  }

  // The popup, with its dorsal fin, and the tidy lines typing out.
  const boxW = Math.min(30, ox - 3);
  const boxY = 17;
  const boxH = rows - boxY - 3;
  const rise = Math.round((1 - clamp((s - 4.7) / 0.25)) * 4);
  if (s > 4.7) {
    const y = boxY + rise;
    paint(4, y - 3, 1, 1, `#5b93f7${a(o)}`);
    paint(4, y - 2, 2, 1, `#5b93f7${a(o)}`);
    paint(4, y - 1, 4, 1, `#5b93f7${a(o)}`);
    paint(0, y, boxW, 4, `#3f78ea${a(o)}`);
    paint(0, y + 4, boxW, boxH - 4, `#081024${a(0.85 * o)}`);
    paint(2, y + 1, Math.round(boxW * 0.45), 1, `#eaf1ff${a(0.85 * o)}`);
    const widths = [boxW - 5, boxW - 9, boxW - 6, Math.round(boxW * 0.4)];
    const typed = clamp((s - 5) / 1.6) * widths.length;
    widths.forEach((width, i) => {
      const lineY = y + 7 + i * 4;
      if (lineY > y + boxH - 3) return;
      const shown = Math.round(width * clamp(typed - i));
      if (shown > 0) paint(2, lineY, shown, 1, `${ink}${a(0.95 * o)}`);
      if (typed > i && typed < i + 1) {
        paint(3 + shown, lineY - 1, 1, 3, `${ink}${a(o)}`);
        look = [-0.9 + (shown / width) * 0.4, 0.2 + i * 0.2];
      }
    });
    if (s > 6.8) {
      const pop = s < 6.95 ? 1 : 0;
      [2, 3, 4, 3, 2, 1, 0].forEach((dy, dx) =>
        paint(boxW - 9 + dx, y + boxH - 7 + dy - pop, 1, 2, `${UP}${a(o)}`),
      );
      jaw = 0.75; // big grin
      look = [-0.3, 0.1];
    }
  }

  const blink = (s > 7.6 && s < 7.75) || (s > 0.7 && s < 0.82);
  drawFace(paint, ox, oy, jaw, look, blink);
  flying.forEach(([x, y, width]) => paint(x, y, width, 2, DOWN));
}

// Covey: a tiny MacBook plays a song in its notch. The pointer opens the player and drags the bar,
// a timer runs in its own bubble, a file goes to AirDrop, headphones connect, and a small bird drops
// out to announce an update. The big bird, made of sound bars, dances along. Loops every 19 seconds.
const BIRD_W = 24;
// Head first, facing the laptop. Each bar runs from `low` to `high`, counted up from the feet.
const BARS = [
  { low: 4, high: 23 },
  { low: 0, high: 18 },
  { low: 0, high: 15 },
  { low: 2, high: 13 },
  { low: 6, high: 12 },
];
const NOTE = ["010", "011", "010", "110", "110"];
const POINTER = ["1000", "1100", "1110", "1111", "1100", "0010"];
const HEADPHONES = ["01110", "10001", "11011", "11011"];
const CHECK = ["00001", "00010", "10100", "01000"];
const STAR = ["00100", "11111", "01110", "01010"];
const SMALL_STAR = ["010", "111", "010"];
const LAPTOP = ["01110", "01010", "11111"]; // where the sound plays
const TRAY = ["10001", "11011", "11111"];
const AIRDROP = ["01110", "10001", "00100", "01110"];
const TIMER = "#ff9f0a";

function sprite(
  paint: Paint,
  rows: string[],
  x: number,
  y: number,
  color: string,
) {
  rows.forEach((row, dy) =>
    [...row].forEach((on, dx) => {
      if (on === "1") paint(x + dx, y + dy, 1, 1, color);
    }),
  );
}

function drawBird(
  paint: Paint,
  ox: number,
  feet: number,
  t: number,
  dance: number, // 0 resting, 1 dancing
  blink: boolean,
) {
  const beat = Math.floor(t * 8); // the bars step together, like the app's own
  const bob = dance > 0.5 && beat % 4 < 2 ? 1 : 0;
  BARS.forEach((bar, i) => {
    const sway = Math.round(Math.sin(beat * 0.9 + i * 1.7) * 1.6 * dance);
    const high = bar.high + (i === 0 ? bob : sway);
    const low = Math.max(0, bar.low - (i === 0 ? -bob : sway));
    const x = ox + 4 + i * 4;
    for (let y = low; y <= high; y++) {
      for (let dx = 0; dx < 3; dx++) {
        if (dx !== 1 && (y === low || y === high)) continue; // rounded ends
        // Ice blue at the head, deeper blue toward the tail and feet.
        const shade =
          i * 0.15 + (1 - y / 23) * 0.42 + (bayer(x + dx, y) - 0.5) * 0.16;
        paint(
          x + dx,
          feet - y,
          1,
          1,
          shade < 0.2
            ? "#e4f7ff"
            : shade < 0.48
              ? "#b5e8fc"
              : shade < 0.76
                ? "#5bb0f7"
                : "#3799f9",
        );
      }
    }
  });
  const top = feet - BARS[0].high - bob;
  // Eye, on the beak side of the head.
  if (blink) paint(ox + 4, top + 4, 2, 1, "#1a6ed0");
  else paint(ox + 4, top + 3, 2, 2, "#06153f");
  // Beak: a rounded wedge pointing at the music.
  paint(ox + 2, top + 3, 1, 4, "#ffd9a8");
  paint(ox + 1, top + 4, 1, 3, "#ffd9a8");
  paint(ox, top + 5, 1, 1, "#ffb38a");
  paint(ox + 1, top + 6, 2, 1, "#ffb38a");
  // Topknot: a teardrop on a stem, tipping forward on the beat.
  const tip = bob ? 0 : 1;
  paint(ox + 5, top - 2, 1, 1, "#e4f7ff");
  paint(ox + 3 + tip, top - 4, 2, 2, "#e4f7ff");
  paint(ox + 2 + tip, top - 6, 2, 3, "#e4f7ff");
  paint(ox + 1 + tip, top - 5, 1, 2, "#b5e8fc");
}

function drawEqualizer(
  paint: Paint,
  t: number,
  x: number,
  bottom: number,
  height: number,
) {
  const beat = Math.floor(t * 8);
  for (let i = 0; i < 3; i++) {
    const h =
      1 + Math.round(((Math.sin(beat * 0.9 + i * 2) + 1) / 2) * (height - 1));
    paint(x + i * 2, bottom - h + 1, 1, h, "#b5e8fc");
  }
}

// Notes drifting up off the bird's back while it dances.
function drawNotes(
  paint: Paint,
  birdX: number,
  feet: number,
  t: number,
  dance: number,
  ink: string,
) {
  if (dance <= 0) return;
  [0, 1, 2].forEach((i) => {
    const life = ((t + i * 0.9) % 2.7) / 2.7;
    const x = birdX + 10 + i * 4 + Math.round(Math.sin(life * 7 + i) * 1.2);
    const y = Math.round(feet - 18 - life * 17);
    const fade = Math.min(1, life * 5) * (1 - life) * dance;
    sprite(paint, NOTE, x, y, `${ink}${a(fade)}`);
  });
}

// The timer's own bubble: a ring and the time left.
function drawTimer(paint: Paint, x: number, y: number) {
  paint(x + 1, y, 6, 5, "#000000");
  paint(x, y + 1, 8, 3, "#000000");
  paint(x + 1, y + 1, 3, 3, TIMER);
  paint(x + 2, y + 2, 1, 1, "#000000");
  paint(x + 5, y + 2, 2, 1, TIMER);
}

// The bird that announces an update: it hangs upside down out of the notch, looks at you,
// then turns to point at the version and the Get button.
function drawPeek(
  paint: Paint,
  x: number,
  notch: number, // first row under the notch
  drop: number, // rows the head has come down
  right: boolean, // pointing at the label
  blink: boolean,
) {
  const part = (px: number, y: number, w: number, h: number, color: string) => {
    const top = Math.max(y, notch); // the rest is still inside the notch
    if (y + h > top) paint(px, top, w, y + h - top, color);
  };
  const head = notch + drop;
  part(x, notch, 5, drop - 1, "#f3faff");
  part(x + 4, notch, 1, drop - 1, "#a8c6de");
  part(x + 1, head - 1, 3, 1, "#d3e6f4");
  part(right ? x + 1 : x + 2, head - 5, 2, blink ? 1 : 2, "#06153f");
  // Beak, then the feather under the head.
  const side = right ? x + 5 : x - 1;
  const way = right ? 1 : -1;
  part(side, head - 5, 1, 3, "#e79a52");
  part(side + way, head - 5, 1, 2, "#e79a52");
  part(side + way * 2, head - 4, 1, 1, "#c97a38");
  part(x + 2, head + 1, 1, 1, "#f3faff");
  part(right ? x + 2 : x + 1, head + 2, 2, 1, "#f3faff");
  part(right ? x + 2 : x, head + 3, 3, 2, "#f3faff");
}

const SCREEN = "#e4f2ff"; // text inside the player, which is dark on every card

function drawCovey({ paint, cols, rows, t, ink, light }: Scene) {
  const birdPaint = light ? relight(paint, LIGHT_BIRD) : paint;
  const s = t % 19;
  // Eases from one value to another, starting at `from` seconds.
  const ease = (from: number, seconds = 0.4) => {
    const k = clamp((s - from) / seconds);
    return 1 - (1 - k) ** 3;
  };
  const dance = ease(1, 0.3) - ease(18.2, 0.3);
  const blink = (s > 0.5 && s < 0.65) || (s > 6.4 && s < 6.55) || s > 18.7;
  const open = ease(3.5) - ease(7.1);
  const compact = ease(1.2) - ease(18);
  const timer = s > 7.7 && s < 13.9;
  const drop = ease(9.3) - ease(11.2); // the two places for a file
  const alert = ease(11.9) - ease(13.5); // headphones connected
  const peek = ease(14.2, 0.6) - ease(17.2, 0.5); // the update bird

  // Phones have no room for the laptop. There the app's floating pill, which it shows on screens
  // without a notch, plays the same story above the bird.
  if (cols < 45) {
    const tallest = clamp(rows - 34, 5, 12);
    const w = Math.round(12 + compact * 6 + open * (cols - 18));
    const h = Math.round(5 + open * (tallest - 5));
    const x = Math.round((cols - w) / 2);
    const fill = "#123a80";
    paint(x + 1, 0, w - 2, h, fill);
    paint(x, 1, w, h - 2, fill);
    if (alert > 0.7) {
      sprite(paint, HEADPHONES, x + 3, 0, SCREEN);
      sprite(paint, CHECK, x + w - 8, 0, UP);
    } else if (compact > 0.8) {
      paint(x + 2, 1, 3, 3, "#d9653b");
      paint(x + 3, 1, 1, 1, "#ffd9a8");
      drawEqualizer(paint, t, x + w - 7, 3, 3);
      if (open > 0.85) paint(x + 7, 2, w - 17, 1, SCREEN);
      if (open > 0.85 && tallest > 8) {
        const track = w - 4;
        const done = 0.18 + (s - 3.5) * 0.008 + ease(5.1, 1.1) * 0.5;
        paint(x + 2, tallest - 4, track, 1, `${SCREEN}50`);
        paint(x + 2, tallest - 4, Math.round(track * done), 1, "#ffffff");
        paint(x + 1 + Math.round(track * done), tallest - 5, 2, 3, "#ffffff");
      }
    }
    if (timer && x + w + 9 <= cols) drawTimer(paint, x + w + 1, 0);
    const bird = Math.round((cols - BIRD_W) / 2);
    drawNotes(paint, bird, rows - 2, t, dance, ink);
    drawBird(birdPaint, bird, rows - 2, t, dance, blink);
    return;
  }

  // The laptop: lid, a screen of ribbed blue light, and the base.
  const lidW = Math.min(cols - BIRD_W - 4, 46);
  const lidH = rows - 7;
  const lidX = cols - BIRD_W - 3 - lidW;
  const lidY = 2;
  paint(lidX + 1, lidY, lidW - 2, lidH, "#39445c");
  paint(lidX, lidY + 1, lidW, lidH - 1, "#39445c");
  const sx = lidX + 1;
  const sy = lidY + 1;
  const sw = lidW - 2;
  const sh = lidH - 2;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const rib = (x % 4) / 4;
      const glow =
        1 - Math.hypot((x - sw * 0.6) / (sw * 0.62), (y - sh * 0.75) / sh);
      const light = glow - rib * 0.42 + (bayer(x, y) - 0.5) * 0.22;
      paint(
        sx + x,
        sy + y,
        1,
        1,
        light > 0.62
          ? "#90d3fc"
          : light > 0.4
            ? "#3799f9"
            : light > 0.18
              ? "#1a6ed0"
              : light > 0
                ? "#0e3b83"
                : "#06153f",
      );
    }
  }
  const baseY = lidY + lidH;
  paint(lidX - 2, baseY, lidW + 4, 2, "#8b98b3");
  paint(lidX - 1, baseY + 2, lidW + 2, 1, "#4a5670");
  paint(lidX + Math.round(lidW / 2) - 3, baseY, 6, 1, "#5d6a86");

  // The notch: small, wider with music, open under the pointer or a file, then headphones.
  const narrow = sw < 40; // leaves room for the timer's bubble
  const grow = narrow ? 3 : 5;
  const half = Math.round(
    4 +
      compact * grow +
      (narrow ? 0 : alert) +
      (open + drop) * (sw / 2 - 7 - grow),
  );
  const tall = Math.round(
    3 +
      compact * 2 +
      open * (Math.min(sh - 3, 18) - 5) +
      drop * (Math.min(sh - 3, 14) - 5),
  );
  const mid = sx + Math.round(sw / 2);
  const left = mid - half;
  const right = mid + half; // one past the last column
  paint(left, sy - 1, half * 2, tall, "#000000");
  paint(left + 1, sy - 1 + tall, half * 2 - 2, 1, "#000000");

  if (open > 0.85) {
    // Cover, title and artist, progress bar, buttons.
    const x = left + 2;
    const y = sy + 2;
    paint(x, y, 6, 6, "#d9653b");
    paint(x + 3, y + 1, 2, 2, "#ffd9a8");
    paint(x, y + 4, 6, 2, "#8e3524");
    const star = right - (narrow ? 11 : 13);
    const title = Math.min(11, star - x - 9);
    paint(x + 8, y + 1, title, 1, SCREEN);
    paint(x + 8, y + 3, Math.min(6, title - 1), 1, `${SCREEN}80`);
    sprite(paint, narrow ? SMALL_STAR : STAR, star, y + 1, `${SCREEN}cc`);
    drawEqualizer(paint, t, right - 7, y + 4, 4);
    const track = half * 2 - 4;
    const dragged = ease(5.1, 1.1);
    const done = 0.18 + (s - 3.5) * 0.008 + dragged * 0.5;
    paint(x, y + 8, track, 1, `${SCREEN}40`);
    paint(x, y + 8, Math.round(track * done), 1, "#ffffff");
    const controls = y + 11;
    if (controls + 2 < sy - 1 + tall) {
      paint(mid - 1, controls, 1, 3, "#ffffff"); // pause
      paint(mid + 1, controls, 1, 3, "#ffffff");
      [1, -1].forEach((way) => {
        const cx = mid + way * (narrow ? 4 : 7);
        paint(cx, controls, 1, 3, `${SCREEN}cc`);
        paint(cx + way, controls + 1, 1, 1, `${SCREEN}cc`);
      });
      sprite(paint, LAPTOP, right - 7, controls, `${SCREEN}cc`);
    }
  } else if (drop > 0.85) {
    // Hold on the left, AirDrop on the right, lit once the file is over it.
    const w = half - 3;
    const h = tall - 5;
    const over = s > 10.1;
    [left + 2, mid + 1].forEach((x, i) => {
      const lit = i === 1 && over;
      const line = lit ? SCREEN : `${SCREEN}70`;
      if (lit) paint(x, sy + 2, w, h, "#2b3a55");
      for (let d = 0; d < w; d++) {
        if (d % 3 === 2) continue; // dashed
        paint(x + d, sy + 2, 1, 1, line);
        paint(x + d, sy + 1 + h, 1, 1, line);
      }
      for (let d = 0; d < h; d++) {
        if (d % 3 === 2) continue;
        paint(x, sy + 2 + d, 1, 1, line);
        paint(x + w - 1, sy + 2 + d, 1, 1, line);
      }
      const icon = i ? AIRDROP : TRAY;
      sprite(
        paint,
        icon,
        x + Math.round((w - 5) / 2),
        sy + 2 + Math.round((h - icon.length) / 2),
        i ? "#90d3fc" : `${SCREEN}cc`,
      );
    });
  } else if (alert > 0.7) {
    sprite(paint, HEADPHONES, left + 2, sy - 1, SCREEN);
    sprite(paint, CHECK, right - 6, sy - 1, UP);
  } else if (compact > 0.8 && open < 0.1 && drop < 0.1) {
    paint(left + 2, sy, 3, 3, "#d9653b");
    paint(left + 3, sy, 1, 1, "#ffd9a8");
    drawEqualizer(paint, t, right - 7, sy + 2, 3);
  }

  if (timer && open + drop < 0.1 && right + 9 <= sx + sw)
    drawTimer(paint, right + 1, sy - 1);

  if (peek > 0) {
    const notch = sy + tall;
    // Starts 5 rows up, so the feather slides out of the notch too.
    const drop = Math.round((Math.min(15, sh - tall - 7) + 5) * peek) - 5;
    const x = mid - 9;
    const right = s > 15.4;
    drawPeek(paint, x, notch, drop, right, s > 15 && s < 15.15);
    if (s > 15.8 && s < 17.2) {
      const y = notch + drop - 7;
      paint(mid + 1, y + 1, 14, 5, "#000000");
      paint(mid + 2, y, 12, 7, "#000000");
      paint(mid + 3, y + 3, 4, 1, SCREEN);
      paint(mid + 8, y + 2, 5, 3, "#2a6fe8");
      paint(mid + 9, y + 3, 3, 1, "#ffffff");
    }
  }

  // The pointer brings a file up to AirDrop and lets go.
  if (s > 8.3 && s < 11.9) {
    const go = ease(8.5, 1.7);
    const leave = ease(11.1, 0.8);
    const fromX = sx + sw - 9;
    const fromY = sy + sh - 7;
    const k = go - leave;
    const x = Math.round(fromX + (mid + sw / 4 - 3 - fromX) * k);
    const y = Math.round(fromY + (sy + 10 - fromY) * k);
    if (s < 10.9) {
      paint(x - 5, y - 3, 8, 6, "#ffffff");
      paint(x - 4, y - 2, 6, 4, "#1a6ed0");
      paint(x - 3, y, 4, 2, "#90d3fc");
    }
    sprite(paint, POINTER, x + 1, y + 1, "#010412");
    sprite(paint, POINTER, x, y, "#ffffff");
  }

  // The pointer comes up to the notch, drags the bar, and leaves.
  if (s > 2.6 && s < 7.8) {
    const enter = ease(2.6, 0.8);
    const toBar = ease(4.5, 0.5);
    const drag = ease(5.1, 1.1);
    const leave = ease(6.9, 0.8);
    const grip = left + 2 + (half * 2 - 4) * (0.2 + drag * 0.5);
    const rest: [number, number] = [sx + sw - 5, sy + sh - 5];
    let px = rest[0] + (mid + 3 - rest[0]) * enter;
    let py = rest[1] + (sy + 1 - rest[1]) * enter;
    px += (grip - px) * toBar;
    py += (sy + 10 - py) * toBar;
    px += (rest[0] - px) * leave;
    py += (rest[1] - py) * leave;
    const at: [number, number] = [Math.round(px), Math.round(py)];
    sprite(paint, POINTER, at[0] + 1, at[1] + 1, "#010412");
    sprite(paint, POINTER, at[0], at[1], "#ffffff");
  }

  // The bird, and the notes it hums.
  const feet = baseY + 2;
  const birdX = cols - BIRD_W;
  drawNotes(paint, birdX, feet, t, dance, ink);
  drawBird(birdPaint, birdX, feet, t, dance, blink);
}

// medphi: an orange plate slides across an MRI scanner and takes its cover off, then the parts in the
// list light up one by one with their layer in the machine. Loops every 11 seconds.
const PLATE = "#e2602b";
const SCANNER_R = 16; // outer radius of the cover
// Layers from the outside in: [outer radius, color, lit color].
const LAYERS: [number, string, string][] = [
  [14.6, "#b5622f", "#ff9a5c"], // magnet coils
  [12.4, "#5d92b8", "#a5dcff"], // liquid helium
  [10.4, "#2f7a68", "#6fe0c0"], // gradient coils
  [8.6, "#c9a878", "#ffe6b8"], // body coil
];
const BORE = 7;

function drawScanner({ paint, cols, rows, t, ink }: Scene) {
  const s = t % 11;
  const cx = cols - SCANNER_R - 2;
  const floor = rows - 4;
  const cy = floor - SCANNER_R - 2;
  const left = cx - SCANNER_R - 4;
  const right = cx + SCANNER_R + 2;

  // The floor, with a mark every metre.
  paint(0, floor, cols, 1, `${ink}55`);
  for (let x = 4; x < cols; x += 9) paint(x, floor + 1, 1, 2, `${ink}55`);

  // Everything left of the plate is open. It slides across, waits, then slides back.
  const glide = (from: number) => {
    const p = clamp((s - from) / 1.5);
    return p * p * (3 - 2 * p);
  };
  const open = glide(0.8) - glide(9);
  const edge = Math.round(left + (right - left) * open);
  const active = s > 2.6 && s < 9 ? Math.floor((s - 2.6) / 1.6) : -1;

  for (let dy = -SCANNER_R; dy <= SCANNER_R + 1; dy++) {
    for (let dx = -SCANNER_R; dx <= SCANNER_R; dx++) {
      const r = Math.hypot(dx, dy);
      const foot = dy > 6 && Math.abs(dx) <= 13;
      if (r < BORE || (r > SCANNER_R + 0.3 && !foot)) continue;
      const x = cx + dx;
      const y = cy + dy;
      let color: string;
      if (x < edge && r <= LAYERS[0][0]) {
        let i = LAYERS.length - 1;
        while (r > LAYERS[i][0]) i--;
        const [, base, lit] = LAYERS[i];
        color = active === i ? lit : base;
        // Gaps between the magnet's coil blocks.
        const turn = ((Math.atan2(dy, dx) / Math.PI + 1) * 8) % 1;
        if (i === 0 && turn < 0.22) color = "#4a2f22";
        // Everything else steps back while one part is lit.
        else if (active >= 0 && active < LAYERS.length && active !== i)
          color += "a6";
      } else {
        const shade =
          (dx + dy) / (SCANNER_R * 2.6) + 0.42 + (bayer(x, y) - 0.5) * 0.3;
        color =
          r < BORE + 1.2
            ? PLATE
            : shade < 0.36
              ? "#f4f1ec"
              : shade < 0.72
                ? "#dcd7d0"
                : "#b9b2a9";
      }
      paint(x, y, 1, 1, color);
    }
  }

  // The bore, and the patient table standing in front of it.
  for (let dy = -BORE; dy <= BORE; dy++)
    for (let dx = -BORE; dx <= BORE; dx++)
      if (Math.hypot(dx, dy) < BORE)
        paint(cx + dx, cy + dy, 1, 1, dy < -2 ? "#2b2623" : "#171412");
  paint(cx - 5, cy + 3, 11, 1, "#8fa3ad");
  paint(cx - 5, cy + 4, 11, 2, "#f4f1ec");
  paint(cx - 3, cy + 6, 7, floor - cy - 8, "#dcd7d0");
  for (let y = cy + 8; y < floor - 2; y += 2) paint(cx - 3, y, 7, 1, "#b9b2a9");
  paint(cx - 5, floor - 2, 11, 2, "#f4f1ec");

  // The plate itself: a sheet of orange glass with a bright leading edge.
  if (open > 0 && open < 1) {
    const top = cy - SCANNER_R - 3;
    paint(edge - 5, top, 5, floor - top, `${PLATE}66`);
    paint(edge, top, 1, floor - top, PLATE);
  }

  // The parts list, one row per layer.
  const width = Math.min(20, left - 3);
  const lengths = [11, 8, 12, 7];
  LAYERS.forEach(([, base, lit], i) => {
    const shown = clamp((s - 1.7 - i * 0.18) / 0.3) * (1 - clamp((s - 9) / 0.5));
    if (shown <= 0 || width < 10) return;
    const y = cy - 15 + i * 8;
    const on = active === i;
    paint(0, y, width, 6, `${on ? PLATE : ink}${a((on ? 1 : 0.13) * shown)}`);
    paint(2, y + 2, 2, 2, `${on ? lit : base}${a(shown)}`);
    paint(
      6,
      y + 2,
      Math.min(lengths[i], width - 8),
      2,
      `${on ? "#ffffff" : ink}${a((on ? 1 : 0.6) * shown)}`,
    );
    if (!on) return;
    // A line from the lit row to its layer.
    const target = Math.round(cx - LAYERS[i][0] + 1);
    paint(width, y + 2, 3, 1, PLATE);
    const top = Math.min(y + 2, cy);
    paint(width + 2, top, 1, Math.abs(y + 2 - cy) + 1, PLATE);
    paint(width + 2, cy, target - width - 2, 1, PLATE);
  });
}

// Ming: friends pop up at the table, cards are dealt, everyone plays one and they win together. Then
// it's Werewolf: night falls, the friends sleep, and the host turns out to be the wolf. By morning he
// looks innocent again. Loops every 12.6 seconds.
// Cats are drawn as their left half plus the middle column, then mirrored.
const HOST = [
  ".KK...........",
  ".KKK..........",
  ".KPKK.........",
  ".KPPKK........",
  ".KPPPKKKKKKKWW",
  ".KKKKKKKKKKKWW",
  ".KKKKKKKKKKKWW",
  ".KKYYYYYYYKKWW",
  ".KKYYYYYYYKKWW",
  ".KKKYYYYYKKWWW",
  ".KKKKYYYKKKWWW",
  ".KKKKKKKKKWWPP",
  ".KKKKKKKWWWWWP",
  ".KKKKKKWWWWWWK",
  ".KKKKKKWWWWWWK",
  ".KKKKKKWWWKKKK",
  "..KKKKKWWWWWWW",
  "..KKKKKKWWWWWW",
  "...KKKKKKKKKKK",
  "..KKKKKKKKKKWW",
  ".KKKKKKKKKKKWW",
  "KKKKKKKKKKKKWW",
  "KKKKKKKKKKKKWW",
  "KKKKKKKKKKKKWW",
];
const HOST_W = 27;
const FRIEND = [
  "BB.....",
  "BIB....",
  "BIIBBBS",
  "BBBBBBS",
  "BEEEBMM",
  "BEEEBMM",
  "BBBMMMN",
  "BBMMMMK",
  "BBMMKKM",
  ".BBMMMM",
  "..BBBBB",
  ".BBBBBB",
  "BBBBBBB",
  "BBBBBBB",
];
const GINGER: Swap = { B: "#e27b2c", I: "#f6c79c", S: "#fbe2c0", M: "#fbe2c0", E: "#bcd468", N: "#b8412c", K: "#1b1a1e" };
const SIAMESE: Swap = { B: "#eadabb", I: "#7a594b", S: "#5b4036", M: "#4b342c", E: "#8cc9e8", N: "#1b1a1e", K: "#eadabb" };
const NIGHT = "#15132b";

function mix(from: string, to: string, k: number) {
  const channel = (at: number) => {
    const [start, end] = [from, to].map((hex) => parseInt(hex.slice(at, at + 2), 16));
    return Math.round(start + (end - start) * k).toString(16).padStart(2, "0");
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

// Paints a mirrored cat, inside a white edge like a sticker.
function drawCat(paint: Paint, half: string[], x: number, y: number, colors: Swap, edge: string) {
  const full = half.map((row) => row + [...row.slice(0, -1)].reverse().join(""));
  const runs = full.map((row) => [...row.matchAll(/[^.]+/g)].map((run) => [run.index, run[0].length]));
  runs.forEach((row, dy) =>
    row.forEach(([from, width]) => {
      paint(x + from - 1, y + dy, width + 2, 1, edge);
      paint(x + from, y + dy - 1, width, 1, edge);
    }),
  );
  full.forEach((row, dy) => {
    for (const run of row.matchAll(/([^.])\1*/g)) paint(x + run.index, y + dy, run[0].length, 1, colors[run[0][0]]);
  });
}

function drawMing({ paint, cols, rows, t, ink, light }: Scene) {
  const s = t % 12.6;
  const ramp = (from: number, length: number) => {
    const k = clamp((s - from) / length);
    return k * k * (3 - 2 * k);
  };
  const leave = ramp(11.7, 0.6);
  const night = ramp(7, 0.6) - ramp(10.2, 0.6);
  const dim = (color: string, most = 0.62) => mix(color, NIGHT, night * most);
  const white = dim("#fffdf8", 0.6);
  const black = dim("#1b1a1e", 0.6);
  const red = dim("#d63d27", 0.6);
  const table = rows - 9;
  const hostX = cols - HOST_W - 1;
  const cheer = s > 5.7 && s < 6.9;
  const hop = (offset: number) => (cheer ? Math.round(Math.abs(Math.sin((s - 5.7) * 5.2 + offset)) * 2) : 0);

  // The moon comes up over the friends, with a few stars.
  if (night > 0) {
    const moonX = hostX - 9;
    const moonY = Math.round(5 + (1 - night) * 16);
    const glow = light ? "#e0a11f" : "#f3e3b3";
    for (let dy = -4; dy <= 4; dy++) {
      const half = Math.round(Math.sqrt(19 - dy * dy));
      paint(moonX - half, moonY + dy, half * 2 + 1, 1, `${glow}${a(night)}`);
    }
    paint(moonX - 2, moonY - 2, 2, 2, `${light ? "#c4860f" : "#d8c48c"}${a(night)}`);
    paint(moonX + 1, moonY + 1, 1, 1, `${light ? "#c4860f" : "#d8c48c"}${a(night)}`);
    [[3, 4], [11, 9], [15, 2], [hostX + 13, 3]].forEach(([x, y], i) =>
      paint(x, y, 1, 1, `${ink}${a(night * (0.45 + 0.4 * Math.sin(t * 3 + i * 2)))}`),
    );
  }

  // Friends, popping up from behind the table. They sleep through the night.
  const seats = [
    { x: 2, colors: GINGER, joins: 0.4, plays: 3.2, slot: 6 },
    { x: 18, colors: SIAMESE, joins: 0.9, plays: 3.9, slot: 13 },
  ];
  seats.forEach(({ x, colors, joins }, i) => {
    const up = ramp(joins, 0.35) - leave;
    if (up <= 0) return;
    const peek = s > joins + 0.35 && s < joins + 0.5 ? 1 : 0; // overshoots a little
    const y = table + 2 - Math.round(up * 15) - peek - hop(i * 1.2);
    const shaded = Object.fromEntries(Object.entries(colors).map(([key, color]) => [key, dim(color)]));
    drawCat(paint, FRIEND, x, y, shaded, white);
    const asleep = night > 0.4 || (s + i * 0.6) % 3.4 < 0.14;
    [1, 9].forEach((eye) => {
      if (asleep || cheer) {
        paint(x + eye, y + 4, 3, 2, shaded.B);
        paint(x + eye, y + (cheer ? 4 : 5), 3, 1, black);
        if (cheer) {
          paint(x + eye, y + 5, 1, 1, black);
          paint(x + eye + 2, y + 5, 1, 1, black);
        }
      } else {
        paint(x + eye + (s > 4.5 && s < 5.6 ? 2 : 1), y + 4, 1, 2, black); // watching the host
      }
    });
    if (night > 0.7) {
      const drift = (t * 0.8 + i * 0.5) % 1;
      const zx = x + 12 + Math.round(drift * 2);
      const zy = y - Math.round(drift * 5);
      sprite(paint, ["1111", "0010", "0100", "1111"], zx, zy - 2, `${ink}${a(0.9 * (1 - drift))}`);
    }
  });

  // The host. He watches each card land, wins the round, and grins at night.
  const hostY = table - HOST.length + 1 - hop(0.6);
  const wolf = s > 7.8 && s < 10.1;
  const eyes = wolf ? "#ff4a32" : dim("#f2c230", 0.4);
  drawCat(paint, HOST, hostX, hostY, { K: black, W: white, P: dim("#e8958c"), Y: eyes }, white);
  const look = wolf
    ? Math.round(Math.sin((s - 7.8) * 2.8) * -2)
    : s > 3.2 && s < 5.7 ? -2 : s > 10.8 && s < 11.6 ? 2 : 0;
  const blink = (s > 2.9 && s < 3.03) || (s > 7.5 && s < 7.8) || (s > 10.1 && s < 10.3) || (s > 11.2 && s < 11.33);
  [3, 17].forEach((eye) => {
    if (blink || cheer) {
      paint(hostX + eye, hostY + 7, 7, 4, black);
      paint(hostX + eye + 1, hostY + (cheer ? 8 : 9), 5, 1, eyes);
      if (cheer) [0, 6].forEach((end) => paint(hostX + eye + end, hostY + 9, 1, 1, eyes));
    } else {
      paint(hostX + eye + 2 + look, hostY + 7, 3, 3, black);
    }
  });
  if (cheer || wolf) {
    // A smile: the ends of the mouth turn up.
    [9, 17].forEach((end) => paint(hostX + end, hostY + 14, 1, 1, black));
  }
  if (wolf) [10, 15].forEach((fang) => {
    paint(hostX + fang, hostY + 16, 2, 1, "#ffffff");
    paint(hostX + fang + (fang === 10 ? 0 : 1), hostY + 17, 1, 1, "#ffffff");
    paint(hostX + fang + (fang === 10 ? 2 : -1), hostY + 16, 1, 1, black);
  });

  // The table.
  paint(1, table, cols - 1, 1, black);
  paint(0, table + 1, cols, rows - table - 1, light ? red : dim("#e9b52c"));
  paint(0, table + 1, cols, 1, light ? dim("#ee6a55") : dim("#f8d467"));

  // Card backs: red checks inside a white edge.
  const back = (x: number, y: number, w: number, h: number) => {
    paint(x - 1, y, 1, h, black);
    paint(x, y, w, h, white);
    paint(x + 1, y + 1, w - 2, h - 2, red);
    for (let cy = 1; cy < h - 1; cy++) for (let cx = 1 + (cy % 2); cx < w - 1; cx += 2) paint(x + cx, y + cy, 1, 1, dim("#a82a19", 0.6));
  };
  // Played cards fly in an arc from their owner and land face up.
  const played = (startX: number, startY: number, slot: number, at: number, suit: string) => {
    const k = ramp(at, 0.4);
    const gone = ramp(10.9, 0.5);
    if (k <= 0 || gone >= 1) return;
    const endY = table + 2;
    const x = Math.round(startX + (slot - startX) * k);
    const y = Math.round(startY + (endY - startY) * k - Math.sin(k * Math.PI) * 6 + gone * 9);
    paint(x - 1, y, 7, 6, black);
    paint(x, y - 1, 5, 8, black);
    paint(x, y, 5, 6, white);
    paint(x + 2, y + 1, 1, 4, dim(suit));
    paint(x + 1, y + 2, 3, 2, dim(suit));
  };

  // The host's hand fans out from behind his paws, and loses the card he plays.
  const dealt = (i: number) => ramp(1.5 + i * 0.16, 0.3) - leave;
  [-10, -5, 0, 5, 10].forEach((dx, i) => {
    const up = dealt(i);
    if (up <= 0 || (i === 1 && s > 5.1)) return;
    const pick = i === 1 ? Math.round(ramp(4.7, 0.3) * 3) : 0;
    back(hostX + 11 + dx, table - 6 + Math.abs(i - 2) + Math.round((1 - up) * 8) - pick, 6, 9);
  });
  [4, 17].forEach((paw) => {
    paint(hostX + paw + 1, table + 1, 5, 6, black);
    paint(hostX + paw, table + 2, 7, 4, black);
    paint(hostX + paw + 1, table + 2, 5, 4, white);
    paint(hostX + paw + 2, table + 2, 1, 2, black);
    paint(hostX + paw + 4, table + 2, 1, 2, black);
  });

  played(6, table - 4, seats[0].slot, seats[0].plays, "#4b93c6");
  played(22, table - 4, seats[1].slot, seats[1].plays, "#4b93c6");
  played(hostX + 6, table - 6, 20, 5.1, "#e0a11f");

  // They win the round together.
  if (cheer) {
    [[4, 0], [16, 0.3], [30, 0.15], [23, 0.5], [10, 0.6]].forEach(([x, delay], i) => {
      const k = clamp((s - 5.7 - delay) / 0.6);
      if (k <= 0 || k >= 1) return;
      const y = Math.round(table - 17 - (i % 3) * 3 - k * 5);
      const color = `${light ? "#d63d27" : "#f2c230"}${a(1 - k)}`;
      paint(x - 1, y, 3, 1, color);
      paint(x, y - 1, 1, 3, color);
    });
  }
}

const DRAW = {
  ming: drawMing,
  chat: drawChat,
  candles: drawCandles,
  seismo: drawSeismo,
  shark: drawShark,
  covey: drawCovey,
  scanner: drawScanner,
};

export function PixelMotif({
  motif,
  ink,
  lightInk,
  className = "",
}: {
  motif: Motif;
  ink: string;
  lightInk: string;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let cols = 0;
    let rows = 0;
    let t = { chat: 6.8, candles: 12, seismo: 12, shark: 7.2, covey: 4.6, scanner: 4.4, ming: 6.1 }[motif]; // start mid-story so a still frame reads well
    let speed = 1;
    let targetSpeed = 1;
    const paint: Paint = (x, y, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const draw = () => {
      context.clearRect(0, 0, cols, rows);
      const light = isLightTheme();
      DRAW[motif]({
        paint: light ? relight(paint, LIGHT[motif]) : paint,
        cols,
        rows,
        t,
        ink: light ? lightInk : ink,
        light,
      });
    };
    const size = () => {
      const rect = element.getBoundingClientRect();
      cols = Math.max(1, Math.round(rect.width / PIXEL));
      rows = Math.max(1, Math.round(rect.height / PIXEL));
      element.width = cols;
      element.height = rows;
      draw();
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(element);
    const stopTheme = onThemeChange(draw);
    if (prefersReducedMotion())
      return () => {
        resize.disconnect();
        stopTheme();
      };

    const card = element.closest(".feature") ?? element.parentElement;
    const enter = () => {
      targetSpeed = HOVER_SPEED;
    };
    const leave = () => {
      targetSpeed = 1;
    };
    card?.addEventListener("pointerenter", enter);
    card?.addEventListener("pointerleave", leave);

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);

    let frame = 0;
    let last = performance.now();
    let lastDraw = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      speed += (targetSpeed - speed) * 0.08;
      t += dt * speed;
      if (now - lastDraw < 1000 / FPS) return;
      lastDraw = now;
      draw();
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      stopTheme();
      card?.removeEventListener("pointerenter", enter);
      card?.removeEventListener("pointerleave", leave);
    };
  }, [motif, ink, lightInk]);

  return (
    <canvas
      aria-hidden="true"
      className={`pixelated ${className}`}
      ref={canvas}
    />
  );
}
