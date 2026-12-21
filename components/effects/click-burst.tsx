"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./bayer";

const RAYS = 8;

// Eight short rays spring out wherever you click, then vanish.
export function ClickBurst() {
  // Bursts live in their own layer, outside anything React renders, so they never clash with it.
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const burst = document.createElement("div");
      burst.className = "click-burst";
      burst.style.left = `${event.clientX}px`;
      burst.style.top = `${event.clientY}px`;
      for (let i = 0; i < RAYS; i++) {
        const ray = document.createElement("span");
        ray.style.setProperty("--a", `${(360 / RAYS) * i + 22.5}deg`);
        burst.appendChild(ray);
      }
      layer.current?.appendChild(burst);
      setTimeout(() => burst.remove(), 460);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
  return <div aria-hidden="true" ref={layer} />;
}
