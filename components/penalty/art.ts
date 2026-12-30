import { bayer, cssVar, isLightTheme } from "@/components/effects/bayer";
import { plain } from "@/lib/penalty-name";

// The penalty scene, drawn on a small canvas that CSS scales up so every pixel stays a square.
export const ROWS = 100;
export const LINE = 58; // goal line
export const HALF = 44; // half the goal's width
export const TALL = 30;
export const SPOT = 86;

type C = CanvasRenderingContext2D;
export type Palette = {
  bg: string; ink: string; accent: string; rim: string; cloud: string; mid: string; shade: string; edge: string;
  gold: string; red: string; skin: string; hair: string; kit: string[]; number: string; light: boolean;
};

export function palette(): Palette {
  const light = isLightTheme();
  return {
    bg: cssVar("--bg"), ink: cssVar("--ink"), accent: cssVar("--accent"), rim: cssVar("--cloud-rim"),
    cloud: cssVar("--cloud"), mid: cssVar("--cloud-mid"), shade: cssVar("--cloud-shade"), edge: cssVar("--cloud-edge"),
    gold: light ? "#c98a12" : "#ffd27a", red: light ? "#c9483a" : "#f08a7e",
    skin: "#e2b48f", hair: light ? "#1c1b19" : "#0a0a0a",
    // The current Barcelona shirt: red falls to deep maroon, then navy climbs to bright blue, and repeat.
    kit: ["#c8142f", "#94133a", "#5e1836", "#0f356e", "#1550b4", "#2170e4"], number: "#f0b433", light
  };
}

