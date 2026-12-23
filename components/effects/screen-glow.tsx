"use client";

import { useEffect, useRef } from "react";
import { bayer, isLightTheme, onThemeChange, prefersReducedMotion } from "./bayer";

const PIXEL = 4;
const REACH = 76; // how far the light travels from the screen, in px
const W = 16; // the picture is boiled down to a 16x9 grid of colors
const H = 9;

export type Picture = HTMLVideoElement | HTMLImageElement | null;

// Light from a playing video, spilling onto the page beside and below it as dithered pixels.
// It stays out of the space above, where the section heading is. The parent must be the lit box.
export function ScreenGlow({ picture }: { picture: () => Picture }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef(picture);
  useEffect(() => {
    source.current = picture;
  });

  useEffect(() => {
    const element = canvas.current;
    const box = element?.parentElement;
    const context = element?.getContext("2d");
    const small = document.createElement("canvas");
    small.width = W;
    small.height = H;
    const reader = small.getContext("2d", { willReadFrequently: true });
    if (!element || !box || !context || !reader) return;

    reader.imageSmoothingQuality = "high";

    const light = new Float32Array(W * H * 3); // eased, so hard cuts swell instead of flashing
    let cells: { at: number; from: number; right: number; down: number; mixX: number; mixY: number; on: number }[] = [];
    let image = context.createImageData(1, 1);
    let lit = false;

    // Work out once which cells can ever light up, and which part of the picture feeds each.
    const size = () => {
      const outer = element.getBoundingClientRect();
      const inner = box.getBoundingClientRect();
      const cols = Math.max(1, Math.ceil(outer.width / PIXEL));
      const rows = Math.max(1, Math.ceil(outer.height / PIXEL));
      element.width = cols;
      element.height = rows;
      image = context.createImageData(cols, rows);
      cells = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = outer.left - inner.left + (x + 0.5) * PIXEL;
          const py = outer.top - inner.top + (y + 0.5) * PIXEL;
          const dx = Math.max(0, -px, px - inner.width);
          const dy = Math.max(0, py - inner.height);
          const distance = Math.hypot(dx, dy);
          if (distance === 0 || distance > REACH) continue;
          const strength = (1 - distance / REACH) ** 1.4 * Math.min(1, py / 120);
          if (strength * 0.85 < bayer(x, y)) continue;
          // Blend between neighbouring colors, or the grid shows up as bands.
          const u = Math.min(W - 1, Math.max(0, (px / inner.width) * W - 0.5));
          const v = Math.min(H - 1, Math.max(0, (py / inner.height) * H - 0.5));
          const u0 = Math.floor(u);
          const v0 = Math.floor(v);
          cells.push({
            at: (y * cols + x) * 4,
            from: (v0 * W + u0) * 3,
            right: u0 < W - 1 ? 3 : 0,
            down: v0 < H - 1 ? W * 3 : 0,
            mixX: u - u0,
            mixY: v - v0,
            on: 0.35 + strength * 0.65
          });
        }
      }
    };

    const draw = (ease: number) => {
      const from = source.current();
      if (from) {
        reader.drawImage(from, 0, 0, W, H);
        const { data } = reader.getImageData(0, 0, W, H);
        for (let i = 0; i < W * H; i++) {
          for (let c = 0; c < 3; c++) light[i * 3 + c] += (data[i * 4 + c] - light[i * 3 + c]) * (lit ? ease : 1);
        }
        lit = true;
      }
      if (!lit) return;
      const strength = isLightTheme() ? 95 : 150;
      for (const cell of cells) {
        const { from: a, right, down, mixX, mixY } = cell;
        for (let c = 0; c < 3; c++) {
          const top = light[a + c] * (1 - mixX) + light[a + right + c] * mixX;
          const bottom = light[a + down + c] * (1 - mixX) + light[a + down + right + c] * mixX;
          image.data[cell.at + c] = top * (1 - mixY) + bottom * mixY;
        }
        image.data[cell.at + 3] = cell.on * strength;
      }
      context.putImageData(image, 0, 0);
    };

    const resize = new ResizeObserver(() => {
      size();
      draw(1);
    });
    resize.observe(box);
    const stopTheme = onThemeChange(() => draw(1));

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    observer.observe(element);
    // About 12 times a second is plenty for light this soft. With less motion it settles once a second.
    const timer = window.setInterval(
      () => visible && !document.hidden && draw(prefersReducedMotion() ? 1 : 0.16),
      prefersReducedMotion() ? 1000 : 80
    );
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      resize.disconnect();
      stopTheme();
    };
  }, []);

  return <canvas aria-hidden="true" className="screen-glow pixelated" ref={canvas} />;
}
