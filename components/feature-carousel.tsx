"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { Children, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./effects/bayer";

const GAP = 24; // matches gap-6; wider than the 20px side padding, so neighbours stay out of sight
const WAIT = 6000; // time on each card before moving on, in ms
const WAIT_AFTER_USE = 12000; // longer once someone has moved it themselves

// One card at a time; the others stay hidden until you move. Touch and trackpads use native scrolling;
// a mouse can drag, and the buttons work for everyone. Left alone, it moves on by itself and loops.
export function FeatureCarousel({ title, children }: { title: string; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const nextAt = useRef(0);
  const [index, setIndex] = useState(0);
  const slides = Children.toArray(children);

  const step = () => ((track.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1) + GAP;
  const current = () => Math.round((track.current?.scrollLeft ?? 0) / step());
  const go = (to: number) =>
    track.current?.scrollTo({
      left: Math.min(slides.length - 1, Math.max(0, to)) * step(),
      behavior: prefersReducedMotion() ? "auto" : "smooth"
    });

  const wrap = (to: number) => (to + slides.length) % slides.length;
  const used = () => {
    nextAt.current = performance.now() + WAIT_AFTER_USE;
  };
  const choose = (to: number) => {
    used();
    go(to);
  };

  // Auto advance. Holds while the pointer or keyboard is on it, off screen, or in a hidden tab,
  // and never runs for people who ask for less motion.
  useEffect(() => {
    const box = root.current;
    const element = track.current;
    if (!box || !element || prefersReducedMotion()) return;
    const canHover = window.matchMedia("(hover: hover)").matches; // taps leave :hover stuck on phones
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.6 });
    observer.observe(box);
    nextAt.current = performance.now() + WAIT;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const held =
        !visible || document.hidden || (canHover && box.matches(":hover")) || box.querySelector(":focus-visible") !== null;
      if (held) nextAt.current = Math.max(nextAt.current, now + WAIT);
      else if (now >= nextAt.current) {
        nextAt.current = now + WAIT;
        go(wrap(current() + 1));
      }
    }, 250);
    element.addEventListener("pointerdown", used);
    element.addEventListener("wheel", used, { passive: true });
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      element.removeEventListener("pointerdown", used);
      element.removeEventListener("wheel", used);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    let start: { x: number; left: number; index: number } | null = null;
    let moved = false;
    let restore = 0;

    const down = (event: PointerEvent) => {
      moved = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      window.clearTimeout(restore);
      start = { x: event.clientX, left: element.scrollLeft, index: current() };
    };
    const move = (event: PointerEvent) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true;
      element.style.scrollSnapType = "none"; // follow the pointer freely
      element.style.cursor = "grabbing";
      element.scrollLeft = start.left - dx;
    };
    const up = (event: PointerEvent) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      if (moved) {
        go(Math.abs(dx) > 40 ? start.index - Math.sign(dx) : start.index);
        element.style.cursor = "";
        // Snapping comes back after the glide, otherwise it would jump.
        restore = window.setTimeout(() => (element.style.scrollSnapType = ""), 900);
      }
      start = null;
    };
    // Letting go of a drag must not open the card's link.
    const click = (event: MouseEvent) => {
      if (!moved) return;
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    };
    const noGhost = (event: DragEvent) => event.preventDefault();

    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    element.addEventListener("click", click, true);
    element.addEventListener("dragstart", noGhost);
    return () => {
      window.clearTimeout(restore);
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      element.removeEventListener("click", click, true);
      element.removeEventListener("dragstart", noGhost);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const button =
    "inline-flex size-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-ink/25 hover:text-ink";

  return (
    <div ref={root}>
      <div className="relative z-10 mb-3 flex items-center justify-between gap-4">
        <h2 className="text-sm text-muted">{title}</h2>
        <div className="flex items-center gap-2">
          <span className="sr-only">
            {index + 1} of {slides.length}
          </span>
          <button aria-label="Previous project" className={button} onClick={() => choose(wrap(current() - 1))} type="button">
            <ArrowLeft size={15} />
          </button>
          <button
            aria-label="Next project"
            className={button}
            onClick={() => choose(wrap(current() + 1))}
            type="button"
          >
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
      {/* Extra padding, pulled back by the margins, leaves room for the card's hover shadow. */}
      <div
        className="feature-track -mx-5 -mb-10 -mt-2 flex snap-x snap-mandatory scroll-px-5 gap-6 overflow-x-auto px-5 pb-10 pt-2"
        onScroll={() => setIndex(Math.min(slides.length - 1, Math.max(0, current())))}
        ref={track}
      >
        {slides.map((slide, i) => (
          <div className="flex w-full shrink-0 snap-start [&>*]:w-full" key={i}>
            {slide}
          </div>
        ))}
      </div>
      <div className="relative z-10 mt-2 flex justify-center">
        {slides.map((_, i) => (
          <button
            aria-current={i === index}
            aria-label={`Show project ${i + 1} of ${slides.length}`}
            className="group inline-flex size-6 items-center justify-center"
            key={i}
            onClick={() => choose(i)}
            type="button"
          >
            <span className={`size-2 rounded-full transition-colors duration-300 ${i === index ? "bg-ink" : "bg-ink/20 group-hover:bg-ink/45"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
