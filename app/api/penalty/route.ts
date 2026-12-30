import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanName, isRude, NAME_MAX } from "@/lib/penalty-name";
import { isKick, MAX_KICKS, replay } from "@/lib/penalty";
import { addScore, claim, countThisMinute, storeReady, storeSecret, topTen } from "@/lib/penalty-store";

export const dynamic = "force-dynamic";

const LIFE = 2 * 60 * 60; // a run has two hours to be sent in

const sign = (text: string) => createHmac("sha256", `penalty:${storeSecret}`).update(text).digest("base64url");
const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status });

// A ticket holds the seed and the time it was made, signed so neither can be changed.
function newTicket() {
  const seed = randomInt(2 ** 31);
  const body = `${randomBytes(9).toString("base64url")}.${seed}.${Date.now()}`;
  return { ticket: `${body}.${sign(body)}`, seed };
}

function openTicket(ticket: unknown) {
  if (typeof ticket !== "string" || ticket.length > 200) return null;
  const cut = ticket.lastIndexOf(".");
  const given = Buffer.from(ticket.slice(cut + 1));
  const right = Buffer.from(sign(ticket.slice(0, cut)));
  if (given.length !== right.length || !timingSafeEqual(given, right)) return null;
  const [id, seed, made] = ticket.slice(0, cut).split(".");
  return { id, seed: Number(seed), age: (Date.now() - Number(made)) / 1000 };
}

export async function GET() {
  if (!storeReady) return NextResponse.json({ on: false });
  try {
    return NextResponse.json({ on: true, top: await topTen(), ...newTicket() });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ on: false });
  }
}

export async function POST(request: Request) {
  if (!storeReady) return refuse("The leaderboard is off.", 503);
  const text = await request.text();
  if (text.length > 20000) return refuse("That run is too long.");
  let body: { ticket?: unknown; kicks?: unknown; name?: unknown };
  try {
    body = JSON.parse(text) ?? {};
  } catch {
    return refuse("That run can't be read.");
  }

  const name = cleanName(body.name);
  if (!name) return refuse(`Use up to ${NAME_MAX} letters or numbers.`);
  if (isRude(name)) return refuse("Try a different name.");

  const ticket = openTicket(body.ticket);
  if (!ticket || ticket.age > LIFE) return refuse("This run is too old to save.");
  const { kicks } = body;
  if (!Array.isArray(kicks) || !kicks.length || kicks.length > MAX_KICKS || !kicks.every(isKick)) return refuse("That run can't be read.");

  // Play the run again here. The streak comes from this, never from the browser.
  const run = replay(ticket.seed, kicks);
  if (!run || run.streak < 1) return refuse("That run doesn't add up.");
  // Each goal also takes over a second to celebrate and reset.
  if (ticket.age < (run.ticks / 60 + run.streak * 1.1) * 0.95) return refuse("That run was too fast.");

  try {
    const from = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const who = createHash("sha256").update(`${storeSecret}${from}`).digest("base64url").slice(0, 16);
    if ((await countThisMinute(who)) > 10) return refuse("Slow down a little and try again.", 429);
    if (!(await claim(ticket.id, LIFE))) return refuse("This run is already saved.", 409);
    await addScore(name, run.streak, ticket.id);
    return NextResponse.json({ name, streak: run.streak, top: await topTen() });
  } catch (error) {
    console.error(error);
    return refuse("Couldn't save it. Try again.", 502);
  }
}
