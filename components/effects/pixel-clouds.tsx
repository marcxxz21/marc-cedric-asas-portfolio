"use client";

import { useEffect, useRef } from "react";
import { bayer, cssVar, hexToRgb, onThemeChange, prefersReducedMotion } from "./bayer";

const PIXEL = 4; // one cloud pixel on screen, in CSS px
const FPS = 15; // stepped motion suits pixel art and keeps the cost low
const HEIGHT = 0.55; // share of the window the cloud canvas covers, from the bottom
const HALO = 0.75; // how far the dotted halo reaches past a puff, as a share of its radius

type Puff = { dx: number; dy: number; r: number; phase: number; speed: number };
type Cloud = { x: number; y: number; puffs: Puff[] };
type Layer = {
  seed: number;
  count: number; // clouds across one screen width
  size: number; // puff size multiplier
  baseline: number; // where cloud bellies sit, 0 = top of canvas, 1 = bottom
  drift: number; // pixels per second
  alpha: number; // far layers are paler
  clouds: Cloud[];
};

// Back to front: small, high, slow and pale first; big, low, fast and solid last.
const LAYER_SETTINGS = [
  { seed: 7, count: 4, size: 0.62, baseline: 0.62, drift: 1.4, alpha: 0.42 },
  { seed: 19, count: 3, size: 0.86, baseline: 0.8, drift: 2.6, alpha: 0.7 },
  { seed: 41, count: 3, size: 1.15, baseline: 1.0, drift: 4.4, alpha: 1 }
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

// A cumulus: a row of overlapping puffs, tallest in the middle, plus a few on top for a lumpy crown.
function makeLayer(settings: (typeof LAYER_SETTINGS)[number], cols: number, rows: number): Layer {
  const random = mulberry32(settings.seed);
  const clouds: Cloud[] = [];
  const spacing = cols / settings.count;
  for (let c = 0; c < settings.count; c++) {
    const width = (34 + random() * 26) * settings.size;
    const puffs: Puff[] = [];
    const base = 6 + Math.floor(random() * 3);
    for (let p = 0; p < base; p++) {
      const t = p / (base - 1);
      const r = (9 + Math.sin(t * Math.PI) * 13 + random() * 4) * settings.size;
      puffs.push({ dx: (t - 0.5) * width, dy: -r * 0.45, r, phase: random() * 6.28, speed: 0.25 + random() * 0.35 });
    }
    const crown = 2 + Math.floor(random() * 2);
    for (let p = 0; p < crown; p++) {
      const r = (8 + random() * 7) * settings.size;
      puffs.push({
        dx: (random() - 0.5) * width * 0.5,
        dy: -(18 + random() * 8) * settings.size,
        r,
        phase: random() * 6.28,
        speed: 0.3 + random() * 0.4
      });
    }
    clouds.push({ x: (c + 0.2 + random() * 0.6) * spacing, y: rows * settings.baseline, puffs });
  }
  return { ...settings, clouds };
}

type Palette = { rim: number[]; core: number[]; mid: number[]; shade: number[]; edge: number[] };

// A live pixel-art sky along the bottom of the window: cumulus clouds that drift, breathe and re-form,
// lit from above with dithered three-tone shading, wrapped in a dotted halftone halo,
// and parting around the cursor.
export function PixelClouds() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const reduced = prefersReducedMotion();

    let cols = 0;
    let rows = 0;
    let image: ImageData;
    let field: Float32Array; // how deep inside a cloud each pixel is (negative = halo)
    let depth: Float32Array; // how far down its puff each pixel sits (0 = top, 1 = bottom)
    let layers: Layer[] = [];
    let palette: Palette;
    const pointer = { x: -999, y: -999, strength: 0, target: 0 };

    const readPalette = () => {
      palette = {
        rim: hexToRgb(cssVar("--cloud-rim") || cssVar("--cloud")),
        core: hexToRgb(cssVar("--cloud")),
        mid: hexToRgb(cssVar("--cloud-mid") || cssVar("--cloud-shade")),
        shade: hexToRgb(cssVar("--cloud-shade")),
        edge: hexToRgb(cssVar("--cloud-edge"))
      };
    };

    const resize = () => {
      cols = Math.ceil(window.innerWidth / PIXEL);
      rows = Math.ceil((window.innerHeight * HEIGHT) / PIXEL);
      element.width = cols;
      element.height = rows;
      image = context.createImageData(cols, rows);
      field = new Float32Array(cols * rows);
      depth = new Float32Array(cols * rows);
      layers = LAYER_SETTINGS.map((settings) => makeLayer(settings, cols, rows));
    };

    function stamp(cx: number, cy: number, r: number) {
      const reach = r * (1 + HALO);
      const y0 = Math.max(0, Math.floor(cy - reach));
      const y1 = Math.min(rows - 1, Math.ceil(cy + reach));
      const x0 = Math.floor(cx - reach);
      const x1 = Math.ceil(cx + reach);
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        for (let xx = x0; xx <= x1; xx++) {
          const x = ((xx % cols) + cols) % cols; // wrap around the screen edge
          const dx = xx - cx;
          const value = 1 - Math.sqrt(dx * dx + dy * dy) / r;
          const index = y * cols + x;
          if (value > field[index]) {
            field[index] = value;
            depth[index] = (dy / r + 1) / 2;
          }
        }
      }
    }

    function put(o: number, color: number[], alpha: number) {
      const data = image.data;
      if (alpha >= 1 || data[o + 3] === 0) {
        data[o] = color[0];
        data[o + 1] = color[1];
        data[o + 2] = color[2];
        data[o + 3] = Math.round(255 * alpha);
      } else {
        data[o] += (color[0] - data[o]) * alpha;
        data[o + 1] += (color[1] - data[o + 1]) * alpha;
        data[o + 2] += (color[2] - data[o + 2]) * alpha;
        data[o + 3] = Math.max(data[o + 3], Math.round(255 * alpha));
      }
    }

    function draw(time: number) {
      image.data.fill(0);
      const t = time / 1000;

      for (const layer of layers) {
        field.fill(-HALO);
        const shift = t * layer.drift;
        for (const cloud of layer.clouds) {
          const cx = (cloud.x + shift) % cols; // stamp() wraps puffs across the screen edge
          for (const puff of cloud.puffs) {
            // Each puff breathes a little, so the silhouette keeps re-forming.
            const breathe = 1 + Math.sin(t * puff.speed + puff.phase) * 0.07;
            const lift = Math.sin(t * puff.speed * 0.7 + puff.phase * 2) * 0.8;
            let px = cx + puff.dx;
            let py = cloud.y + puff.dy + lift;
            if (pointer.strength > 0.01) {
              // Puffs near the cursor lean away from it.
              const ax = px - pointer.x;
              const ay = py - pointer.y;
              const distance = Math.sqrt(ax * ax + ay * ay) || 1;
              const push = Math.max(0, 1 - distance / 45) * 7 * pointer.strength;
              px += (ax / distance) * push;
              py += (ay / distance) * push * 0.6;
            }
            stamp(px, py, puff.r * breathe);
          }
        }

        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const index = y * cols + x;
            const value = field[index];
            if (value <= -HALO) continue;
            const threshold = bayer(x, y);
            const o = index * 4;

            if (value < 0) {
              // Halftone halo: dots thin out with distance from the cloud.
              const fade = 1 + value / HALO; // 1 at the cloud edge, 0 at the halo's end
              if (fade * fade * 0.85 > threshold) put(o, palette.edge, layer.alpha * 0.75);
              continue;
            }

            let color: number[];
            if (value < 0.07) {
              color = threshold > 0.5 ? palette.edge : palette.shade; // a dithered outline
            } else {
              const above = y >= 2 ? field[index - cols * 2] : -1;
              if (above < 0.02) {
                color = palette.rim; // the top lip catches the light
              } else {
                // Lit from above: light at the top of each puff, mid-tone, then shadow in the belly.
                const tone = 1.15 - depth[index] * 1.35 + value * 0.35 + (threshold - 0.5) * 0.5;
                color = tone > 0.62 ? palette.core : tone > 0.3 ? palette.mid : palette.shade;
              }
            }
            put(o, color, layer.alpha);
          }
        }
      }
      context!.putImageData(image, 0, 0);
    }

    let frame = 0;
    let last = 0;
    let visible = !document.hidden;
    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (!visible || now - last < 1000 / FPS) return;
      last = now;
      pointer.strength += (pointer.target - pointer.strength) * 0.25;
      draw(now);
    }

    const onPointer = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointer.x = (event.clientX - rect.left) / PIXEL;
      pointer.y = (event.clientY - rect.top) / PIXEL;
      pointer.target = event.clientY >= rect.top ? 1 : 0;
    };
    const onLeave = () => {
      pointer.target = 0;
    };
    const onVisibility = () => {
      visible = !document.hidden;
    };
    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        draw(performance.now());
      }, 150);
    };

    readPalette();
    resize();
    draw(performance.now());
    element.classList.add("is-ready");
    const stopTheme = onThemeChange(() => {
      readPalette();
      draw(performance.now());
    });
    window.addEventListener("resize", onResize);
    if (!reduced) {
      frame = requestAnimationFrame(loop);
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);
    }

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resizeTimer);
      stopTheme();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pixel-clouds">
      <canvas ref={canvas} />
    </div>
  );
}