export const dot = (c: C, x: number, y: number, w: number, h: number, color: string, alpha = 1) => {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

const canvas = (w: number, h: number) => {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el;
};

/* ---- the crowd: sleepy clouds, like the ones behind the page ---- */
export type Fan = { x: number; y: number; art: HTMLCanvasElement; beat: number };
const FW = 48;
const FH = 46;

export function makeFans(cols: number, p: Palette): Fan[] {
  const count = Math.max(4, Math.round(cols / 27));
  return Array.from({ length: count }, (_, i) => {
    const art = canvas(FW, FH);
    const c = art.getContext("2d")!;
    const r = 13 + ((i * 7) % 5);
    const lumps = [[24, 18, r], [24 - r * 0.85, 26, r * 0.72], [24 + r * 0.85, 25, r * 0.78], [24, 34, r * 1.25]];
    for (let y = 0; y < FH; y++) {
      for (let x = 0; x < FW; x++) {
        const depth = Math.max(...lumps.map(([lx, ly, lr]) => lr - Math.hypot(x - lx, y - ly)));
        if (depth < 0) continue;
        const b = bayer(x, y);
        if (y > 28 && (y - 28) / 18 > b) continue; // melts away towards the pitch
        const v = y / FH + (b - 0.5) * 0.3 + (x - 24) / 130;
        dot(c, x, y, 1, 1, depth < 1.2 ? p.rim : v < 0.3 ? p.cloud : v < 0.56 ? p.mid : p.shade);
        if (depth < 1.2 && p.light) dot(c, x, y, 1, 1, p.edge);
      }
    }
    return { x: Math.round(((i + 0.5) / count) * cols - 24), y: 10 + ((i * 5) % 8), art, beat: i * 1.7 };
  });
}

export function drawFans(c: C, fans: Fan[], p: Palette, t: number, mood: "sleep" | "awake" | "cheer" | "sad") {
  for (const fan of fans) {
    const hop = mood === "cheer" ? Math.round(Math.abs(Math.sin(t * 0.16 + fan.beat)) * 5) : Math.round(Math.sin(t * 0.02 + fan.beat));
    const y = fan.y - hop;
    c.globalAlpha = 1;
    c.drawImage(fan.art, fan.x, y);
    const ex = fan.x + 24;
    const ey = y + 15;
    const blink = (t + fan.beat * 60) % 210 < 7;
    const face = p.light ? "#6b7683" : p.ink;
    const a = p.light ? 0.9 : 0.55;
    for (const side of [-1, 1]) {
      const x = ex + side * 5 - 1;
      if (mood === "sleep" || blink) {
        dot(c, x - 1, ey, 1, 1, face, a);
        dot(c, x, ey + 1, 2, 1, face, a);
        dot(c, x + 2, ey, 1, 1, face, a);
      } else if (mood === "cheer") {
        dot(c, x - 1, ey + 1, 1, 1, face, a);
        dot(c, x, ey, 2, 1, face, a);
        dot(c, x + 2, ey + 1, 1, 1, face, a);
      } else dot(c, x, ey - 1, 2, 3, face, a);
    }
    if (mood === "cheer") {
      dot(c, ex - 2, ey + 4, 5, 1, face, a);
      dot(c, ex - 1, ey + 5, 3, 2, face, a);
    } else if (mood === "sad") {
      dot(c, ex - 1, ey + 4, 3, 1, face, a);
      dot(c, ex - 2, ey + 5, 1, 1, face, a);
      dot(c, ex + 2, ey + 5, 1, 1, face, a);
    } else dot(c, ex - 1, ey + 4, 2, 1, face, a);
  }
}

/* ---- pitch and goal ---- */
export function makePitch(cols: number, p: Palette) {
  const art = canvas(cols, ROWS);
  const c = art.getContext("2d")!;
  const cx = cols / 2;
  for (let y = LINE; y < ROWS; y++) {
    const depth = (y - LINE) / (ROWS - LINE);
    const band = Math.floor(Math.sqrt(depth) * 6) % 2;
    for (let x = 0; x < cols; x++) {
      const edge = 1 - Math.abs(x - cx) / cx; // thins out at the sides and the bottom, so there is no box
      const amount = Math.min(1, edge * 2.4) * Math.min(1, (1 - depth) * 2.6) * (band ? 0.62 : 0.32);
      if (amount > bayer(x, y)) dot(c, x, y, 1, 1, p.accent, p.light ? 0.2 : 0.15);
    }
  }
  const line = (x0: number, y0: number, x1: number, y1: number, alpha: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) dot(c, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, 1, p.ink, alpha);
  };
  for (let x = 0; x < cols; x++) if (Math.min(1, (1 - Math.abs(x - cx) / cx) * 3) > bayer(x, LINE)) dot(c, x, LINE, 1, 1, p.ink, 0.4);
  line(cx - 52, LINE, cx - 60, LINE + 9, 0.3);
  line(cx + 52, LINE, cx + 60, LINE + 9, 0.3);
  line(cx - 60, LINE + 9, cx + 60, LINE + 9, 0.3);
  dot(c, cx - 3, SPOT + 5, 7, 1, p.ink, 0.45);
  return art;
}

export function drawGoal(c: C, cx: number, p: Palette, hit: { x: number; y: number; push: number } | null) {
  const net = (x: number, y: number) => {
    let ox = 0;
    let oy = 0;
    if (hit) {
      const dx = x - hit.x;
      const dy = y - hit.y;
      const pull = hit.push * Math.exp(-(dx * dx + dy * dy) / 90);
      ox = -Math.sign(dx) * Math.min(Math.abs(dx), pull * 3);
      oy = pull * -2;
    }
    dot(c, x + ox, y + oy, 1, 1, p.ink, p.light ? 0.3 : 0.24);
  };
  for (let x = -HALF + 4; x < HALF; x += 4) for (let y = 1; y < TALL; y++) net(cx + x, LINE - y);
  for (let y = 4; y < TALL; y += 4) for (let x = -HALF + 1; x < HALF; x++) if (x % 4) net(cx + x, LINE - y);
}

export function drawFrame(c: C, cx: number, p: Palette, shake: number) {
  const s = shake ? Math.round(Math.sin(shake * 2.4)) : 0;
  const post = p.light ? "#4a4742" : "#ffffff";
  dot(c, cx - HALF - 2, LINE - TALL - 2 + s, HALF * 2 + 4, 2, post);
  dot(c, cx - HALF - 2 + s, LINE - TALL, 2, TALL + 1, post);
  dot(c, cx + HALF + s, LINE - TALL, 2, TALL + 1, post);
}

