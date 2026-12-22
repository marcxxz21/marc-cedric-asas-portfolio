"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { Children, useEffect, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./effects/bayer";

const GAP = 24; // matches gap-6; wider than the 20px side padding, so neighbours stay out of sight
const WAIT = 6000; // time on each card before moving on, in ms
const GLIDE = 600; // length of one slide, in ms
const WAIT_AFTER_USE = 12000; // longer once someone has moved it themselves

// One card at a time; the others stay hidden until you move. Touch and trackpads use native scrolling;
// a mouse can drag, and the buttons work for everyone. Left alone, it moves on by itself.
//
// The loop is endless. An empty slot sits at each end of the row, and near an end the card from the
// other end is moved into that slot. Once the row rests there, the card goes home and the scroll
// position jumps with it, which looks like nothing happened.
export function FeatureCarousel({ title, children }: { title: string; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const nextAt = useRef(0);
  const [index, setIndex] = useState(0);
  const slides = Children.toArray(children);

  const count = slides.length;
  const [looping, setLooping] = useState(false); // the empty slots only exist once scripts run
  const holding = useRef(false); // a finger or the mouse is on the row

  const cards = () => [...(track.current?.querySelectorAll<HTMLElement>("[data-slide]") ?? [])];
  const step = () => (cards()[0]?.getBoundingClientRect().width ?? 1) + GAP;
  // Where the row is, in cards: 0 is the first card, -1 and `count` are the empty slots.
  const position = () => (track.current?.scrollLeft ?? 0) / step() - 1;
  const current = () => Math.round(position());

  // Fill whichever empty slot is close to view.
  const fillSlots = () => {
    const all = cards();
    const at = position();
    const shift = `calc(${count} * (100% + ${GAP}px))`;
    all[0].style.transform = at > count - 1.5 ? `translateX(${shift})` : "";
    all[count - 1].style.transform = at < 0.5 ? `translateX(calc(-1 * ${shift}))` : "";
  };
  // Resting in an end slot? Move to the same card's real place.
  const comeHome = () => {
    const at = current();
    if (!track.current || (at >= 0 && at < count)) return;
    track.current.scrollLeft += (at < 0 ? count : -count) * step();
    fillSlots();
  };

  const place = (at: number) => {
    if (track.current) track.current.scrollLeft = (at + 1) * step();
    fillSlots();
  };
  // The same spot in the row, between half a card before the first and half a card before its return.
  const wrap = (at: number) => ((((at + 0.5) % count) + count) % count) - 0.5;

  // Our own slide rather than the browser's smooth scroll: it can pass the end without a seam, and
  // quick clicks add up instead of getting lost. `at` and `to` keep counting past the last card.
  const glide = useRef<{ frame: number; at: number; to: number } | null>(null);
  const stop = () => {
    if (!glide.current) return;
    cancelAnimationFrame(glide.current.frame);
    glide.current = null;
    if (track.current) track.current.style.scrollSnapType = "";
  };
  const glideTo = (to: number) => {
    const element = track.current;
    if (!element) return;
    const from = glide.current?.at ?? position();
    stop();
    const still = prefersReducedMotion();
    element.style.scrollSnapType = still ? "" : "none"; // snapping would fight the slide
    if (still) return place(wrap(to));
    const began = performance.now();
    const run = { frame: 0, at: from, to };
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - began) / GLIDE));
      const eased = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      run.at = from + (to - from) * eased;
      place(k === 1 ? Math.round(wrap(to)) : wrap(run.at));
      if (k < 1) run.frame = requestAnimationFrame(tick);
      else stop();
    };
    run.frame = requestAnimationFrame(tick);
    glide.current = run;
  };
  const move = (by: number) => glideTo((glide.current?.to ?? current()) + by);
  const show = (card: number) => {
    const at = glide.current?.at ?? position();
    glideTo(at + card - wrap(at));
  };

  useLayoutEffect(() => {
    if (!looping) return setLooping(true);
    if (track.current) track.current.scrollLeft = step(); // skip the empty first slot before anything paints
    fillSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looping]);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    let rest = 0;
    const settle = () => {
      window.clearTimeout(rest);
      rest = window.setTimeout(() => {
        const at = position();
        if (!holding.current && !glide.current && Math.abs(at - Math.round(at)) < 0.02) comeHome();
      }, 90);
    };
    const scroll = () => {
      fillSlots();
      setIndex((current() + count) % count);
      settle();
    };
    const hold = () => {
      stop();
      holding.current = true;
    };
    const release = (event: TouchEvent) => {
      holding.current = event.touches.length > 0;
      settle();
    };
    element.addEventListener("scroll", scroll, { passive: true });
    element.addEventListener("touchstart", hold, { passive: true });
    element.addEventListener("wheel", stop, { passive: true });
    element.addEventListener("touchend", release);
    element.addEventListener("touchcancel", release);
    return () => {
      stop();
      window.clearTimeout(rest);
      element.removeEventListener("scroll", scroll);
      element.removeEventListener("touchstart", hold);
      element.removeEventListener("wheel", stop);
      element.removeEventListener("touchend", release);
      element.removeEventListener("touchcancel", release);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const used = () => {
    nextAt.current = performance.now() + WAIT_AFTER_USE;
  };
  const choose = (change: () => void) => {
    used();
    change();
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
        move(1);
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

    const down = (event: PointerEvent) => {
      moved = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      stop();
      comeHome();
      holding.current = true;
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
        glideTo(Math.abs(dx) > 40 ? start.index - Math.sign(dx) : start.index);
        element.style.cursor = "";
      }
      start = null;
      holding.current = false;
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
            {index + 1} of {count}
          </span>
          <button aria-label="Previous project" className={button} onClick={() => choose(() => move(-1))} type="button">
            <ArrowLeft size={15} />
          </button>
          <button
            aria-label="Next project"
            className={button}
            onClick={() => choose(() => move(1))}
            type="button"
          >
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
      {/* Extra padding, pulled back by the margins, leaves room for the card's hover shadow. */}
      <div
        className="feature-track -mx-5 -mb-10 -mt-2 flex snap-x snap-mandatory scroll-px-5 gap-6 overflow-x-auto px-5 pb-10 pt-2"
        ref={track}
      >
        {looping ? <div aria-hidden="true" className="w-full shrink-0 snap-start" /> : null}
        {slides.map((slide, i) => (
          <div className="flex w-full shrink-0 snap-start" key={i}>
            {/* Only this inner box is ever moved. The snap points stay put, or the browser would chase them. */}
            <div className="flex w-full [&>*]:w-full" data-slide>
              {slide}
            </div>
          </div>
        ))}
        {looping ? <div aria-hidden="true" className="w-full shrink-0 snap-start" /> : null}
      </div>
      <div className="relative z-10 mt-2 flex justify-center">
        {slides.map((_, i) => (
          <button
            aria-current={i === index}
            aria-label={`Show project ${i + 1} of ${count}`}
            className="group inline-flex size-6 items-center justify-center"
            key={i}
            onClick={() => choose(() => show(i))}
            type="button"
          >
            <span className={`size-2 rounded-full transition-colors duration-300 ${i === index ? "bg-ink" : "bg-ink/20 group-hover:bg-ink/45"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
