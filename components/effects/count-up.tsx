"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./bayer";

// Counts from zero once the number scrolls into view, after the page reveal.
export function CountUp({ value, delay = 500 }: { value: number; delay?: number }) {
  const [shown, setShown] = useState(value);
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !element.current) return;
    setShown(0);
    let frame = 0;
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / 1100, 1);
        setShown(Math.round(value * (1 - Math.pow(1 - t, 4))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        timer = setTimeout(run, delay);
      }
    });
    observer.observe(element.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, delay]);

  return (
    <span className="tabular" ref={element}>
      {shown.toLocaleString("en-US")}
    </span>
  );
}
