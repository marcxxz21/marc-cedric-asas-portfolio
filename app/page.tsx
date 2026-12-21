import { ArrowUpRight, GithubLogo, MapPin } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { AboutText } from "@/components/about-text";
import { GalleryStrip } from "@/components/gallery-strip";
import { ProjectList } from "@/components/project-list";
import { Sidebar } from "@/components/sidebar";
import { Starfield } from "@/components/starfield";
import { ClickBurst } from "@/components/effects/click-burst";
import { CountUp } from "@/components/effects/count-up";
import { DitherAvatar } from "@/components/effects/dither-avatar";
import { DitherMesh } from "@/components/effects/dither-mesh";
import { DitherReveal } from "@/components/effects/dither-reveal";
import { PixelClouds } from "@/components/effects/pixel-clouds";
import {
  about,
  capstones,
  experience,
  profile,
  projects,
  research,
  socials,
  techStack
} from "@/lib/portfolio-data";

function SectionHead({ title, meta }: { title: string; meta?: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-4">
      <h2 className="text-sm text-muted">{title}</h2>
      {meta ? <span className="tabular text-xs text-faint">{meta}</span> : null}
    </div>
  );
}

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

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-md bg-[var(--card-chip)] px-2 py-1 font-mono text-[11px] text-[var(--card-ink)]">
      {children}
    </span>
  );
}