/* ---- people and ball ---- */
function limb(c: C, x0: number, y0: number, x1: number, y1: number, w: number, color: string) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) dot(c, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, color);
}

// x is his middle. While diving, hand is where the gloves should be and q how far into the dive he is.
export function drawKeeper(c: C, x: number, t: number, p: Palette, dive: { hx: number; hy: number; q: number } | null) {
  const shirt = p.accent;
  const dark = p.light ? "#1f4a3e" : "#4d8a78";
  dot(c, x - 6, LINE, 12, 1, "#000", p.light ? 0.15 : 0.35);
  if (!dive || dive.q <= 0) {
    const step = Math.floor(t / 9) % 2;
    limb(c, x - 2, LINE - 6, x - 3, LINE - 1 - step, 2, dark);
    limb(c, x + 2, LINE - 6, x + 3, LINE - 2 + step, 2, dark);
    dot(c, x - 3, LINE - 13, 7, 7, shirt);
    limb(c, x - 3, LINE - 12, x - 7, LINE - 9 - step, 2, shirt);
    limb(c, x + 4, LINE - 12, x + 7, LINE - 10 + step, 2, shirt);
    dot(c, x - 8, LINE - 10 - step, 2, 2, p.gold);
    dot(c, x + 7, LINE - 11 + step, 2, 2, p.gold);
    dot(c, x - 2, LINE - 17, 5, 4, p.skin);
    dot(c, x - 2, LINE - 18, 5, 2, p.hair);
    return;
  }
  const { q } = dive;
  const mix = (a: number, b: number) => a + (b - a) * q;
  const hx = mix(x, dive.hx);
  const hy = mix(LINE - 12, dive.hy);
  const dir = Math.sign(dive.hx - x) || 1;
  const flat = Math.min(1, Math.abs(dive.hx - x) / 8) * q;
  const chestX = hx - dir * 6 * flat;
  const chestY = Math.min(LINE - 4, hy + 5 * (1 - flat) + 2);
  const hipX = chestX - dir * 6 * flat;
  const hipY = Math.min(LINE - 3, chestY + 6 - 3 * flat);
  limb(c, hipX, hipY, hipX - dir * 6 * flat - 2, Math.min(LINE - 1, hipY + 6 - 3 * flat), 2, dark);
  limb(c, hipX, hipY, hipX - dir * 5 * flat + 2, Math.min(LINE - 1, hipY + 6 - flat), 2, dark);
  limb(c, hipX, hipY, chestX, chestY, 5, shirt);
  limb(c, chestX, chestY - 1, hx, hy, 2, shirt);
  limb(c, chestX, chestY + 1, hx - dir, hy + 2, 2, shirt);
  dot(c, chestX + dir * flat - 2, chestY - 6 + flat, 4, 4, p.skin);
  dot(c, chestX + dir * flat - 2, chestY - 7 + flat, 4, 2, p.hair);
  dot(c, hx - 1, hy - 1, 3, 3, p.gold);
}

// Marc from behind, in Barcelona's shirt with a 10. back: 0..1 as the shot is drawn back,
// swing: ticks since the kick, or -1.
const TEN = ["10111", "10101", "10101", "10101", "10111"];

