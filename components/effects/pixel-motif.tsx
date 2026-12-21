"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./bayer";

const PIXEL = 3;

type Motif = "chat" | "candles" | "seismo";
type Paint = (x: number, y: number, w: number, h: number, color: string) => void;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pixel chat: a question, then Friday "types" an answer with citation chips. Loops.
function drawChat(paint: Paint, cols: number, rows: number, frame: number, ink: string) {
  const cycle = frame % 90;
  const right = cols - 4;
  // Question bubble, right aligned.
  const qw = Math.min(30, cols - 10);
  paint(right - qw, 4, qw, 9, `${ink}33`);
  paint(right - qw + 3, 7, qw - 9, 1, `${ink}aa`);
  paint(right - qw + 3, 9, qw - 15, 1, `${ink}aa`);

  // Answer bubble, left aligned, grows as it types.
  const aw = Math.min(40, cols - 14);
  const left = Math.max(2, right - aw - 8);
  if (cycle < 14) {
    paint(left, 17, 16, 7, `${ink}22`);
    for (let d = 0; d < 3; d++) {
      const lift = Math.floor(cycle / 3) % 3 === d ? 1 : 0;
      paint(left + 4 + d * 3, 20 - lift, 1, 1, ink);
    }
    return;
  }
  const typed = Math.min(1, (cycle - 14) / 40);
  const lines = [aw - 6, aw - 12, aw - 9];
  paint(left, 17, aw, 20, `${ink}22`);
  lines.forEach((length, index) => {
    const shown = Math.round(length * Math.min(1, Math.max(0, typed * 3 - index)));
    if (shown > 0) paint(left + 3, 21 + index * 3, shown, 1, `${ink}cc`);
  });
  // Citation chips pop in once the answer is written.
  if (typed >= 1) {
    ["S1", "S2", "C1"].forEach((_, index) => {
      if (cycle > 56 + index * 4) paint(left + 3 + index * 7, 31, 5, 3, `${ink}88`);
    });
  }
}

// Pixel candlesticks scrolling left, with a dotted forecast line ahead of the last close.
function makeCandles(count: number) {
  const random = mulberry32(5);
  const candles: { open: number; close: number; high: number; low: number }[] = [];
  let price = 0.5;
  for (let i = 0; i < count; i++) {
    const open = price;
    price = Math.min(0.85, Math.max(0.15, price + (random() - 0.47) * 0.12));
    const close = price;
    candles.push({
      open,
      close,
      high: Math.max(open, close) + random() * 0.06,
      low: Math.min(open, close) - random() * 0.06
    });
  }
  return candles;
}
const CANDLES = makeCandles(64);

function drawCandles(paint: Paint, cols: number, rows: number, frame: number, ink: string) {
  const step = 4;
  const visible = Math.ceil(cols / step) + 1;
  const offset = Math.floor(frame / 3);
  const top = 4;
  const height = rows - 8;
  const y = (value: number) => top + Math.round((1 - value) * height);
  for (let g = top; g < rows - 4; g += 6) {
    for (let x = 0; x < cols; x += 4) paint(x, g, 1, 1, `${ink}18`);
  }
  for (let i = 0; i < visible - 3; i++) {
    const candle = CANDLES[(i + offset) % CANDLES.length];
    const x = i * step + 1;
    const up = candle.close >= candle.open;
    const color = up ? "#6fd39a" : "#f08a7e";
    paint(x + 1, y(candle.high), 1, Math.max(1, y(candle.low) - y(candle.high)), `${color}99`);
    const bodyTop = y(Math.max(candle.open, candle.close));
    paint(x, bodyTop, 3, Math.max(1, y(Math.min(candle.open, candle.close)) - bodyTop), color);
  }
  // Forecast: dotted line drifting from the last close.
  const last = CANDLES[(visible - 4 + offset) % CANDLES.length].close;
  for (let k = 0; k < 10; k += 2) {
    paint((visible - 3) * step + k, y(last + k * 0.012), 1, 1, `${ink}cc`);
  }
}

// Pixel seismograph: a quiet trace that scrolls left, with an occasional quake that rings down.
function drawSeismo(paint: Paint, cols: number, rows: number, frame: number, ink: string) {
  const mid = Math.round(rows / 2);
  for (let x = 0; x < cols; x += 3) paint(x, mid, 1, 1, `${ink}22`);
  const random = mulberry32(11);
  const noise = Array.from({ length: 400 }, () => random() - 0.5);
  let previous = mid;
  for (let x = 0; x < cols; x++) {
    const t = x + frame;
    const sinceQuake = t % 160;
    const quake = sinceQuake < 50 ? Math.exp(-sinceQuake / 12) * Math.sin(sinceQuake * 1.3) * (rows * 0.42) : 0;
    const value = Math.round(mid + noise[t % noise.length] * 3 + quake);
    const from = Math.min(previous, value);
    const to = Math.max(previous, value);
    const color = Math.abs(quake) > 4 ? "#ffb38a" : `${ink}99`;
    paint(x, from, 1, Math.max(1, to - from + 1), color);
    previous = value;
  }
}

const DRAW = { chat: drawChat, candles: drawCandles, seismo: drawSeismo };

export function PixelMotif({ motif, ink, className = "" }: { motif: Motif; ink: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let cols = 0;
    let rows = 0;
    let frame = 40;
    const paint: Paint = (x, y, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const draw = () => {
      context.clearRect(0, 0, cols, rows);
      DRAW[motif](paint, cols, rows, frame, ink);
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

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);
    const timer = setInterval(() => {
      if (!visible || document.hidden) return;
      frame++;
      draw();
    }, 90);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      resize.disconnect();
    };
  }, [motif, ink]);

  return <canvas aria-hidden="true" className={`pixelated ${className}`} ref={canvas} />;
}
