import { ArrowRight, ArrowUpRight, Buildings, Certificate, GithubLogo, MapPin } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { AboutText } from "@/components/about-text";
import { AdStage } from "@/components/ad-stage";
import { FeatureCarousel } from "@/components/feature-carousel";
import { GalleryStrip } from "@/components/gallery-strip";
import { GithubGrid } from "@/components/github-grid";
import { PenaltyGame } from "@/components/penalty-game";
import { ProjectList } from "@/components/project-list";
import { AchievementList, ExperienceList, SectionHead, SiteFooter } from "@/components/shared";
import { CountUp } from "@/components/effects/count-up";
import { DitherMesh } from "@/components/effects/dither-mesh";
import { PixelAvatar } from "@/components/effects/pixel-avatar";
import { PixelMotif } from "@/components/effects/pixel-motif";
import {
  achievements,
  about,
  certification,
  featured,
  type Featured,
  profile,
  projects,
  research,
  techStack
} from "@/lib/portfolio-data";

function Stat({ value, label, href }: { value: React.ReactNode; label: string; href?: string }) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="tabular text-[26px] leading-none tracking-tight">{value}</span>
        {href ? (
          <ArrowUpRight className="mt-0.5 text-faint transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" size={13} />
        ) : null}
      </span>
      <span className="mt-2 block text-[13px] text-muted">{label}</span>
    </>
  );
  return href ? (
    <a className="group block" href={href}>
      {body}
    </a>
  ) : (
    <div>{body}</div>
  );
}

function FeatureCard({ item }: { item: Featured }) {
  // On phones these sit in clear space beside the text instead of behind it.
  const phoneClass = { candles: "motif-face", shark: "motif-face", covey: "motif-slim", scanner: "motif-face", ming: "motif-face motif-host" }[item.motif as string] ?? "";
  const { light } = item;
  const style = {
    "--dark-bg": item.palette[0],
    "--dark-ink": item.ink,
    "--dark-soft": item.soft,
    "--light-bg": light.palette[0],
    "--light-ink": light.ink,
    "--light-soft": light.soft
  } as React.CSSProperties;
  const body = (
    <>
      <DitherMesh className="mesh-fade absolute inset-0 h-full w-full opacity-80" colors={item.palette} lightColors={light.palette} />
      {/* Wider screens: beside the text on the right. Phones: behind the text, faded toward it. */}
      <PixelMotif
        className={`motif-backdrop ${phoneClass} absolute inset-y-3 right-4 h-[calc(100%-1.5rem)] w-[62%] sm:right-10 sm:w-[34%]`}
        ink={item.ink}
        lightInk={light.ink}
        motif={item.motif}
      />
      <div className={`relative max-w-[56%] max-sm:max-w-none ${["candles", "scanner", "ming"].includes(item.motif) ? "max-sm:pr-28" : phoneClass ? "max-sm:pr-24" : item.href ? "max-sm:pr-7" : ""}`}>
        <p className="text-xs text-[var(--f-soft)]">{item.eyebrow}</p>
        <h3 className="mt-1.5 text-[17px] font-medium tracking-tight">{item.title}</h3>
        <p className="mt-1 text-[13px] leading-5 text-[var(--f-soft)]">{item.detail}</p>
        <p className="tabular mt-2 text-xs text-[var(--f-ink)]/80">{item.meta}</p>
      </div>
      {item.href ? (
        // On phones a face fills the right side, so its arrow moves up to the corner.
        <ArrowRight
          className={`feature-arrow absolute right-5 top-1/2 -translate-y-1/2 ${phoneClass.startsWith("motif-face") ? "max-sm:top-5" : ""}`}
          size={16}
        />
      ) : null}
    </>
  );
  const className = "feature lift relative block min-h-[128px] overflow-hidden rounded-2xl border p-5";
  return item.href ? (
    <a className={className} href={item.href} rel="noreferrer" style={style} target="_blank">
      {body}
    </a>
  ) : (
    <article className={className} style={style}>
      {body}
    </article>
  );
}

