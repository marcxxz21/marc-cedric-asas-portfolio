import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

// Home shows the start of the bio, faded; the full story lives on /about.
export function AboutText({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div>
      <div className="fade-bottom max-h-[8.75rem] space-y-4 overflow-hidden text-[15px] leading-7 text-ink/80">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <Link
        className="group mt-2 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-ink"
        href="/about"
      >
        More about me
        <ArrowRight className="transition group-hover:translate-x-0.5" size={13} />
      </Link>
    </div>
  );
}
