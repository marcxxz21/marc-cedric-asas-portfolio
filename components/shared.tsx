import { experience, profile, socials } from "@/lib/portfolio-data";

export function SectionHead({ title, meta }: { title: string; meta?: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-4">
      <h2 className="text-sm text-muted">{title}</h2>
      {meta ? <span className="tabular text-xs text-faint">{meta}</span> : null}
    </div>
  );
}

export function ExperienceList() {
  return (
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
