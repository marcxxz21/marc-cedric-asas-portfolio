"use client";

import { useEffect, useRef, useState } from "react";

type Star = {
  x: number; // px from the left of the viewport
  y: number; // px from the top of the viewport
  size: number;
  plus: boolean;
  twinkle: boolean;
  peak: number; // brightest opacity this star reaches
  duration: number;
  delay: number;
  depth: 1 | 2;
};

type Streak = { id: number; x: number; y: number; angle: number; length: number };

type Column = { left: number; right: number };

// Seeded so the sky is the same on every visit.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function contentColumn(): Column {
  const main = document.querySelector("main");
  if (!main) return { left: 0, right: 0 };
  const rect = main.getBoundingClientRect();
  const style = getComputedStyle(main);
  // Text starts inside the padding; keep a small gutter around it.
  return {
    left: rect.left + parseFloat(style.paddingLeft) - 20,
    right: rect.right - parseFloat(style.paddingRight) + 20
  };
}

// One star per cell of a jittered grid, so they spread out instead of clumping.
function makeStars(width: number, height: number, column: Column): Star[] {
  const random = mulberry32(21);
  const mobile = width < 640;
  const cols = mobile ? 4 : 7;
  const rows = 5;
  const cellW = width / cols;
  const cellH = height / rows;
  const stars: Star[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let x = (col + 0.5 + (random() - 0.5) * 0.7) * cellW;
      const y = (row + 0.5 + (random() - 0.5) * 0.7) * cellH;
      const inColumn = x > column.left && x < column.right;

      // Desktop: push stars that land behind the text out into the nearest margin.
      if (inColumn && !mobile) {
        const leftRoom = column.left;
        const rightRoom = width - column.right;
        const goLeft = x - column.left < column.right - x ? leftRoom > 80 : rightRoom <= 80;
        x = goLeft ? random() * (leftRoom - 24) + 12 : column.right + 12 + random() * (rightRoom - 24);
      }
      const behindText = mobile && inColumn;
      const plus = !behindText && random() < 0.12;
      const twinkle = random() < 0.4;

      stars.push({
        x,
        y,
        plus,
        size: plus ? 7 + Math.round(random() * 2) : random() < 0.2 ? 3 : 2,
        twinkle,
        peak: behindText ? 0.25 : 0.45 + random() * 0.35,
        duration: 5 + random() * 7,
        delay: -random() * 12,
        depth: random() < 0.55 ? 1 : 2
      });
    }
  }
  return stars;
}

export function Starfield() {
  const [stars, setStars] = useState<Star[]>([]);
  const [streaks, setStreaks] = useState<Streak[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const starEls = useRef<(HTMLElement | SVGSVGElement | null)[]>([]);
  const starsRef = useRef<Star[]>([]);
  const columnRef = useRef<Column>({ left: 0, right: 0 });

  // Lay out the sky for this viewport, and again after a resize settles.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const layout = () => {
      columnRef.current = contentColumn();
      const next = makeStars(window.innerWidth, window.innerHeight, columnRef.current);
      starsRef.current = next;
      setStars(next);
    };
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(layout, 200);
    };
    layout();
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let cx = -9999;
    let cy = -9999;

    // Scroll parallax, clamped so the layers never drift far enough to show an edge.
    // Cursor glow uses cached star positions, so there are no layout reads per frame.
    const apply = () => {
      frame = 0;
      const progress = Math.min(window.scrollY / 1500, 1);
      root.current?.style.setProperty("--scroll", progress.toFixed(3));
      starsRef.current.forEach((star, index) => {
        const element = starEls.current[index];
        if (!element) return;
        const falloff = Math.max(0, 1 - Math.hypot(star.x - cx, star.y - cy) / 120);
        const boost = falloff * falloff;
        element.style.setProperty("--boost", boost.toFixed(3));
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cx = event.clientX;
      cy = event.clientY;
      schedule();
    };
    const onLeave = () => {
      cx = cy = -9999;
      schedule();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  // A rare shooting star in the side margins, never across the text.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let timer: ReturnType<typeof setTimeout>;
    const removals = new Set<ReturnType<typeof setTimeout>>();

    const spawn = () => {
      const { left, right } = columnRef.current;
      const width = window.innerWidth;
      const sidebar = width >= 1024 ? (document.documentElement.dataset.sidebar === "collapsed" ? 84 : 252) : 0;
      const travel = 320; // horizontal reach of the streak and its tail
      const margins = [
        { from: sidebar + 12, to: left - travel },
        { from: right + 12, to: width - travel }
      ].filter((margin) => margin.to > margin.from);

      if (!document.hidden && margins.length) {
        const margin = margins[Math.floor(Math.random() * margins.length)];
        const streak: Streak = {
          id: ++id,
          x: margin.from + Math.random() * (margin.to - margin.from),
          y: 40 + Math.random() * window.innerHeight * 0.3,
          angle: 28 + Math.random() * 6,
          length: 140 + Math.random() * 40
        };
        setStreaks((current) => [...current, streak]);
        const removal = setTimeout(() => {
          removals.delete(removal);
          setStreaks((current) => current.filter((item) => item.id !== streak.id));
        }, 1000);
        removals.add(removal);
      }
      timer = setTimeout(spawn, 25000 + Math.random() * 20000);
    };

    timer = setTimeout(spawn, 10000);
    return () => {
      clearTimeout(timer);
      removals.forEach(clearTimeout);
    };
  }, []);

  return (
    <div aria-hidden="true" className="starfield" ref={root}>
      {[1, 2].map((depth) => (
        <div className={`star-layer star-layer-${depth}`} key={depth}>
          {stars.map((star, index) => {
            if (star.depth !== depth) return null;
            const style = {
              left: star.x,
              top: star.y,
              width: star.size,
              height: star.size,
              "--peak": star.peak,
              animationDuration: star.twinkle ? `${star.duration}s` : undefined,
              animationDelay: star.twinkle ? `${star.delay}s` : undefined
            } as React.CSSProperties;
            const className = `star ${star.twinkle ? "star-twinkle" : ""}`;
            const ref = (element: HTMLElement | SVGSVGElement | null) => {
              starEls.current[index] = element;
            };

            return star.plus ? (
              <svg className={className} key={index} ref={ref} style={style} viewBox="0 0 10 10">
                <path d="M5 1v8M1 5h8" stroke="currentColor" strokeLinecap="round" strokeWidth="1.2" />
              </svg>
            ) : (
              <span className={`${className} bg-current`} key={index} ref={ref} style={style} />
            );
          })}
        </div>
      ))}
      {streaks.map((streak) => (
        <span
          className="shooting-star"
          key={streak.id}
          style={{
            left: streak.x,
            top: streak.y,
            width: streak.length,
            transform: `rotate(${streak.angle}deg)`
          }}
        />
      ))}
    </div>
  );
}
