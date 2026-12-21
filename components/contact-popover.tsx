"use client";

import { Check, Copy, EnvelopeSimple, PaperPlaneTilt } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/portfolio-data";

export function ContactPopover({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  return (
    <div className="relative" ref={root}>
      <button
        aria-expanded={open}
        aria-label="Contact"
        className={`flex w-full items-center gap-2.5 rounded-full border border-line bg-raised text-sm text-ink transition hover:border-ink/25 active:scale-[0.97] ${
          compact ? "size-9 justify-center" : "px-3.5 py-2"
        }`}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <EnvelopeSimple size={16} />
        {compact ? null : "Contact"}
      </button>

      {open ? (
        <div className="pop-in absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-line bg-raised grain p-4 shadow-panel">
          <p className="text-sm font-medium">Say hello</p>
          <p className="mt-1 text-[13px] leading-5 text-muted">
            Open to data engineering work, collaborations and talks.
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-[13px]">{profile.email}</span>
            <button
              aria-label={copied ? "Email copied" : "Copy email address"}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-line/60 hover:text-ink"
              onClick={copy}
              type="button"
            >
              {copied ? <Check className="text-accent" size={15} /> : <Copy size={15} />}
            </button>
          </div>
          <a
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-ink px-3 py-2 text-sm font-medium text-bg transition hover:opacity-85"
            href={`mailto:${profile.email}`}
          >
            <PaperPlaneTilt size={15} />
            Write an email
          </a>
        </div>
      ) : null}
    </div>
  );
}
