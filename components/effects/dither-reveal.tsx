"use client";

import { useEffect, useRef, useState } from "react";
import { bayer, cssVar, hexToRgb, prefersReducedMotion } from "./bayer";

const PIXEL = 4; // screen pixels per dither pixel
const DURATION = 900;

// Page-load curtain: the page colour dissolves top to bottom through an ordered dither.
export function DitherReveal() {
  const canvas = useRef<HTMLCanvasElement>(null);
  // React owns the canvas, so it is unmounted through state, never removed by hand.
  const [done, setDone] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    if (prefersReducedMotion()) {
      setDone(true);
      return;
    }
    const cols = Math.ceil(window.innerWidth / PIXEL);
    const rows = Math.ceil(window.innerHeight / PIXEL);
    element.width = cols;
    element.height = rows;
    const context = element.getContext("2d");
    if (!context) return;

    const [r, g, b] = hexToRgb(cssVar("--bg") || "#121211");
    const image = context.createImageData(cols, rows);
    // Each pixel's own threshold: dither pattern + its height + a touch of noise for a ragged edge.
    const threshold = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        threshold[y * cols + x] = (y / rows) * 0.7 + bayer(x, y) * 0.22 + Math.random() * 0.08;
      }
    }
    for (let i = 0; i < cols * rows; i++) {
      image.data[i * 4] = r;
      image.data[i * 4 + 1] = g;
      image.data[i * 4 + 2] = b;
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    element.style.background = "transparent";

    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION, 1);
      const progress = 1 - Math.pow(1 - t, 3);
      for (let i = 0; i < threshold.length; i++) {
        image.data[i * 4 + 3] = threshold[i] < progress ? 0 : 255;
      }
      context.putImageData(image, 0, 0);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDone(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (done) return null;
  return <canvas aria-hidden="true" className="dither-cover" ref={canvas} />;
}
