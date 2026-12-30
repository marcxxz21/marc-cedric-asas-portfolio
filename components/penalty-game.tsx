"use client";

import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { createPenalty, type Ending, type Result } from "@/components/penalty/engine";
import { setSound } from "@/components/penalty/sound";
import { NAME_MAX } from "@/lib/penalty-name";
import type { Entry } from "@/lib/penalty-store";

const BEST = "penalty-best";
const NAME = "penalty-name";
const ENDINGS: Record<Exclude<Ending, "goal">, string> = {
  save: "He read it",
  post: "Off the post",
  wide: "Just wide",
  over: "Over the bar, too much power",
  slow: "The clock ran out"
};

function recall(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse. The game still works.
  }
}

type Ticket = { ticket: string; seed: number; at: number };

const quiet = "text-xs text-faint transition hover:text-ink";
const solid = "rounded-full bg-ink px-4 py-2 text-[13px] text-[var(--bg)] transition hover:opacity-85 disabled:opacity-50";

export function PenaltyGame() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<ReturnType<typeof createPenalty> | null>(null);
  const ticket = useRef<Promise<Ticket | null> | null>(null); // for the next run
  const played = useRef<string | null>(null); // the ticket of the run in play
  const starting = useRef(false);
  const [phase, setPhase] = useState<"idle" | "play" | "over">("idle");
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [aimed, setAimed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [top, setTop] = useState<Entry[] | null>(null);
  const [mine, setMine] = useState(-1); // the row just saved
  const [name, setName] = useState("");
  const [saving, setSaving] = useState<"no" | "busy" | "done">("no");
  const [error, setError] = useState("");
  const [sound, setSoundOn] = useState(false);

  // Each run needs its own ticket from the server. Without one the game still plays, just unranked.
  function getTicket() {
    ticket.current = (async () => {
      try {
        const response = await fetch("/api/penalty", { cache: "no-store", signal: AbortSignal.timeout(5000) });
        const data = await response.json();
        setTop(data.on ? data.top : null);
        return data.on ? { ticket: data.ticket, seed: data.seed, at: Date.now() } : null;
      } catch {
        setTop(null);
        return null;
      }
    })();
    return ticket.current;
  }

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    setBest(Number(recall(BEST)) || 0);
    setName(recall(NAME) ?? "");
    const created = createPenalty(element, {
      onStreak: setStreak,
      onAim: () => setAimed(true),
      onOver: (ended) => {
        setResult(ended);
        setPhase("over");
        setBest((old) => {
          if (ended.streak <= old) return old;
          remember(BEST, String(ended.streak));
          return ended.streak;
        });
      }
    });
    game.current = created;
    // Ask for the leaderboard only when someone scrolls this far.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      void getTicket();
    }, { rootMargin: "200px" });
    near.observe(element);
    return () => {
      near.disconnect();
      created.destroy();
    };
  }, []);

  useEffect(() => game.current?.showBoard(top, mine), [top, mine]);

  async function play() {
    if (starting.current) return;
    starting.current = true;
    // Usually ready already. If the server is slow, start anyway after a moment, unranked.
    const patience = new Promise<null>((done) => setTimeout(() => done(null), 1500));
    let next = await Promise.race([ticket.current ?? getTicket(), patience]);
    // A page left open for an hour needs a fresh one, so the run isn't too old to save.
    if (next && Date.now() - next.at > 3600000) next = await Promise.race([getTicket(), patience]);
    starting.current = false;
    played.current = next?.ticket ?? null;
    setResult(null);
    setSaving("no");
    setError("");
    setMine(-1);
    setPhase("play");
    game.current?.start(next?.seed ?? Math.floor(Math.random() * 2 ** 31), best);
    canvas.current?.focus({ preventScroll: true });
    canvas.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    // Line up the ticket for the run after this one.
    void getTicket();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!result || !played.current || saving !== "no") return;
    setSaving("busy");
    setError("");
    try {
      const response = await fetch("/api/penalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket: played.current, kicks: result.kicks, name })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      remember(NAME, data.name);
      setTop(data.top);
      setSaving("done");
      // Equal streaks rank by who got there first, so the newest match is the last one.
      setMine((data.top as Entry[]).findLastIndex((entry) => entry.name === data.name && entry.streak === data.streak));
    } catch (problem) {
      setError(problem instanceof Error && problem.message ? problem.message : "Couldn't save it. Try again.");
      setSaving("no");
    }
  }

  const ranks = result && result.streak > 0 && played.current && top && (top.length < 10 || result.streak > top[top.length - 1].streak);

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-sm text-muted">Penalty streak</h2>
        <p className="tabular text-xs text-faint">{best > 0 ? `Your best: ${best}` : "How many can you score in a row?"}</p>
      </div>

      <div className="relative select-none">
        <canvas
          aria-label="Penalty game. Use the left and right arrow keys to aim, hold space for power and let go to shoot."
          className={`penalty-pitch ${phase === "play" ? "penalty-live" : ""}`}
          ref={canvas}
          role="img"
          tabIndex={phase === "play" ? 0 : -1}
        />
        {phase !== "play" && (
          <div className="absolute bottom-[5%] left-1/2 ml-7">
            <button className={solid} onClick={play} type="button">
              {phase === "over" ? "Play again" : "Play"}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 flex min-h-5 items-start justify-between gap-4">
        <p aria-live="polite" className="text-[13px] text-muted">
          {phase === "over" && result
            ? `${ENDINGS[result.ending as Exclude<Ending, "goal">]}. ${result.streak === 0 ? "No goals this time." : `${result.streak} in a row.`}`
            : phase === "play" && streak === 0
              ? aimed
                ? "Longer is harder and higher. Bend your swipe to curve the ball."
                : "Drag up from the ball to where you want to shoot, then let go."
              : phase === "play"
                ? ""
                : "One miss and you start again."}
        </p>
        <button
          aria-pressed={sound}
          className={`inline-flex shrink-0 items-center gap-1.5 ${quiet}`}
          onClick={() => {
            setSound(!sound);
            setSoundOn(!sound);
          }}
          type="button"
        >
          {sound ? <SpeakerHigh size={13} /> : <SpeakerSlash size={13} />}
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>

      {phase === "over" && ranks && saving !== "done" && (
        <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={save}>
          <label className="text-[13px]" htmlFor="penalty-name">
            Top 10 streak. Your name:
          </label>
          <input
            autoCapitalize="words"
            autoComplete="off"
            className="w-40 rounded-lg border border-line bg-[var(--raised)] px-3 py-1.5 text-base"
            id="penalty-name"
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            placeholder={`Up to ${NAME_MAX} letters`}
            spellCheck={false}
            value={name}
          />
          <button className={solid} disabled={!name.trim() || saving === "busy"} type="submit">
            {saving === "busy" ? "Saving" : "Save"}
          </button>
          {!error && name.length >= NAME_MAX && <p className="w-full text-xs text-faint" role="status">{`That's the limit, ${NAME_MAX} letters. A nickname works too.`}</p>}
          {error && <p className="w-full text-[13px] text-muted" role="alert">{error}</p>}
        </form>
      )}

      {/* The canvas draws the top 10. This is the same list for screen readers. */}
      {top && phase !== "play" && (
        <ol aria-label="Top 10 streaks" className="sr-only">
          {top.map((entry, i) => (
            <li key={i}>{`${entry.name}, ${entry.streak} in a row`}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
