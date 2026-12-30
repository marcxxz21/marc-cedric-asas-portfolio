import "server-only";

// Where the top streaks live: an Upstash Redis database, reached over its REST API. For trying the
// leaderboard on this computer without one, set PENALTY_MEMORY=1 and scores last until the server stops.
export type Entry = { name: string; streak: number };
type Command = (string | number)[];

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const memory = !url && process.env.PENALTY_MEMORY === "1";

export const storeReady = Boolean(url && token) || memory;
export const storeSecret = token ?? "local-only";

const BOARD = "penalty:top";
const KEEP = 100;
const LATE = 1e10; // among equal streaks, the earlier one ranks higher

async function redis(commands: Command[]): Promise<unknown[]> {
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(4000)
  });
  if (!response.ok) throw new Error(`Leaderboard storage answered ${response.status}`);
  const rows = (await response.json()) as { result?: unknown; error?: string }[];
  const failed = rows.find((row) => row.error);
  if (failed) throw new Error(failed.error);
  return rows.map((row) => row.result);
}

const shared = globalThis as typeof globalThis & { penaltyMemory?: { board: Map<string, number>; keys: Map<string, number> } };
const local = (shared.penaltyMemory ??= { board: new Map(), keys: new Map() });

export async function topTen(): Promise<Entry[]> {
  let rows: [string, number][];
  if (memory) rows = [...local.board].sort((a, b) => b[1] - a[1]).slice(0, 10);
  else {
    const [flat] = (await redis([["ZRANGE", BOARD, 0, 9, "REV", "WITHSCORES"]])) as [string[]];
    rows = flat.flatMap((member, i) => (i % 2 ? [] : [[member, Number(flat[i + 1])] as [string, number]]));
  }
  return rows.map(([member, score]) => ({ name: member.slice(member.indexOf(":") + 1), streak: Math.floor(score / LATE) }));
}

export async function addScore(name: string, streak: number, id: string) {
  const score = streak * LATE + (LATE - Math.floor(Date.now() / 1000));
  if (memory) local.board.set(`${id}:${name}`, score);
  else await redis([["ZADD", BOARD, score, `${id}:${name}`], ["ZREMRANGEBYRANK", BOARD, 0, -(KEEP + 1)]]);
}

// True the first time a key is seen within the given seconds. Stops one run being sent twice.
export async function claim(key: string, seconds: number) {
  if (memory) {
    if (local.keys.has(key)) return false;
    local.keys.set(key, 1);
    return true;
  }
  const [answer] = await redis([["SET", `penalty:run:${key}`, 1, "NX", "EX", seconds]]);
  return answer === "OK";
}

// How many times this key was used in the current minute.
export async function countThisMinute(key: string) {
  const slot = `penalty:rate:${key}:${Math.floor(Date.now() / 60000)}`;
  if (memory) {
    const count = (local.keys.get(slot) ?? 0) + 1;
    local.keys.set(slot, count);
    return count;
  }
  const [count] = await redis([["INCR", slot], ["EXPIRE", slot, 120]]);
  return Number(count);
}
