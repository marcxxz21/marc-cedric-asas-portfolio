import { ArrowLeft, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { PhotoStack } from "@/components/photo-stack";
import { AchievementList, ExperienceList, SectionHead, SiteFooter } from "@/components/shared";
import { about, aboutPhotos, achievements, profile } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: `About · ${profile.name}`,
  description: about[0]
};

export default function AboutPage() {
  return (
    <main className="rise mx-auto w-full max-w-[600px] px-5 pb-40 pt-10 sm:pt-16 lg:pt-24">
      <header>
        <Link className="group inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink" href="/">
          <ArrowLeft className="transition group-hover:-translate-x-0.5" size={14} />
          Home
        </Link>
        <h1 className="mt-4 text-[32px] font-medium leading-tight tracking-tight sm:text-[38px]">More about me</h1>
      </header>

      <section className="mt-12">
        <PhotoStack photos={aboutPhotos} />
      </section>

      <section className="mt-12">
        <h2 className="text-[22px] font-medium leading-tight tracking-tight">{profile.name}</h2>
        <p className="text-[15px] text-muted">
          {profile.headline} <span className="text-faint">({profile.focus})</span> · {profile.company}
        </p>
        <div className="mt-5 space-y-4 text-[15px] leading-7 text-ink/80">
          {about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <a
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-raised px-4 py-2 text-sm transition hover:border-ink/25 active:scale-[0.97]"
          href={`mailto:${profile.email}`}
        >
          <EnvelopeSimple size={15} />
          Get in touch
        </a>
      </section>

      <section className="mt-20">
        <SectionHead title="Experience" />
        <ExperienceList />
      </section>

      <section className="mt-16 scroll-mt-24" id="achievements">
        <SectionHead meta={String(achievements.length).padStart(2, "0")} title="Achievements" />
        <AchievementList />
      </section>

      <SiteFooter />
    </main>
  );
}