export function drawKicker(c: C, cx: number, t: number, p: Palette, back: number, swing: number, joy: boolean) {
  const { skin } = p;
  const [red, garnet, , navy, blue] = p.kit;
  const kick = swing >= 0 && swing < 14;
  const x = cx - 13 - Math.round(back * 5) + (swing >= 0 ? Math.min(3, swing) : 0);
  const hop = joy ? Math.round(Math.abs(Math.sin(t * 0.2)) * 4) : 0;
  const y = SPOT + 5 - hop;
  const bob = joy || kick ? 0 : Math.floor(t / 24) % 2;
  dot(c, x - 5, SPOT + 5, 11, 1, "#000", p.light ? 0.15 : 0.35);

  // Legs: skin at the knee, blue socks, then blue shorts over the top.
  const leg = (x0: number, x1: number, y1: number) => {
    limb(c, x0, y - 6, x1, y1, 2, skin);
    limb(c, x0 + (x1 - x0) * 0.55, y - 6 + (y1 - y + 6) * 0.55, x1, y1, 2, blue);
  };
  leg(x - 2, x - 2, y);
  if (kick) leg(x + 3, x + 8, y - 4);
  else leg(x + 3, x + 3 - Math.round(back * 2), y - Math.round(back * 2));
  dot(c, x - 4, y - 8, 9, 3, blue);

  // Arms: a striped sleeve, then bare forearm.
  const top = y - 18 + bob;
  const arm = (x0: number, y0: number, x1: number, y1: number) => {
    limb(c, x0, y0, x1, y1, 2, skin);
    limb(c, x0, y0, x0 + (x1 - x0) * 0.45, y0 + (y1 - y0) * 0.45, 2, navy);
    limb(c, x0, y0, x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25, 2, x0 < x ? red : garnet);
  };
  if (joy) {
    arm(x - 4, top + 2, x - 7, top - 5);
    arm(x + 5, top + 2, x + 8, top - 5);
  } else {
    arm(x - 4, top + 2, x - 6 - (kick ? 2 : 0), top + 8);
    arm(x + 5, top + 2, x + 7, top + 7);
  }
  for (let i = 0; i < 9; i++) dot(c, x - 4 + i, top, 1, 10, p.kit[i % 6]);
  TEN.forEach((row, dy) => [...row].forEach((bit, dx) => bit === "1" && dot(c, x - 2 + dx, top + 3 + dy, 1, 1, p.number)));

  dot(c, x - 1, top, 3, 1, navy);
  dot(c, x - 1, top - 1, 3, 1, skin);
  dot(c, x - 2, top - 6, 6, 5, p.hair);
  dot(c, x - 1, top - 7, 4, 1, p.light ? p.hair : "#5a5a5e");
}

// The 12 black patches of a football sit where an icosahedron has its corners. One faces us at rest.
const PATCHES: [number, number, number][] = [[0, 0, 1], [0, 0, -1]];
for (let i = 0; i < 5; i++) {
  const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
  PATCHES.push([Math.cos(angle) * 0.894, Math.sin(angle) * 0.894, 0.447]);
  PATCHES.push([-Math.cos(angle) * 0.894, -Math.sin(angle) * 0.894, -0.447]);
}

// A small sphere, so the patches really turn as it rolls. spin is in ticks, side tips the roll sideways.
export function drawBall(c: C, x: number, y: number, size: number, spin: number, p: Palette, side = 0) {
  const d = Math.max(3, Math.round(size));
  const r = d / 2;
  const left = Math.round(x - r);
  const top = Math.round(y - r);
  const turn = spin * 0.13;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const patches = PATCHES.map(([px, py, pz]) => {
    const roll = py * cos - pz * sin;
    const z = py * sin + pz * cos;
    return [px * Math.cos(side) - roll * Math.sin(side), px * Math.sin(side) + roll * Math.cos(side), z];
  });
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < d; i++) {
      const nx = (i + 0.5 - r) / r;
      const ny = (j + 0.5 - r) / r;
      const flat = nx * nx + ny * ny;
      if (flat > 1.02) continue;
      const nz = Math.sqrt(Math.max(0, 1 - flat));
      const black = patches.some(([px, py, pz]) => px * nx + py * ny + pz * nz > (d < 7 ? 0.9 : 0.94));
      const shade = nx * 0.4 + ny * 0.8 > 0.5;
      const rim = p.light && flat > 0.72;
      dot(c, left + i, top + j, 1, 1, black ? (flat > 0.55 ? "#6a6d75" : "#17171a") : rim ? "#8a8d94" : shade ? "#c3c6cc" : "#ffffff");
    }
  }
}

