"use client";

import { ArrowUpRight, CornersIn, CornersOut, Pause, Play, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ads } from "@/lib/portfolio-data";
import { bayer, prefersReducedMotion } from "./effects/bayer";
import { type Picture, ScreenGlow } from "./effects/screen-glow";

const DISSOLVE = 520; // ms for one ad to break up into the next
const REST = 2200; // ms without the mouse before the controls step aside

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

// One screen for the app ads. Left alone it plays short silent cuts, one ad after the other; pressing
// play switches to the full ad with sound. Full videos only download once someone asks.
export function AdStage() {
  const player = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLCanvasElement>(null);
  const previews = useRef<(HTMLVideoElement | null)[]>([]);
  const films = useRef<(HTMLVideoElement | null)[]>([]);
  const stills = useRef<HTMLImageElement[]>([]);
  const picked = useRef(false); // someone chose an ad, so stay on it
  const scrolledAway = useRef(false); // we paused the full ad, not them, so we may start it again
  const rest = useRef(0);
  const dissolving = useRef(0);

  const [index, setIndex] = useState(0);
  const [watching, setWatching] = useState(false);
  const [playing, setPlaying] = useState(false); // the full ad, not the preview
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0); // seconds into the full ad
  const [inView, setInView] = useState(false);
  const [moving, setMoving] = useState(false); // off until we know motion is welcome
  const [awake, setAwake] = useState(true);
  const [full, setFull] = useState(false);

  useEffect(() => {
    setMoving(!prefersReducedMotion());
    stills.current = ads.map(({ poster }) => Object.assign(new window.Image(), { src: poster }));
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    if (screen.current) observer.observe(screen.current);
    const resized = () => setFull(document.fullscreenElement === player.current);
    document.addEventListener("fullscreenchange", resized);
    return () => {
      observer.disconnect();
      document.removeEventListener("fullscreenchange", resized);
      window.clearTimeout(rest.current);
      cancelAnimationFrame(dissolving.current);
    };
  }, []);

  useEffect(() => {
    previews.current.forEach((video, i) => {
      if (!video) return;
      // A refused autoplay (low power mode, say) just leaves the still up.
      if (i === index && moving && inView && !watching) video.play().catch(() => {});
      else video.pause();
    });
  }, [index, moving, inView, watching]);

  // The full ad stops when it leaves the window and carries on when it is back, unless they paused it.
  useEffect(() => {
    const film = films.current[index];
    if (!watching || !film) return;
    if (!inView && !film.paused) {
      scrolledAway.current = true;
      film.pause();
    } else if (inView && scrolledAway.current) {
      scrolledAway.current = false;
      film.play().catch(() => {});
    }
    // Only a change in visibility counts; switching ads is handled by the click itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  // Whatever is on screen right now, or the still while its video has no frame yet.
  const picture = (): Picture => {
    const video = (watching ? films : previews).current[index];
    if (video && video.readyState >= 2) return video;
    const still = stills.current[index];
    return still?.complete && still.naturalWidth ? still : null;
  };

  // Freeze the current frame on top, then let it fall apart in dither order from the top down.
  const dissolve = () => {
    const canvas = curtain.current;
    const context = canvas?.getContext("2d");
    const from = picture();
    if (!canvas || !context || !from || prefersReducedMotion() || document.fullscreenElement) return;
    cancelAnimationFrame(dissolving.current);
    const { clientWidth: width, clientHeight: height } = canvas;
    canvas.width = width;
    canvas.height = height;
    context.drawImage(from, 0, 0, width, height);
    const cell = Math.max(6, Math.round(width / 80));
    const cols = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const began = performance.now();
    const tick = (now: number) => {
      const k = (now - began) / DISSOLVE;
      if (k >= 1) return context.clearRect(0, 0, width, height);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (bayer(x, y) * 0.5 + (y / rows) * 0.5 < k) context.clearRect(x * cell, y * cell, cell, cell);
        }
      }
      dissolving.current = requestAnimationFrame(tick);
    };
    dissolving.current = requestAnimationFrame(tick);
  };

  const wake = () => {
    setAwake(true);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setAwake(false), REST);
  };

  // play() has to run inside the click itself, or phones block the sound.
  const watch = (i: number, from?: number) => {
    const film = films.current[i];
    if (!film) return;
    if (!watching || i !== index) dissolve();
    films.current.forEach((other) => other !== film && other?.pause());
    if (failed) film.load();
    if (from !== undefined) film.currentTime = from;
    picked.current = true;
    scrolledAway.current = false;
    // The timeline can be in the window while the picture is not.
    if (!inView) screen.current?.scrollIntoView({ block: "center" });
    setFailed(false);
    setIndex(i);
    setTime(from ?? (film.ended ? 0 : film.currentTime));
    setWatching(true);
    film.play().catch(() => {});
    wake();
  };

  const toggle = () => {
    const film = films.current[index];
    if (!watching || film?.paused) watch(index);
    else film?.pause();
  };

  const previewEnded = (i: number) => {
    const next = picked.current ? i : (i + 1) % ads.length;
    const video = previews.current[next];
    dissolve();
    if (video) video.currentTime = 0;
    if (next === i) video?.play().catch(() => {});
    else setIndex(next);
  };

  const backToPreview = () => {
    dissolve();
    setWatching(false);
    setPlaying(false);
    setWaiting(false);
  };

  const resize = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (player.current?.requestFullscreen) return void player.current.requestFullscreen().catch(() => {});
    // iPhones can only make the video itself full screen.
    (films.current[index] as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  };

  const current = ads[index];
  const showControls = !watching || !playing || awake;
  const icon = "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white";

  return (
    <div className="ad-stage">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-sm text-muted">Video ads for my apps</h2>
        <a
          className="group inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink"
          href={current.href}
          rel="noreferrer"
          target="_blank"
        >
          {current.cta}
          <ArrowUpRight className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" size={12} />
        </a>
      </div>

      <div className="relative">
        <ScreenGlow picture={picture} />
        <div className="bezel ad-player relative" ref={player}>
          <div
            className={`ad-screen relative aspect-video overflow-hidden ${showControls ? "" : "cursor-none"}`}
            onPointerLeave={() => setAwake(false)}
            onPointerMove={wake}
            ref={screen}
          >
            {ads.map((ad, i) => (
              <div className={`absolute inset-0 ${i === index ? "" : "invisible"}`} key={ad.title}>
                <video
                  aria-hidden="true"
                  className={`ad-video ${watching ? "invisible" : ""}`}
                  muted
                  onEnded={() => previewEnded(i)}
                  playsInline
                  poster={ad.poster}
                  preload="none"
                  ref={(element) => {
                    previews.current[i] = element;
                  }}
                  src={ad.preview}
                  tabIndex={-1}
                />
                <video
                  aria-label={`${ad.title} ad`}
                  className={`ad-video ${watching && i === index ? "" : "invisible"}`}
                  muted={muted}
                  onEnded={backToPreview}
                  onError={() => {
                    if (i !== index || !watching) return;
                    setFailed(true);
                    backToPreview();
                  }}
                  onPause={() => i === index && setPlaying(false)}
                  onPlaying={() => {
                    setPlaying(true);
                    setWaiting(false);
                  }}
                  onTimeUpdate={(event) => i === index && watching && setTime(event.currentTarget.currentTime)}
                  onWaiting={() => setWaiting(true)}
                  playsInline
                  poster={ad.poster}
                  preload="none"
                  ref={(element) => {
                    films.current[i] = element;
                  }}
                  src={ad.video}
                />
              </div>
            ))}
            <canvas aria-hidden="true" className="pixelated pointer-events-none absolute inset-0 size-full" ref={curtain} />

            {/* The whole screen is a play button for the mouse; the bar below has the same one for everyone else. */}
            <button aria-hidden="true" className="absolute inset-0 cursor-[inherit]" onClick={toggle} tabIndex={-1} type="button" />

            <div
              className={`absolute bottom-3 right-3 flex items-center gap-0.5 rounded-full bg-[#111110]/85 p-1 text-white transition duration-300 ease-out has-[:focus-visible]:translate-y-0 has-[:focus-visible]:opacity-100 sm:bottom-4 sm:right-4 ${watching ? "left-3 sm:left-4" : ""} ${
                showControls ? "" : "pointer-events-none translate-y-1 opacity-0"
              }`}
            >
              {watching ? (
                <>
                  <button aria-label={playing ? "Pause" : "Play"} className={icon} onClick={toggle} type="button">
                    {playing ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
                  </button>
                  <span className="tabular w-8 shrink-0 text-center text-xs text-white/80">{clock(time)}</span>
                  <div className="ad-line mx-2 flex-1" data-waiting={waiting || undefined}>
                    <span style={{ width: `${Math.min(100, (time / current.seconds) * 100)}%` }} />
                    <input
                      aria-label={`${current.title} ad position`}
                      aria-valuetext={`${clock(time)} of ${clock(current.seconds)}`}
                      max={current.seconds - 1}
                      min={0}
                      onChange={(event) => watch(index, Number(event.target.value))}
                      step={1}
                      type="range"
                      value={Math.min(current.seconds - 1, Math.floor(time))}
                    />
                  </div>
                  <span className="tabular w-8 shrink-0 text-center text-xs text-white/60">{clock(current.seconds)}</span>
                  <button aria-label={muted ? "Turn sound on" : "Mute"} className={icon} onClick={() => setMuted(!muted)} type="button">
                    {muted ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}
                  </button>
                  <button aria-label={full ? "Exit full screen" : "Full screen"} className={icon} onClick={resize} type="button">
                    {full ? <CornersIn size={16} /> : <CornersOut size={16} />}
                  </button>
                </>
              ) : (
                <>
                  <button aria-label={moving ? "Pause preview" : "Play preview"} className={icon} onClick={() => setMoving(!moving)} type="button">
                    {moving ? <Pause size={15} weight="fill" /> : <Play size={15} />}
                  </button>
                  <button
                    aria-label={`Watch the ${current.title} ad with sound`}
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-[#f4f3ef] px-3.5 text-[13px] font-medium text-[#161514] transition-colors hover:bg-white sm:px-4"
                    onClick={() => watch(index)}
                    type="button"
                  >
                    <SpeakerHigh size={15} weight="fill" />
                    {failed ? (
                      "Try again"
                    ) : (
                      <span>
                        Watch<span className="hidden sm:inline"> with sound</span>
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>
            <p aria-live="polite" className={failed ? "absolute left-3 top-3 rounded-full bg-[#111110]/85 px-3 py-1.5 text-xs text-white sm:left-4 sm:top-4" : "sr-only"}>
              {failed ? "The ad didn't load. Check your connection." : ""}
            </p>
          </div>

          <div className="grid gap-1.5 px-1 pb-1 pt-2 sm:px-1.5 sm:pb-1.5 sm:pt-2.5" style={{ gridTemplateColumns: `repeat(${ads.length}, minmax(0, 1fr))` }}>
            {ads.map((ad, i) => {
              const active = i === index;
              return (
                <button
                  aria-current={active || undefined}
                  aria-label={`Watch the ${ad.title} ad, ${clock(ad.seconds)}`}
                  className={`group flex min-w-0 items-center gap-2.5 rounded-[15px] p-2 text-left transition-colors duration-300 sm:gap-3 sm:p-2.5 sm:pr-4 ${
                    active ? "bg-line/60" : "hover:bg-line/35"
                  }`}
                  key={ad.title}
                  onClick={() => watch(i)}
                  type="button"
                >
                  <Image
                    alt=""
                    className={`size-8 shrink-0 rounded-lg object-contain transition duration-300 ease-out sm:size-10 ${active ? "" : "opacity-60 group-hover:opacity-100"}`}
                    height={80}
                    src={ad.logo}
                    width={80}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[15px] font-medium leading-5 tracking-tight transition-colors ${active ? "text-ink" : "text-muted group-hover:text-ink"}`}>
                      {ad.title}
                    </span>
                    <span className="hidden truncate text-[13px] leading-5 text-muted sm:block">{ad.line}</span>
                  </span>
                  <span className="tabular shrink-0 text-xs text-faint">{clock(ad.seconds)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
