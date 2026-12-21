import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { GithubCells } from "@/components/github-cells";

export type Day = { date: string; level: number; count: number };

// Personal account first; its profile is where the header link goes.
const USERS = ["marcxxz21", "tm-mccoy-asas"];

// Reads one public contribution calendar as date -> count.
async function getCalendar(user: string): Promise<Map<string, number> | null> {
  try {
    const response = await fetch(`https://github.com/users/${user}/contributions`, {
      next: { revalidate: 86400 },
      headers: { "User-Agent": "portfolio-site" }
    });
    if (!response.ok) return null;
    const html = await response.text();
    const dates = new Map<string, string>(); // cell id -> date
    for (const match of html.matchAll(/<td[^>]*?data-date="(\d{4}-\d{2}-\d{2})"[^>]*?id="([^"]+)"/g)) {
      dates.set(match[2], match[1]);
    }
    const counts = new Map<string, number>();
    dates.forEach((date) => counts.set(date, 0));
    for (const match of html.matchAll(/<tool-tip[^>]*?for="([^"]+)"[^>]*>(\d+) contributions? on/g)) {
      const date = dates.get(match[1]);
      if (date) counts.set(date, Number(match[2]));
    }
    return counts.size ? counts : null;
  } catch {
    return null;
  }
}

// Adds both calendars day by day, then buckets the totals into GitHub-style levels.
async function getContributions(): Promise<{ weeks: Day[][]; total: number } | null> {
  const calendars = (await Promise.all(USERS.map(getCalendar))).filter((c): c is Map<string, number> => c !== null);
  if (!calendars.length) return null;
  const merged = new Map<string, number>();
  for (const calendar of calendars) {
    calendar.forEach((count, date) => merged.set(date, (merged.get(date) ?? 0) + count));
  }
  const dates = [...merged.keys()].sort();
  const active = dates.map((date) => merged.get(date)!).filter((count) => count > 0).sort((a, b) => a - b);
  const quartile = (q: number) => active[Math.min(active.length - 1, Math.floor(active.length * q))] ?? 1;
  const cut = [quartile(0.25), quartile(0.5), quartile(0.75)];
  const levelOf = (count: number) => (count === 0 ? 0 : count <= cut[0] ? 1 : count <= cut[1] ? 2 : count <= cut[2] ? 3 : 4);

  const weeks: Day[][] = [];
  for (const date of dates) {
    const count = merged.get(date)!;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (!weeks.length || weekday === 0) weeks.push([]);
    weeks[weeks.length - 1][weekday] = { date, count, level: levelOf(count) };
  }
  return { weeks, total: active.reduce((sum, count) => sum + count, 0) };
}

export async function GithubGrid() {
  const data = await getContributions();

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-sm text-muted">GitHub</h2>
        <a
          className="group inline-flex items-center gap-1 text-xs text-faint transition hover:text-ink"
          href={`https://github.com/${USERS[0]}`}
          rel="noreferrer"
          target="_blank"
        >
          {data ? `${data.total.toLocaleString("en-US")} contributions in the last year, personal and TM` : "View on GitHub"}
          <ArrowUpRight className="transition group-hover:-translate-y-px group-hover:translate-x-px" size={12} />
        </a>
      </div>
      {data ? (
        <GithubCells weeks={data.weeks} />
      ) : (
        <p className="border-t border-line pt-3 text-[13px] text-muted">The contribution graph couldn&apos;t load right now.</p>
      )}
    </div>
  );
}
