"use client";

import { useEffect, useRef } from "react";
import { bayer, prefersReducedMotion } from "./bayer";

const RES = 200; // one grid cell per CSS pixel at the desktop size, so the face stays sharp
const TONES = [14, 44, 76, 108, 140, 172, 206, 240]; // eight grey levels: detail without losing the dither

// Pixel-art portrait from a background-free cutout.
// Load: pixels assemble in dither order. Idle: a one-pixel bob and a colour scanline now and then.
// Hover: the dither dissolves into full colour, pixel by pixel.
export function PixelAvatar({ src, alt }: { src: string; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    element.width = RES;
    element.height = RES;

    let color: Uint8ClampedArray | null = null;
    let dither: Uint8ClampedArray | null = null;
    const output = context.createImageData(RES, RES);
    const reduced = prefersReducedMotion();
    let mix = 0; // 0 = dithered, 1 = colour
    let target = 0;
    let start = 0;
    let frame = 0;
    let visible = true;
    // Each pixel's moment to appear: dither order plus a little scatter.
    const appear = new Float32Array(RES * RES);
    for (let y = 0; y < RES; y++) {
      for (let x = 0; x < RES; x++) appear[y * RES + x] = bayer(x, y) * 0.75 + Math.random() * 0.25;
    }

    const image = new Image();
    image.decoding = "async";
    image.src = src;
    image.onload = () => {
      const scratch = document.createElement("canvas");
      scratch.width = RES;
      scratch.height = RES;
      const sctx = scratch.getContext("2d")!;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(image, 0, 0, RES, RES);
      color = sctx.getImageData(0, 0, RES, RES).data;
      dither = new Uint8ClampedArray(color.length);
      // Stretch contrast over the visible pixels so the face uses the full grey range.
      const lumas = new Float32Array(RES * RES);
      const seen: number[] = [];
      for (let p = 0; p < RES * RES; p++) {
        const i = p * 4;
        lumas[p] = (0.299 * color[i] + 0.587 * color[i + 1] + 0.114 * color[i + 2]) / 255;
        if (color[i + 3] >= 110) seen.push(lumas[p]);
      }
      seen.sort((a, b) => a - b);
      const low = seen[Math.floor(seen.length * 0.02)] ?? 0;
      const high = seen[Math.floor(seen.length * 0.98)] ?? 1;
      const steps = TONES.length - 1;
      for (let y = 0; y < RES; y++) {
        for (let x = 0; x < RES; x++) {
          const i = (y * RES + x) * 4;
          const luma = Math.min(1, Math.max(0, (lumas[y * RES + x] - low) / Math.max(0.05, high - low)));
          const level = Math.min(steps, Math.floor(luma * steps + bayer(x, y)));
          dither[i] = dither[i + 1] = dither[i + 2] = TONES[level];
          dither[i + 3] = color[i + 3];
        }
      }
      start = performance.now();
      if (reduced) draw(start + 5000);
      else frame = requestAnimationFrame(loop);
    };

    function draw(now: number) {
      if (!color || !dither) return;
      const t = (now - start) / 1000;
      const intro = reduced ? 1 : Math.min(1, Math.max(0, (t - 0.25) / 0.9));
      const bob = reduced ? 0 : Math.floor(t / 0.9) % 2; // one-pixel idle bob
      const scanCycle = t % 6;
      const scanRow = scanCycle > 4.6 && t > 2 ? Math.floor(((scanCycle - 4.6) / 1.4) * (RES + 24)) - 12 : -99;
      const data = output.data;
      data.fill(0);
      for (let y = 0; y < RES; y++) {
        const sy = y - bob;
        if (sy < 0 || sy >= RES) continue;
        const inScan = Math.abs(y - scanRow) < 5;
        for (let x = 0; x < RES; x++) {
          const si = (sy * RES + x) * 4;
          if (color[si + 3] < 110) continue; // crisp pixel edge, no halo
          const index = y * RES + x;
          if (appear[index] > intro) continue;
          const useColor = inScan || bayer(x, y) < mix;
          const source = useColor ? color : dither;
          const o = index * 4;
          data[o] = source[si];
          data[o + 1] = source[si + 1];
          data[o + 2] = source[si + 2];
          data[o + 3] = 255;
        }
      }
      context!.putImageData(output, 0, 0);
    }

    let last = 0;
    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (!visible || now - last < 40) return;
      last = now;
      mix += (target - mix) * 0.18;
      if (Math.abs(target - mix) < 0.01) mix = target;
      draw(now);
    }

    const parent = element.parentElement!;
    const enter = () => {
      target = 1;
      if (reduced) {
        mix = 1;
        draw(performance.now());
      }
    };
    const leave = () => {
      target = 0;
      if (reduced) {
        mix = 0;
        draw(performance.now());
      }
    };
    parent.addEventListener("pointerenter", enter);
    parent.addEventListener("pointerleave", leave);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      parent.removeEventListener("pointerenter", enter);
      parent.removeEventListener("pointerleave", leave);
    };
  }, [src]);

  return (
    <div className="pixel-avatar relative size-40 overflow-hidden rounded-full bg-line sm:size-[200px]">
      <canvas aria-label={alt} className="pixelated absolute inset-0 size-full" ref={canvas} role="img" />
    </div>
  );
}