export default function Home() {
  const stackCount = techStack.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <main className="rise mx-auto w-full max-w-[600px] px-5 pb-40 pt-10 sm:pt-16 lg:pt-24">
          <section className="scroll-mt-24" id="about">
            <div className="grid items-center gap-7 sm:grid-cols-[200px_1fr]">
              <PixelAvatar alt={profile.name} src={profile.avatarUrl} />
              <div className="min-w-0">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <h1 className="text-[22px] font-medium leading-tight tracking-tight">{profile.name}</h1>
                    <p className="text-[15px] text-muted">
                      {profile.headline} <span className="text-faint">({profile.focus})</span>
                    </p>
                  </div>
                  <a
                    aria-label="GitHub profile"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-line text-muted transition hover:border-ink/25 hover:text-ink"
                    href={profile.github}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <GithubLogo size={16} />
                  </a>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <Buildings size={13} />
                    {profile.company}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} />
                    {profile.location}
                  </span>
                </p>
                <div className="mt-4">
                  <AboutText paragraphs={about} />
                </div>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 sm:gap-8">
              <Stat href="#projects" label="Projects and research" value={<CountUp value={projects.length + research.length} />} />
              <Stat
                href="#projects"
                label="Live apps"
                value={<CountUp delay={620} value={projects.filter((project) => project.live).length} />}
              />
              <Stat
                label={`${certification.issuer} ${certification.title}`}
                value={
                  <span className="inline-flex items-center gap-2">
                    {certification.badge ? (
                      <Image alt="DataCamp Certified Data Engineer badge" className="h-[30px] w-auto" height={60} src={certification.badge} width={49} />
                    ) : (
                      <Certificate className="text-accent" size={24} />
                    )}
                    <span className="text-[17px] sm:text-[26px]">Certified</span>
                  </span>
                }
              />
            </div>
          </section>

          <section className="mt-12 scroll-mt-24" id="featured">
            <FeatureCarousel title="Featured">
              {featured.map((item) => (
                <FeatureCard item={item} key={item.title} />
              ))}
            </FeatureCarousel>
          </section>

          <section className="mt-16 scroll-mt-24" id="ads">
            <AdStage />
          </section>

          <section className="mt-20 scroll-mt-24" id="experience">
            <SectionHead title="Experience" />
            <ExperienceList />
          </section>

          <section className="mt-16 scroll-mt-24" id="achievements">
            <SectionHead meta={achievements.length} title="Achievements" />
            <AchievementList />
          </section>

          <section className="mt-20 scroll-mt-24" id="projects">
            <SectionHead meta={projects.length} title="Projects" />
            <ProjectList initial={3} items={projects} square />
          </section>

          <section className="mt-16 scroll-mt-24" id="research">
            <SectionHead meta={research.length} title="Research" />
            <ProjectList initial={2} items={research} />
          </section>

          <section className="mt-20 scroll-mt-24" id="stack">
            <SectionHead meta={`${stackCount} tools`} title="Stack" />
            <dl className="divide-y divide-line border-t border-line">
              {techStack.map((group) => (
                <div className="grid gap-1 py-3 sm:grid-cols-[170px_1fr] sm:gap-4" key={group.group}>
                  <dt className="text-sm text-muted">{group.group}</dt>
                  <dd className="text-sm leading-6">{group.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-20 scroll-mt-24" id="gallery">
            <SectionHead title="Gallery" />
            <div className="mt-3">
              <GalleryStrip />
            </div>
          </section>

          <section className="mt-20 scroll-mt-24" id="github">
            <GithubGrid />
          </section>

          <section className="mt-16 scroll-mt-24" id="penalty">
            <PenaltyGame />
          </section>

          <SiteFooter />
    </main>
  );
}
