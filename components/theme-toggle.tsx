"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "@/components/effects/bayer";

type Theme = "light" | "dark";

const CELL = 3; // CSS px per mask pixel, so the dissolve grain stays fine
const DURATION = 950; // ms, kept in step with the theme-hold animation in globals.css
const BAND = 0.45; // share of the sweep taken up by the scattered edge

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  window.localStorage.setItem("theme", next);
}

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

// The new theme dissolves in from the top of the screen to the bottom through a band of
// scattered pixels. It runs on the View Transitions API: the old page stays a still snapshot
// underneath while a per-frame pixel mask uncovers the new one. Without the API it switches
// instantly.
function dissolveTheme(next: Theme, update: () => void) {
  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update();
    applyTheme(next);
    return;
  }

  const cols = Math.ceil(window.innerWidth / CELL);
  const rows = Math.ceil(window.innerHeight / CELL);
  const mask = document.createElement("canvas");
  mask.width = cols;
  mask.height = rows;
  const context = mask.getContext("2d");
  if (!context) {
    update();
    applyTheme(next);
    return;
  }
  // Each pixel's moment: lower on the screen means later, scattered by noise so the edge is a
  // soft band of grain rather than a line.
  const order = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    const base = (y / rows) * (1 - BAND);
    for (let x = 0; x < cols; x++)
      order[y * cols + x] = base + Math.random() * BAND;
  }
  const image = context.createImageData(cols, rows);
  const data = image.data;

  const style = document.createElement("style");
  const paint = (progress: number) => {
    for (let i = 0; i < order.length; i++)
      data[i * 4 + 3] = order[i] < progress ? 255 : 0;
    context.putImageData(image, 0, 0);
    const url = mask.toDataURL();
    style.textContent =
      `::view-transition-new(root){-webkit-mask-image:url(${url});mask-image:url(${url});` +
      `-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}`;
  };
  paint(0);
  document.head.appendChild(style);
  document.documentElement.classList.add("theme-revealing");

  const transition = doc.startViewTransition(() => {
    flushSync(update);
    applyTheme(next);
  });
  let running = true;
  transition.ready
    .then(() => {
      const start = performance.now();
      const tick = (now: number) => {
        if (!running) return;
        const t = Math.min(1, (now - start) / DURATION);
        paint(easeInOut(t) * 1.01);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    })
    .catch(() => undefined);
  const cleanup = () => {
    running = false;
    style.remove();
    document.documentElement.classList.remove("theme-revealing");
  };
  transition.finished.then(cleanup, cleanup);
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    setTheme(
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
  }, []);

  function toggle() {
    if (busy.current) return;
    const next: Theme = theme === "dark" ? "light" : "dark";
    busy.current = true;
    window.setTimeout(() => {
      busy.current = false;
    }, DURATION + 100);
    dissolveTheme(next, () => setTheme(next));
  }

  return (
    <button
      aria-label={
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
      className={`inline-flex size-8 items-center justify-center rounded-full border border-line text-muted transition hover:border-ink/25 hover:text-ink ${className}`}
      onClick={toggle}
      title="Toggle theme"
      type="button"
    >
      <span className="theme-icon inline-flex" key={theme ?? "none"}>
        {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
      </span>
    </button>
  );
}
