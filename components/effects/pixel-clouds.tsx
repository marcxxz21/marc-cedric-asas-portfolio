"use client";

import { useEffect, useRef } from "react";
import { bayer, cssVar, hexToRgb, onThemeChange } from "./bayer";

const PIXEL = 4;

type Layer = { seed: number; clouds: number; size: number; base: number; speed: number; alpha: number };

// Back to front: smaller, higher and slower first.
const LAYERS: Layer[] = [
  { seed: 7, clouds: 5, size: 0.7, base: 0.55, speed: 140, alpha: 0.55 },
  { seed: 13, clouds: 4, size: 1, base: 0.75, speed: 95, alpha: 0.8 },
  { seed: 29, clouds: 3, size: 1.35, base: 0.98, speed: 60, alpha: 1 }
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Draws one seamless strip of dithered clouds and returns it as an image URL.
function drawLayer(layer: Layer, cols: number, rows: number) {
  const random = mulberry32(layer.seed);
  type Puff = { x: number; y: number; r: number };
  const puffs: Puff[] = [];
  for (let c = 0; c < layer.clouds; c++) {
    const cx = (c + random() * 0.6) * (cols / layer.clouds);
    const width = (26 + random() * 30) * layer.size;
    const base = rows * layer.base;
    const count = 5 + Math.floor(random() * 4);
    for (let p = 0; p < count; p++) {
      const t = p / (count - 1);
      const r = (8 + Math.sin(t * Math.PI) * 12 + random() * 5) * layer.size;
      puffs.push({ x: cx - width / 2 + t * width, y: base - r * 0.55, r });
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(cols, rows);
  const core = hexToRgb(cssVar("--cloud"));
  const shade = hexToRgb(cssVar("--cloud-shade"));
  const edge = hexToRgb(cssVar("--cloud-edge"));

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let density = 0;
      let shadeAmount = 0;
      for (const puff of puffs) {
        for (const offset of [-cols, 0, cols]) {
          const dx = x - (puff.x + offset);
          const dy = y - puff.y;
          const d = 1 - Math.hypot(dx, dy) / puff.r;
          if (d > density) {
            density = d;
            shadeAmount = Math.max(0, dy / puff.r + 0.15);
          }
        }
      }
      const threshold = bayer(x, y);
      if (density <= threshold * 0.18) continue;
      const i = (y * cols + x) * 4;
      const color = density < 0.06 + threshold * 0.1 ? edge : shadeAmount > threshold * 0.9 ? shade : core;
      image.data[i] = color[0];
      image.data[i + 1] = color[1];
      image.data[i + 2] = color[2];
      image.data[i + 3] = Math.round(255 * layer.alpha);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

// Pixel clouds drifting along the bottom of the window. Light mode shows day clouds, dark mode night clouds.
export function PixelClouds() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const paint = () => {
      const element = root.current;
      if (!element) return;
      const cols = Math.ceil(Math.max(window.innerWidth, 900) / PIXEL);
      const rows = Math.ceil((window.innerHeight * 0.32) / PIXEL);
      Array.from(element.children).forEach((child, index) => {
        const layer = LAYERS[index];
        const strip = child as HTMLElement;
        strip.style.backgroundImage = `url(${drawLayer(layer, cols, rows)})`;
        strip.style.backgroundSize = `${cols * PIXEL}px ${rows * PIXEL}px`;
        strip.style.setProperty("--tile", `${cols * PIXEL}px`);
        strip.style.animationDuration = `${layer.speed}s`;
      });
    };
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(paint, 250);
    };
    paint();
    window.addEventListener("resize", onResize);
    const stop = onThemeChange(paint);
    return () => {
      clearTimeout(timer);
      stop();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pixel-clouds" ref={root}>
      {LAYERS.map((layer) => (
        <div className="cloud-strip" key={layer.seed} />
      ))}
    </div>
  );
}
