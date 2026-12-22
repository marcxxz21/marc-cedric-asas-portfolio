"use client";

import { useEffect, useRef } from "react";
import { bayer, prefersReducedMotion } from "./bayer";

const PIXEL = 3; // one motif pixel on screen, in CSS px
const FPS = 20; // stepped motion, like a little LCD
const HOVER_SPEED = 2.2; // the scene runs faster while the card is hovered

type Motif = "chat" | "candles" | "seismo" | "shark";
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

// StockSage: a live candle chart with a still-forming last candle, a moving average,
// a price tag on a dashed level line, and a dithered forecast cone fanning out ahead.
function makeSeries(count: number) {
  const random = mulberry32(5);
  const closes: number[] = [];
  let price = 0.5;
  for (let i = 0; i < count; i++) {
    price = clamp(
      price + (random() - 0.48) * 0.1 + Math.sin(i / 9) * 0.012,
      0.18,
      0.82,
    );
    closes.push(price);
  }
  return closes;
}
const SERIES = makeSeries(240);
const WICK = Array.from({ length: 240 }, mulberry32(9));

function drawCandles({ paint, cols, rows, t, ink }: Scene) {
  const step = 4; // pixels per candle
  const perSecond = 1.1; // new candles per second
  const chartW = Math.round(cols * 0.68);
  const coneW = cols - chartW - 9;
  const visible = Math.floor(chartW / step);
  const head = Math.floor(t * perSecond);
  const forming = t * perSecond - head; // 0..1 through the newest candle
  const top = 3;
  const height = rows - 7;
  const at = (i: number) =>
    SERIES[((i % SERIES.length) + SERIES.length) % SERIES.length];
  // Fit the price axis to a window a little wider than the screen, so it doesn't jump as candles arrive.
  let lowest = 1;
  let highest = 0;
  for (let i = head - visible - 4; i <= head + 6; i++) {
    lowest = Math.min(lowest, at(i) - 0.05);
    highest = Math.max(highest, at(i) + 0.05);
  }
  const range = Math.max(0.14, highest - lowest);
  const y = (value: number) =>
    top + Math.round((1 - (value - lowest) / range) * height);

  // Faint grid.
  for (let g = top; g <= top + height; g += 6) {
    for (let x = 0; x < chartW + coneW; x += 3) paint(x, g, 1, 1, `${ink}14`);
  }

  let lastClose = 0.5;
  let lastUp = true;
  let previousAverage: number | null = null;
  for (let k = 0; k < visible; k++) {
    const index = head - (visible - 1 - k);
    const open = at(index - 1);
    let close = at(index);
    const newest = k === visible - 1;
    if (newest) {
      // The live candle wiggles toward its close as it forms.
      close =
        open +
        (close - open) * forming +
        Math.sin(t * 9) * 0.015 * (1 - forming);
    }
    const wick = WICK[((index % 240) + 240) % 240] * 0.05;
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick * 0.8;
    const up = close >= open;
    const color = up ? UP : DOWN;
    const x = k * step;
    paint(x + 1, y(high), 1, Math.max(1, y(low) - y(high)), `${color}88`);
    const bodyTop = y(Math.max(open, close));
    const body = Math.max(1, y(Math.min(open, close)) - bodyTop);
    paint(
      x,
      bodyTop,
      3,
      body,
      newest && Math.floor(t * 6) % 2 === 0 ? `${color}` : `${color}dd`,
    );

    // Five-candle moving average, as a stepped ink line.
    let sum = 0;
    for (let m = 0; m < 5; m++) sum += at(index - m);
    const average = y(sum / 5);
    if (previousAverage !== null) {
      const from = Math.min(previousAverage, average);
      paint(
        x - 2,
        from,
        1,
        Math.abs(average - previousAverage) + 1,
        `${ink}55`,
      );
    }
    paint(x - 1, average, step, 1, `${ink}66`);
    previousAverage = average;
    lastClose = close;
    lastUp = up;
  }

  // Dashed level line and price tag at the live close.
  const level = y(lastClose);
  const dash = Math.floor(t * 6) % 4;
  for (let x = dash; x < chartW + coneW; x += 4)
    paint(x, level, 2, 1, `${ink}40`);
  const tagColor = lastUp ? UP : DOWN;
  paint(cols - 8, level - 2, 8, 5, tagColor);
  paint(cols - 6, level, 4, 1, "#0b0f14aa");

  // Forecast cone: a centre line and widening dithered band ahead of the chart.
  const drift = (at(head + 6) - at(head)) * 0.6;
  for (let dx = 0; dx < coneW; dx++) {
    const progress = dx / coneW;
    const centre = lastClose + drift * progress;
    const spread = 0.02 + progress * 0.16;
    const x = chartW + 1 + dx;
    const yTop = y(centre + spread);
    const yBottom = y(centre - spread);
    for (let yy = yTop; yy <= yBottom; yy++) {
      const edge = Math.abs(yy - y(centre)) / Math.max(1, (yBottom - yTop) / 2);
      if (bayer(x + Math.floor(t * 3), yy) < (1 - edge) * 0.55)
        paint(x, yy, 1, 1, `${ink}40`);
    }
    if (dx % 2 === 0) paint(x, y(centre), 1, 1, `${ink}dd`);
  }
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
    paint(2, y + 1, Math.round(boxW * 0.45), 1, `${ink}${a(0.85 * o)}`);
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

const DRAW = {
  chat: drawChat,
  candles: drawCandles,
  seismo: drawSeismo,
  shark: drawShark,
};

export function PixelMotif({
  motif,
  ink,
  className = "",
}: {
  motif: Motif;
  ink: string;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let cols = 0;
    let rows = 0;
    let t = motif === "chat" ? 6.8 : motif === "shark" ? 7.2 : 12; // start mid-story so a still frame reads well
    let speed = 1;
    let targetSpeed = 1;
    const paint: Paint = (x, y, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const draw = () => {
      context.clearRect(0, 0, cols, rows);
      DRAW[motif]({ paint, cols, rows, t, ink });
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
    if (prefersReducedMotion()) return () => resize.disconnect();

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
      card?.removeEventListener("pointerenter", enter);
      card?.removeEventListener("pointerleave", leave);
    };
  }, [motif, ink]);

  return (
    <canvas
      aria-hidden="true"
      className={`pixelated ${className}`}
      ref={canvas}
    />
  );
}