/* ---- pixel letters ---- */
const GLYPHS: Record<string, string> = {
  C: "011100100100011", F: "111100110100100", H: "101101111101101", J: "001001001101010", K: "101101110101101",
  M: "1000111011101011000110001", Q: "010101101111011", X: "101101010101101", Y: "101101010010010", Z: "111001010100111",
  A: "010101111101101", B: "110101110101110", D: "110101101101110", E: "111100110100111", G: "011100101101011",
  I: "111010010010111", L: "100100100100111", N: "10011101101110011001", O: "010101101101010", P: "110101110100100",
  R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010",
  W: "1000110001101011101110001", "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001011001111",
  "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001010010010",
  ".": "000000000000010", _: "000000000000111", "-": "000000111000000", "'": "010010000000000",
  "8": "111101111101111", "9": "111101111001111", " ": "000000000000000"
};

export function drawText(c: C, text: string, cx: number, y: number, size: number, color: string, outline: string) {
  // Most letters are 3 pixels wide; M, N and W need more.
  const letters = [...text].map((letter) => GLYPHS[letter] ?? GLYPHS[" "]);
  const width = letters.reduce((sum, bits) => sum + bits.length / 5 + 1, -1) * size;
  for (const pass of [0, 1]) {
    let left = Math.round(cx - width / 2);
    for (const bits of letters) {
      const wide = bits.length / 5;
      for (let b = 0; b < bits.length; b++) {
        if (bits[b] !== "1") continue;
        const x = left + (b % wide) * size;
        const top = y + Math.floor(b / wide) * size;
        if (pass) dot(c, x, top, size, size, color);
        else dot(c, x - 1, top - 1, size + 2, size + 2, outline);
      }
      left += (wide + 1) * size;
    }
  }
}

const textWidth = (text: string) => [...text].reduce((sum, letter) => sum + (GLYPHS[letter] ?? GLYPHS[" "]).length / 5 + 1, -1);

// Cuts a name to the space there is. The font has capitals only, without accents.
function fit(name: string, room: number) {
  let text = plain(name).toUpperCase();
  while (textWidth(text) > room) text = text.slice(0, -1);
  return text;
}

// The scoreboard hung over the goal between runs. mine is the row just saved, or -1. All ten fit side
// by side on a wide screen. A phone gets one column that turns between 1 to 5 and 6 to 10.
export function drawBoard(c: C, cx: number, cols: number, p: Palette, rows: { name: string; streak: number }[], mine: number, t: number) {
  const wide = cols >= 168;
  const width = wide && rows.length > 5 ? 164 : 106;
  const left = Math.round(cx - width / 2);
  dot(c, left, 2, width, 53, p.bg, 0.96);
  for (const [x, y, w, h] of [[left, 1, width, 1], [left, 55, width, 1], [left - 1, 2, 1, 53], [left + width, 2, 1, 53]]) dot(c, x, y, w, h, p.ink, 0.45);
  const put = (text: string, x: number, y: number, color: string, right = false) => {
    const size = textWidth(text);
    drawText(c, text, right ? x - size / 2 : x + size / 2, y, 1, color, "transparent");
  };
  drawText(c, "TOP 10", cx, 6, 1, p.gold, "transparent");
  dot(c, left + 5, 13, width - 10, 1, p.ink, 0.2);
  if (!rows.length) {
    drawText(c, "NO STREAKS YET", cx, 25, 1, p.ink, "transparent");
    drawText(c, "BE THE FIRST", cx, 34, 1, p.ink, "transparent");
    return;
  }
  const paged = !wide && rows.length > 5;
  // Right after saving, stay on the page with your own name.
  const page = !paged ? 0 : mine >= 0 ? Math.floor(mine / 5) : Math.floor(t / 210) % 2;
  if (paged) for (const i of [0, 1]) dot(c, left + width - 10 + i * 4, 8, 2, 2, p.ink, i === page ? 1 : 0.3);
  const column = width === 164 ? 76 : 100;
  rows.slice(page * 5, paged ? page * 5 + 5 : 10).forEach((row, i) => {
    const rank = page * 5 + i;
    const x = left + 3 + (i < 5 ? 0 : 82);
    const y = 18 + (i % 5) * 7;
    const color = rank === mine ? p.accent : rank === 0 ? p.gold : p.ink;
    const streak = String(row.streak);
    put(String(rank + 1), x + 7, y, color, true);
    put(fit(row.name, column - 15 - textWidth(streak)), x + 11, y, color);
    put(streak, x + column - 2, y, color, true);
  });
}
