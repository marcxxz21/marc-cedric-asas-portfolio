"use client";

import { useEffect, useRef } from "react";
import { bayer, prefersReducedMotion } from "./bayer";

// Tiny animated pixel scenes for project and research rows. The canvas is 32x22 cells, each drawn
// at 2 CSS px, so it fills the same 64x44 tile the project screenshots use.
const COLS = 32;
const ROWS = 22;
const FPS = 12;
const HOVER_SPEED = 2.5;

export type ThumbScene = "phantom" | "retina" | "genes" | "cards" | "quakes";
type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) => void;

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

// Mammography phantom: tissue compressed between two plates, glandular tissue dithered
// through fat, and an X-ray beam sweeping across that lights up the dose it deposits.
const GLAND = Array.from({ length: COLS * ROWS }, (_, i) => {
  const x = i % COLS;
  const y = Math.floor(i / COLS);
  return (
    (Math.sin(x * 0.55 + y * 0.3) +
      Math.sin(x * 0.21 - y * 0.8 + 1.7) +
      Math.sin((x + y) * 0.37)) /
    3
  );
});
function drawPhantom(paint: Paint, t: number) {
  paint(0, 0, COLS, ROWS, "#12162a");
  const beam = 4 + ((t * 7) % 26);
  for (let y = 4; y <= 17; y++) {
    for (let x = 3; x <= 29; x++) {
      const inside = ((x - 3) / 25) ** 2 + ((y - 10.5) / 6.8) ** 2 < 1;
      if (!inside) continue;
      const gland = GLAND[y * COLS + x] + 0.15 > bayer(x, y) * 0.9 - 0.2;
      let color = gland ? "#efe2da" : "#b48f8c";
      const dose = 1 - Math.abs(x - beam) / 2.5;
      if (
        dose > 0 &&
        bayer(x, y + Math.floor(t * 4)) < dose * (1 - (y - 4) / 20)
      )
        color = "#ffcf6e";
      paint(x, y, 1, 1, color);
    }
  }
  // Plates and chest wall.
  paint(2, 3, 28, 1, "#7f89b0");
  paint(2, 18, 28, 1, "#7f89b0");
  paint(2, 3, 1, 16, "#5b6488");
  // Beam above the top plate, dithered so it reads as a cone.
  for (let y = 0; y < 3; y++) {
    for (let dx = -y; dx <= y; dx++) {
      if (bayer(beam + dx, y) < 0.7)
        paint(Math.round(beam + dx * 0.5), y, 1, 1, "#ffe29a");
    }
  }
}

// Retina: a fundus with its optic disc and vessels; a scan line passes and lesions appear
// one by one, the way the classifier picks them up.
const VESSELS: [number, number][] = [];
{
  const random = mulberry32(21);
  for (let branch = 0; branch < 6; branch++) {
    let x = 21;
    let y = 10;
    let angle = (branch / 6) * Math.PI * 2 + random() * 0.4;
    for (let step = 0; step < 16; step++) {
      x += Math.cos(angle) * 0.9;
      y += Math.sin(angle) * 0.9;
      angle += (random() - 0.5) * 0.5;
      VESSELS.push([Math.round(x), Math.round(y)]);
    }
  }
}
const LESIONS: [number, number][] = [
  [11, 7],
  [13, 14],
  [9, 11],
  [17, 16],
  [15, 5],
  [7, 14],
];
function drawRetina(paint: Paint, t: number) {
  paint(0, 0, COLS, ROWS, "#140b0a");
  const inFundus = (x: number, y: number) =>
    (x - 16) ** 2 + ((y - 11) * 1.05) ** 2 < 10.4 ** 2;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!inFundus(x, y)) continue;
      const r = Math.hypot(x - 16, y - 11) / 10.4;
      paint(
        x,
        y,
        1,
        1,
        r + (bayer(x, y) - 0.5) * 0.35 < 0.62
          ? "#d4552f"
          : r < 0.88
            ? "#a83a22"
            : "#6e2014",
      );
    }
  }
  VESSELS.forEach(([x, y]) => {
    if (inFundus(x, y)) paint(x, y, 1, 1, "#7d1a10");
  });
  paint(20, 9, 3, 3, "#ffd08a");
  paint(21, 8, 1, 5, "#ffd08a");
  paint(19, 10, 5, 1, "#ffd08a");
  const cycle = t % 7;
  LESIONS.forEach(([x, y], i) => {
    if (cycle > 1 + i * 0.6) {
      paint(x, y, 1, 1, "#ffe066");
      if (cycle < 1.3 + i * 0.6) paint(x - 1, y - 1, 3, 3, "#ffe06688");
    }
  });
  const scan = Math.floor((cycle / 5) * ROWS);
  if (cycle < 5) {
    for (let x = 0; x < COLS; x++)
      if (inFundus(x, scan)) paint(x, scan, 1, 1, "#ffffff55");
  }
}

