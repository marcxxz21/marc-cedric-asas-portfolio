"use client";

import { useEffect, useRef, useState } from "react";
import type { Day } from "@/components/github-grid";
import { bayer } from "@/components/effects/bayer";

function label(count: number) {
  return count === 0 ? "No contributions" : `${count} contribution${count === 1 ? "" : "s"}`;
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

// The grid fills in through the same dither pattern as the page reveal when it scrolls into view.
export function GithubCells({ weeks }: { weeks: Day[][] }) {
  const root = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [hover, setHover] = useState<Day | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    element.scrollLeft = element.scrollWidth; // most recent weeks first on narrow screens
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true);
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div className="overflow-x-auto pb-1 [scrollbar-width:none]" ref={root}>
        <div className={`gh-grid ${shown ? "gh-shown" : ""}`} onMouseLeave={() => setHover(null)}>
          {weeks.map((week, x) => (
            <div className="flex flex-col gap-[3px]" key={x}>
              {Array.from({ length: 7 }, (_, y) => {
                const day = week[y];
                if (!day) return <span className="size-[9px]" key={y} />;
                return (
                  <span
                    aria-label={`${formatDate(day.date)}: ${label(day.count)}`}
                    className="gh-cell"
                    data-level={day.level}
                    key={y}
                    onMouseEnter={() => setHover(day)}
                    style={{ transitionDelay: `${Math.round(bayer(x, y) * 500 + x * 6)}ms` }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="mt-2 h-4 text-xs text-faint">
        {hover ? `${formatDate(hover.date)} · ${label(hover.count)}` : ""}
      </p>
    </div>
  );
}
