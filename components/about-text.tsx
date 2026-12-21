"use client";

import { ArrowDown, ArrowUp } from "@phosphor-icons/react";
import { useState } from "react";

export function AboutText({ paragraphs }: { paragraphs: string[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div
        className={`space-y-4 text-[15px] leading-7 text-ink/80 ${open ? "" : "fade-bottom max-h-[8.75rem] overflow-hidden"}`}
        id="about-text"
      >
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <button
        aria-controls="about-text"
        aria-expanded={open}
        className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-ink"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
        {open ? "Show less" : "More about me"}
      </button>
    </div>
  );
}
