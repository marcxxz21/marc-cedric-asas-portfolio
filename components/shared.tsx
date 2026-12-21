import { Medal, Trophy } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { achievements, experience, profile, socials } from "@/lib/portfolio-data";

export function SectionHead({ title, meta }: { title: string; meta?: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-4">
      <h2 className="text-sm text-muted">{title}</h2>
      {meta ? <span className="tabular text-xs text-faint">{meta}</span> : null}
    </div>
  );
}

// Logos with black parts that would vanish on the dark theme get a white disc there.
const needsBacking = new Set(["/images/logos/dost-sei.svg"]);

// The organisation's own logo, transparent, straight on the page.
function LogoTile({ src, alt }: { src: string; alt: string }) {
  return (
    <span
      className={`relative inline-flex size-8 shrink-0 items-center justify-center transition duration-300 ease-out group-hover:-rotate-6 group-hover:scale-110 ${
        needsBacking.has(src) ? "logo-backing" : ""
      }`}
    >
      <Image alt={alt} className="size-full object-contain" height={64} src={src} unoptimized width={64} />
    </span>
  );
}

export function ExperienceList() {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {experience.map((item) => (
        <li className="group flex items-center gap-3 py-3" key={item.role} title={item.detail}>
          {item.logo ? <LogoTile alt={`${item.company} logo`} src={item.logo} /> : null}
          <p className="min-w-0 flex-1 text-[15px]">
            <span className="font-medium tracking-tight">{item.role}</span>
            <span className="text-muted"> · {item.company}</span>
          </p>
          <span className="shrink-0 text-xs text-faint">{item.period}</span>
        </li>
      ))}
    </ul>
  );
}

export function AchievementList() {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {achievements.map((item) => {
        const Icon = item.kind === "honor" ? Medal : Trophy;
        return (
          <li className="group flex items-center gap-3 py-3" key={item.title + item.context}>
            {item.logo ? (
              <LogoTile alt={`${item.context} logo`} src={item.logo} />
            ) : (
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-accent transition duration-300 ease-out group-hover:-rotate-6 group-hover:scale-105">
                <Icon size={16} weight="duotone" />
              </span>
            )}
            <p className="min-w-0 flex-1 text-[15px]">
              <span className="font-medium tracking-tight">{item.title}</span>
              <span className="text-muted"> · {item.context}</span>
            </p>
            {item.year ? <span className="shrink-0 text-xs text-faint">{item.year}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function SiteFooter() {
  return (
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
  );
}
