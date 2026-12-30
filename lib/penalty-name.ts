// Names on the leaderboard: whatever people want to be called, within reason.
export const NAME_MAX = 12;

export const plain = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "");

// Latin letters with any accents, digits, spaces and a few marks: everything the scoreboard can draw.
export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!name || [...name].length > NAME_MAX) return null;
  return /^[\p{Script=Latin}0-9 ._'-]+$/u.test(name) && /[\p{L}0-9]/u.test(name) ? name : null;
}

// Blocked anywhere in a name, and blocked only as a whole word (so Cassandra and Dickson are fine).
const ANYWHERE = [
  "fuck", "fuk", "shit", "cunt", "bitch", "nigg", "faggot", "whore", "slut", "penis", "vagina", "porn", "rapist", "hitler",
  "nazi", "putangina", "tangina", "gago", "bobo", "tarantado", "kantot", "pokpok", "puta", "ulol", "burat", "jakol", "pekpek", "puke"
];
const WHOLE = ["ass", "cum", "tit", "tits", "dick", "cock", "fag", "sex", "kkk", "rape", "tae", "tanga", "titi", "hoe", "pussy", "asshole"];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b" };

export function isRude(name: string) {
  const text = plain(name).toLowerCase().replace(/[0134578]/g, (digit) => LEET[digit] ?? digit);
  const joined = text.replace(/[^a-z]/g, "");
  const squeezed = joined.replace(/(.)\1+/g, "$1");
  if (ANYWHERE.some((word) => joined.includes(word) || squeezed.includes(word.replace(/(.)\1+/g, "$1")))) return true;
  return [joined, ...text.split(/[^a-z]+/)].some((word) => WHOLE.includes(word));
}
