"use client";

import { ArrowUpRight, Atom, Club, Database, Dna, Eye } from "@phosphor-icons/react";
import Image from "next/image";
import { useState } from "react";
import type { Project } from "@/lib/portfolio-data";
import { PixelThumb } from "@/components/effects/pixel-thumb";

const icons = { atom: Atom, cards: Club, database: Database, dna: Dna, eye: Eye };

// Projects use square logo tiles; research keeps the wider pixel scenes.
function Thumb({ project, square }: { project: Project; square: boolean }) {
  const tile = `shrink-0 overflow-hidden border border-line transition duration-500 ease-out group-hover:scale-105 ${
    square ? "h-12 w-12 rounded-xl" : "h-11 w-16 rounded-lg"
  }`;
  if (project.logo) {
    return (
      <div className={`relative bg-raised ${tile}`}>
        <Image alt="" className="object-cover" fill sizes="96px" src={project.logo} />
      </div>
    );
  }
  if (project.scene) {
    return (
      <div className={tile}>
        <PixelThumb scene={project.scene} />
      </div>
    );
  }
  const Icon = icons[project.icon ?? "database"];
  return (
    <div className={`flex items-center justify-center bg-raised text-muted ${tile}`}>
      <Icon size={square ? 24 : 20} weight="light" />
    </div>
  );
}

export function ProjectList({ items, initial, square = false }: { items: Project[]; initial: number; square?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, initial);
  const hidden = items.length - initial;

  return (
    <div>
      <ul className="divide-y divide-line border-t border-line">
        {shown.map((project) => {
          const row = "group -mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5";
          const body = (
            <>
              <Thumb project={project} square={square} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[15px] font-medium tracking-tight">
                  <span className="truncate">{project.title}</span>
                  {project.href ? (
                    <ArrowUpRight
                      className="shrink-0 -translate-x-1 text-faint opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                      size={13}
                    />
                  ) : null}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-muted">{project.summary}</p>
              </div>
              <span className="hidden shrink-0 text-xs text-faint sm:block">
                {project.live ? `${project.kind} · Live` : project.kind}
              </span>
            </>
          );
          return (
            <li key={project.title}>
              {project.href ? (
                <a className={`${row} transition hover:bg-line/35`} href={project.href} rel="noreferrer" target="_blank">
                  {body}
                </a>
              ) : (
                <div className={row}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      {hidden > 0 ? (
        <div className="mt-4 flex justify-center">
          <button
            aria-expanded={expanded}
            className="rounded-full border border-line px-4 py-1.5 text-[13px] text-ink transition hover:border-ink/25"
            onClick={() => setExpanded((value) => !value)}
            type="button"
          >
            {expanded ? "Show less" : `+ ${hidden} more`}
          </button>
        </div>
      ) : null}
    </div>
  );
}