// Glioma genes: an expression heatmap (samples by genes). Regularization drops columns one
// by one until only a few predictive genes stay lit, then it resets.
const RANK = Array.from({ length: 28 }, mulberry32(33));
const ROW_CLASS = Array.from({ length: 16 }, (_, i) => (i < 7 ? 0 : 1));
function drawGenes(paint: Paint, t: number) {
  paint(0, 0, COLS, ROWS, "#0e1718");
  const cycle = t % 9;
  const pruned =
    cycle < 1
      ? 0
      : cycle < 6
        ? (cycle - 1) / 5
        : cycle < 8
          ? 1
          : 1 - (cycle - 8);
  for (let c = 0; c < 28; c++) {
    const keep = RANK[c] > 0.82;
    const dropped = !keep && RANK[c] < pruned * 0.82;
    for (let r = 0; r < 16; r++) {
      const x = 3 + c;
      const y = 4 + r;
      if (dropped) {
        if (bayer(x, y) < 0.25) paint(x, y, 1, 1, "#1d2b2c");
        continue;
      }
      const signal = keep ? (ROW_CLASS[r] ? 0.7 : -0.7) : 0;
      const value =
        signal +
        Math.sin(c * 1.7 + r * 0.9 + t * 0.8) * 0.55 +
        Math.sin(c * 0.4 - r * 1.3) * 0.3;
      paint(
        x,
        y,
        1,
        1,
        value > 0.35
          ? "#ef7b5a"
          : value > 0
            ? "#8a4a3d"
            : value > -0.35
              ? "#2c5a57"
              : "#3fb4a2",
      );
    }
    if (keep && pruned > 0.6) paint(3 + c, 2, 1, 1, "#ffd166");
  }
  // Class strip: lower-grade glioma vs glioblastoma.
  ROW_CLASS.forEach((cls, r) =>
    paint(1, 4 + r, 1, 1, cls ? "#c9a0ff" : "#8fd3ff"),
  );
}

// Blackjack: cards are dealt from the shoe, the Hi-Lo count moves, and the bet stack
// grows or shrinks with it.
const HAND = [
  { rank: 5, red: true },
  { rank: 10, red: false },
  { rank: 3, red: false },
  { rank: 6, red: true },
];
function drawCards(paint: Paint, t: number) {
  paint(0, 0, COLS, ROWS, "#0f3324");
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++)
      if (bayer(x, y) < 0.12) paint(x, y, 1, 1, "#154532");
  }
  const cycle = t % 6;
  // Shoe.
  paint(25, 1, 6, 8, "#0a2419");
  paint(26, 2, 5, 6, "#3a6ec2");
  paint(27, 3, 3, 4, "#2a58a3");
  let count = 0;
  HAND.forEach((card, i) => {
    const progress = clamp((cycle - 0.3 - i * 0.7) / 0.35);
    if (progress <= 0) return;
    const ease = 1 - (1 - progress) ** 3;
    const x = Math.round(26 + (1 + i * 5 - 26) * ease);
    const y = Math.round(2 + (9 - 2) * ease);
    const flipped = progress >= 1;
    paint(x, y, 6, 9, flipped ? "#f4efe6" : "#3a6ec2");
    // Edge and drop shadow so overlapping cards read as separate cards.
    paint(x, y, 1, 9, flipped ? "#b9ae9c" : "#2a58a3");
    paint(x + 1, y + 9, 6, 1, "#00000055");
    if (flipped) {
      const pip = card.red ? "#d6453a" : "#1a1a1a";
      paint(x + 1, y + 1, 1, 2, pip);
      paint(x + 2, y + 4, 2, 2, pip);
      paint(x + 4, y + 6, 1, 2, pip);
      count += card.rank <= 6 ? 1 : card.rank >= 10 ? -1 : 0;
    }
  });
  // Bet chips stack with the running count.
  const chips = Math.max(1, 1 + count);
  for (let k = 0; k < chips; k++) {
    paint(26, 19 - k * 2, 4, 1, k % 2 ? "#f2c14e" : "#e0583f");
    paint(26, 20 - k * 2, 4, 1, "#00000055");
  }
}

