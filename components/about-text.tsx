import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

// Home shows the first paragraph of the bio; the full story lives on /about.
export function AboutText({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div>
      <p className="text-[15px] leading-7 text-ink/80">{paragraphs[0]}</p>
      <Link
        className="group mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-ink"
        href="/about"
      >
        More about me
        <ArrowRight className="transition group-hover:translate-x-0.5" size={13} />
      </Link>
    </div>
  );
}
