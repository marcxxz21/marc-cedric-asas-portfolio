"use client";

import {
  Briefcase,
  FilmSlate,
  GithubLogo,
  GraduationCap,
  GridFour,
  IdentificationCard,
  ImageSquare,
  InstagramLogo,
  LinkedinLogo,
  List,
  PushPin,
  SidebarSimple,
  SoccerBall,
  SquaresFour,
  Stack,
  Trophy,
  User,
  X
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ContactPopover } from "@/components/contact-popover";
import { ThemeToggle } from "@/components/theme-toggle";
import { achievements, ads, featured, profile, projects, research, techStack } from "@/lib/portfolio-data";

const sections = [
  { id: "about", label: "About", icon: User },
  { id: "featured", label: "Featured", icon: PushPin, count: featured.length },
  { id: "ads", label: "Video ads", icon: FilmSlate, count: ads.length },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "achievements", label: "Achievements", icon: Trophy, count: achievements.length },
  { id: "projects", label: "Projects", icon: SquaresFour, count: projects.length },
  { id: "research", label: "Research", icon: GraduationCap, count: research.length },
  { id: "stack", label: "Stack", icon: Stack, count: techStack.reduce((sum, group) => sum + group.items.length, 0) },
  { id: "gallery", label: "Gallery", icon: ImageSquare },
  { id: "github", label: "Activity", icon: GridFour },
  { id: "penalty", label: "Penalty game", icon: SoccerBall }
];

const elsewhere = [
  { label: "GitHub", href: "https://github.com/marcxxz21", icon: GithubLogo },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/marc-cedric-asas-3a2a1036a/", icon: LinkedinLogo },
  { label: "Instagram", href: "https://www.instagram.com/marc.xxz/", icon: InstagramLogo }
];

function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState("about");
  useEffect(() => {
    if (!enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [enabled]);
  return enabled ? active : "";
}

function LocalTime() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("en-PH", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: profile.timezone
      }).format(new Date());
    setTime(format());
    const timer = setInterval(() => setTime(format()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="tabular text-xs text-faint" title="Local time in Manila">
      {time ?? "GMT+8"}
    </span>
  );
}

function NavContent({
  collapsed,
  onNavigate,
  onToggle,
  closeIcon
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggle: () => void;
  closeIcon?: boolean;
}) {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const active = useActiveSection(onHome);
  const itemClass = (isActive: boolean) =>
    `group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition [@media(max-height:820px)]:py-1.5 ${
      isActive ? "bg-line/60 text-ink" : "text-muted hover:bg-line/40 hover:text-ink"
    } ${collapsed ? "justify-center" : ""}`;

  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center px-2 pt-1 ${collapsed ? "justify-center" : "justify-between"}`}>
        {collapsed ? null : (
          <Link className="text-[15px] font-medium tracking-tight" href="/" onClick={onNavigate}>
            {profile.name}
          </Link>
        )}
        <button
          aria-label={closeIcon ? "Close menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-line/50 hover:text-ink"
          onClick={onToggle}
          type="button"
        >
          {closeIcon ? <X size={17} /> : <SidebarSimple size={17} />}
        </button>
      </div>

      <div className={`mt-5 ${collapsed ? "flex justify-center" : ""}`}>
        <ContactPopover compact={collapsed} />
      </div>

      <nav aria-label="Sections" className="mt-5 space-y-0.5">
        {sections.map(({ id, label, icon: Icon, count }) => (
          <a
            aria-current={active === id ? "true" : undefined}
            className={itemClass(active === id)}
            href={onHome ? `#${id}` : `/#${id}`}
            key={id}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
          >
            <Icon size={16} />
            {collapsed ? null : (
              <>
                <span className="flex-1">{label}</span>
                {count ? <span className="tabular text-[11px] text-faint">{count}</span> : null}
              </>
            )}
          </a>
        ))}
      </nav>

      <Link
        aria-current={pathname === "/about" ? "page" : undefined}
        className={`${itemClass(pathname === "/about")} mt-0.5`}
        href="/about"
        onClick={onNavigate}
        title={collapsed ? "More about me" : undefined}
      >
        <IdentificationCard size={16} />
        {collapsed ? null : <span className="flex-1">More about me</span>}
      </Link>

      {collapsed ? null : <p className="mt-6 px-2.5 text-xs text-faint">Elsewhere</p>}
      <nav aria-label="Elsewhere" className={`space-y-0.5 ${collapsed ? "mt-6 border-t border-line pt-4" : "mt-2"}`}>
        {elsewhere.map(({ label, href, icon: Icon }) => (
          <a
            className={itemClass(false)}
            href={href}
            key={label}
            rel="noreferrer"
            target="_blank"
            title={collapsed ? label : undefined}
          >
            <Icon size={16} />
            {collapsed ? null : <span>{label}</span>}
          </a>
        ))}
      </nav>

      <div
        className={`mt-auto flex items-center border-t border-line px-2 pt-3 ${
          collapsed ? "flex-col gap-2" : "justify-between"
        }`}
      >
        {collapsed ? null : <LocalTime />}
        <ThemeToggle />
      </div>
    </div>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("sidebar") === "collapsed");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "open";
  }, [collapsed]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
  }, [mobileOpen]);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem("sidebar", next ? "collapsed" : "open");
  }

  return (
    <>
      <aside
        className={`bezel fixed bottom-3 left-3 top-3 z-30 hidden transition-[width] duration-300 ease-out lg:block ${
          collapsed ? "w-[80px]" : "w-[248px]"
        }`}
      >
        <div className="bezel-inner">
          <NavContent collapsed={collapsed} onToggle={toggleCollapsed} />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link className="text-[15px] font-medium tracking-tight" href="/">
          {profile.name}
        </Link>
        <button
          aria-expanded={mobileOpen}
          aria-label="Open menu"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-ink"
          onClick={() => setMobileOpen(true)}
          type="button"
        >
          <List size={18} />
        </button>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            type="button"
          />
          <aside className="bezel absolute bottom-3 left-3 top-3 w-[270px]">
            <div className="bezel-inner">
              <NavContent
                closeIcon
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
                onToggle={() => setMobileOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