// Earthquake pipeline: quakes ripple across a map of the Philippines, then the day's
// readings fly into the Bronze layer and get cleaned through Silver to Gold.
const PH_MAP = [
  "....##........",
  "...####.......",
  "...####.......",
  "...###........",
  "...###........",
  "....###.......",
  "....####.#....",
  ".....#.####...",
  ".....##..##...",
  ".......#...##.",
  "........#..###",
  "...#..##.#..##",
  "..#...##.##.#.",
  ".#....#..#....",
  "#........#.##.",
  "......##.####.",
  "......#######.",
  ".......######.",
  ".........##...",
  ".........#....",
];
const QUAKES = [
  { x: 6, y: 4, at: 0.2, reach: 5 },
  { x: 14, y: 11, at: 1.1, reach: 4 },
  { x: 11, y: 17, at: 2, reach: 6 },
];
const LAYERS = [
  { y: 3, at: 3.6, lit: "#e08a4f", dim: "#6b4029" },
  { y: 9, at: 4.3, lit: "#d5dbe3", dim: "#525b68" },
  { y: 15, at: 5, lit: "#ffd057", dim: "#6e5a24" },
];
function drawQuakes(paint: Paint, t: number) {
  const cycle = t % 7;
  paint(0, 0, COLS, ROWS, "#0f1c2b");
  PH_MAP.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] === "#")
        paint(x + 1, y + 1, 1, 1, bayer(x, y) < 0.4 ? "#7fb08a" : "#5f9270");
  });
  QUAKES.forEach(({ x, y, at, reach }) => {
    const age = cycle - at;
    if (age < 0) return;
    // Ripple: a dithered ring that thins out as it grows.
    const radius = age * 5;
    if (radius < reach) {
      for (
        let j = Math.max(0, y - reach);
        j <= Math.min(ROWS - 1, y + reach);
        j++
      ) {
        for (
          let i = Math.max(0, x - reach);
          i <= Math.min(17, x + reach);
          i++
        ) {
          if (
            Math.abs(Math.hypot(i - x, j - y) - radius) < 0.6 &&
            bayer(i, j) < 1.1 - radius / reach
          )
            paint(i, j, 1, 1, "#ff9a5c");
        }
      }
    }
    paint(x, y, 1, 1, age < 0.3 ? "#ffffff" : "#ff5a3c");
    // The reading leaves its epicentre for the Bronze layer.
    const sent = (cycle - 2.8) / 0.8;
    if (sent > 0 && sent < 1)
      paint(
        Math.round(x + (20 - x) * sent),
        Math.round(y + (5 - y) * sent),
        1,
        1,
        "#ffd9a0",
      );
  });
  LAYERS.forEach(({ y, at, lit, dim }, i) => {
    const on = cycle > at && cycle < 6.7;
    paint(20, y, 10, 4, on ? lit : dim);
    paint(20, y + 3, 10, 1, "#00000055");
    if (on && cycle < at + 0.2) paint(20, y, 10, 3, "#ffffff88");
    // Rows of data: gappy in Bronze, complete by Gold.
    for (let x = 21; x < 29; x++)
      if (i === 2 || bayer(x, i) < 0.45 + i * 0.3)
        paint(x, y + 1, 1, 1, on ? "#00000066" : "#00000033");
    if (i < 2 && cycle > at + 0.35 && cycle < at + 0.7)
      paint(24, y + 4, 2, 2, lit);
  });
}

const DRAW = {
  phantom: drawPhantom,
  retina: drawRetina,
  genes: drawGenes,
  cards: drawCards,
  quakes: drawQuakes,
};

export function PixelThumb({
  scene,
  className = "",
}: {
  scene: ThumbScene;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    element.width = COLS;
    element.height = ROWS;
    const paint: Paint = (x, y, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    let t = 4.5; // a frame mid-story reads well as a still
    const draw = () => DRAW[scene](paint, t);
    draw();
    if (prefersReducedMotion()) return;

    let speed = 1;
    let target = 1;
    const row = element.closest("a") ?? element.parentElement;
    const enter = () => {
      target = HOVER_SPEED;
    };
    const leave = () => {
      target = 1;
    };
    row?.addEventListener("pointerenter", enter);
    row?.addEventListener("pointerleave", leave);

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
      speed += (target - speed) * 0.1;
      t += dt * speed;
      if (now - lastDraw < 1000 / FPS) return;
      lastDraw = now;
      draw();
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      row?.removeEventListener("pointerenter", enter);
      row?.removeEventListener("pointerleave", leave);
    };
  }, [scene]);

  return (
    <canvas
      aria-hidden="true"
      className={`pixelated block size-full ${className}`}
      ref={canvas}
    />
  );
}
