"use client";

import { useEffect, useRef } from "react";
import { bayer, hexToRgb, isLightTheme, onThemeChange, prefersReducedMotion } from "./bayer";

const PIXEL = 3;

// A slow, glowing gradient mesh rendered through an ordered dither: the pixel backdrop for a feature card.
export function DitherMesh({
  colors,
  lightColors,
  className = ""
}: {
  colors: [string, string, string];
  lightColors: [string, string, string];
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const key = colors.join(",");
  const lightKey = lightColors.join(",");

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const context = element.getContext("2d");
    if (!context) return;
    const pick = () => (isLightTheme() ? lightKey : key).split(",").map(hexToRgb);
    let palette = pick();
    let drawnAt = 4000;
    let cols = 0;
    let rows = 0;
    let image: ImageData;

    const size = () => {
      const rect = element.getBoundingClientRect();
      cols = Math.max(1, Math.ceil(rect.width / PIXEL));
      rows = Math.max(1, Math.ceil(rect.height / PIXEL));
      element.width = cols;
      element.height = rows;
      image = context.createImageData(cols, rows);
    };

    const draw = (time: number) => {
      drawnAt = time;
      const t = time / 1000;
      const blobs = [
        { x: 0.7 + Math.sin(t * 0.31) * 0.2, y: 0.4 + Math.cos(t * 0.23) * 0.3, r: 0.55 },
        { x: 0.35 + Math.cos(t * 0.27) * 0.25, y: 0.7 + Math.sin(t * 0.19) * 0.25, r: 0.45 },
        { x: 0.9 + Math.sin(t * 0.17) * 0.1, y: 0.1 + Math.sin(t * 0.29) * 0.2, r: 0.4 }
      ];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const u = x / cols;
          const v = y / rows;
          let value = 0;
          for (const blob of blobs) {
            const dx = (u - blob.x) * (cols / rows) * 0.45;
            const dy = v - blob.y;
            value += Math.max(0, 1 - Math.hypot(dx, dy) / blob.r);
          }
          const level = Math.min(2, Math.floor(value * 1.6 + bayer(x, y) * 0.9));
          const color = palette[level];
          const i = (y * cols + x) * 4;
          image.data[i] = color[0];
          image.data[i + 1] = color[1];
          image.data[i + 2] = color[2];
          image.data[i + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
    };

    size();
    draw(4000);
    const stopTheme = onThemeChange(() => {
      palette = pick();
      draw(drawnAt);
    });
    if (prefersReducedMotion()) return stopTheme;

    let frame = 0;
    let last = 0;
    let visible = false;
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || time - last < 66) return; // ~15fps is plenty for a slow drift
      last = time;
      draw(time + 4000);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);
    const resize = new ResizeObserver(size);
    resize.observe(element);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      stopTheme();
      observer.disconnect();
      resize.disconnect();
    };
  }, [key, lightKey]);

  return <canvas aria-hidden="true" className={`pixelated ${className}`} ref={canvas} />;
}