function Capstones() {
  const { genai, de, infra } = capstones;
  const maxRows = Math.max(...de.layers.map((layer) => layer.rows));
  const layerColor: Record<string, string> = { Bronze: "#b07a45", Silver: "#9ea3a8", Gold: "#c9a43a" };

  return (
    <div className="space-y-3">
      <article className="capstone card-genai lift relative grid gap-6 overflow-hidden rounded-2xl p-5 sm:grid-cols-[1fr_auto] sm:p-6">
        <DitherMesh
          className="mesh-fade absolute inset-y-0 right-0 h-full w-3/5 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
          colors={["#1f3d34", "#2c5a4b", "#4d8a73"]}
        />
        <div className="relative">
          <p className="text-xs text-[var(--card-soft)]">{genai.label}</p>
          <h3 className="mt-2 text-lg font-medium leading-snug tracking-tight">{genai.title}</h3>
          <p className="mt-2 max-w-md text-[13px] leading-5 text-[var(--card-soft)]">{genai.detail}</p>
        </div>
        <div className="relative flex flex-row items-end justify-between gap-4 sm:flex-col sm:items-end">
          <div aria-hidden="true" className="flex gap-1.5">
            {genai.citations.map((citation) => (
              <Chip key={citation}>{citation}</Chip>
            ))}
          </div>
          <p className="text-right">
            <span className="tabular block text-3xl leading-none tracking-tight">{genai.metric}</span>
            <span className="mt-1 block text-xs text-[var(--card-soft)]">{genai.metricLabel}</span>
          </p>
        </div>
      </article>

      <div className="grid gap-3 sm:grid-cols-2">
        <article className="capstone card-de lift flex flex-col rounded-2xl p-5">
          <p className="text-xs text-[var(--card-soft)]">{de.label}</p>
          <h3 className="mt-2 font-medium leading-snug tracking-tight">{de.title}</h3>
          <div className="mt-4 space-y-1.5" role="img" aria-label="Rows per layer: bronze 416, silver 207, gold 207">
            {de.layers.map((layer) => (
              <div className="flex items-center gap-2" key={layer.name}>
                <span className="w-11 text-[11px] text-[var(--card-soft)]">{layer.name}</span>
                <span
                  className="grow-bar h-2 rounded-full"
                  style={{ width: `${(layer.rows / maxRows) * 70}%`, background: layerColor[layer.name] }}
                />
                <span className="tabular text-[11px] text-[var(--card-soft)]">{layer.rows}</span>
              </div>
            ))}
          </div>
          <p className="mt-auto pt-5">
            <span className="tabular text-2xl leading-none tracking-tight">{de.metric}</span>
            <span className="ml-2 text-xs text-[var(--card-soft)]">{de.metricLabel}</span>
          </p>
        </article>

        <article className="capstone card-infra lift flex flex-col rounded-2xl p-5">
          <p className="text-xs text-[var(--card-soft)]">{infra.label}</p>
          <h3 className="mt-2 font-medium leading-snug tracking-tight">{infra.title}</h3>
          <p className="mt-2 text-[13px] leading-5 text-[var(--card-soft)]">{infra.detail}</p>
          <div className="mt-auto pt-5">
            <p>
              <span className="tabular text-2xl leading-none tracking-tight">{infra.metric}</span>
              <span className="ml-2 text-xs text-[var(--card-soft)]">{infra.metricLabel}</span>
            </p>
            <div
              aria-label="38% of the monthly budget"
              className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--card-chip)]"
              role="img"
            >
              <div className="grow-bar h-full rounded-full bg-[var(--card-ink)]" style={{ width: `${infra.budgetShare * 100}%` }} />
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export default function Home() {
  const stackCount = techStack.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <DitherReveal />
      <Starfield />
      <PixelClouds />
      <ClickBurst />
      <Sidebar />
      <div className="main-shift relative z-[1]">
        <main className="rise mx-auto w-full max-w-[600px] px-5 pb-40 pt-10 sm:pt-16 lg:pt-24">
          <section className="scroll-mt-24" id="about">
            <div className="grid items-center gap-7 sm:grid-cols-[200px_1fr]">
              <DitherAvatar alt={profile.name} dither="/images/profile-dither.png" src={profile.avatarUrl} />
              <div className="min-w-0">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <h1 className="text-[22px] font-medium leading-tight tracking-tight">{profile.name}</h1>
                    <p className="text-[15px] text-muted">{profile.headline}</p>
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
                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-faint">
                  <MapPin size={13} />
                  {profile.location}
                </p>
                <div className="mt-4">
                  <AboutText paragraphs={about} />
                </div>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 sm:gap-8">
              <Stat href="#projects" label="Projects shipped" value={<CountUp value={projects.length + research.length} />} />
              <Stat href="#bootcamp" label="TM capstones" value={<CountUp delay={620} value={3} />} />
              <Stat
                label="Data Engineer Associate"
                value={
                  <span className="inline-flex items-center gap-2">
                    <Image
                      alt=""
                      className="h-[26px] w-auto"
                      height={52}
                      src="/images/data-engineer-associate-badge.png"
                      width={42}
                    />
                    <span className="text-[17px] sm:text-[26px]">Certified</span>
                  </span>
                }
              />
            </div>
          </section>

          <section className="mt-14 scroll-mt-24" id="bootcamp">
            <SectionHead meta="Oct to Dec 2026" title="Thinking Machines engineering bootcamp" />
            <div className="mt-3">
              <Capstones />
            </div>
          </section>

          <section className="mt-20 scroll-mt-24" id="experience">
            <SectionHead title="Experience" />
            <ul className="divide-y divide-line border-t border-line">
              {experience.map((item) => (
                <li className="flex items-baseline justify-between gap-4 py-3" key={item.role} title={item.detail}>
                  <p className="min-w-0 text-[15px]">
                    <span className="font-medium tracking-tight">{item.role}</span>
                    <span className="text-muted"> · {item.company}</span>
                  </p>
                  <span className="shrink-0 text-xs text-faint">{item.period}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-20 scroll-mt-24" id="projects">
            <SectionHead meta={String(projects.length).padStart(2, "0")} title="Projects" />
            <ProjectList initial={3} items={projects} />
          </section>

          <section className="mt-16 scroll-mt-24" id="research">
            <SectionHead meta={String(research.length).padStart(2, "0")} title="Research" />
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

          <footer className="mt-20 flex flex-col gap-3 border-t border-line pt-6 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; 2026 {profile.name}</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
              <a className="transition hover:text-ink" href={`mailto:${profile.email}`}>
                Email
              </a>
              {socials.map((social) => (
                <a className="transition hover:text-ink" href={social.href} key={social.label} rel="noreferrer" target="_blank">
                  {social.label}
                </a>
              ))}
            </nav>
          </footer>
        </main>
      </div>
    </>
  );
}
