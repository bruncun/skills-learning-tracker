import type { Card, Visual } from "./cards";
import { addDays, daysBetween, mondayOf } from "./dates";
import { shortDay, shortDayAndYear } from "./format";

export const LOOKS = { light: "Light", dark: "Dark", bold: "Bold" } as const;
export type Look = keyof typeof LOOKS;

/** Pixels that Instagram, and X and LinkedIn, show without cropping. */
export const SHAPES = {
  square: { label: "Square", width: 1080, height: 1080 },
  wide: { label: "Wide", width: 1200, height: 675 },
} as const;
export type Shape = keyof typeof SHAPES;

type Ctx = CanvasRenderingContext2D;
type Box = { x: number; y: number; w: number; h: number };
type Paint = {
  background: string | CanvasGradient;
  panel: string;
  text: string;
  quiet: string;
  /** Heatmap colors, from no practice to a lot. */
  levels: string[];
  streak: string;
  accent: string;
  logo: string;
  /** Leaves out skill colors, which would clash with a colored background. */
  plain: boolean;
};

const ADDRESS = "skills-learning-tracker.vercel.app";
const FLAME = "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"; // Lucide's
const GREEN = "#047857";
const AMBER = "#b45309";

// A card looks the same whatever theme the page is in, so it has its own colors. They match globals.css.
function paintFor(ctx: Ctx, card: Card, look: Look, w: number, h: number): Paint {
  if (look === "bold") {
    const base = card.color ?? (card.kind === "streak" ? AMBER : GREEN);
    const background = ctx.createLinearGradient(0, 0, w, h);
    background.addColorStop(0, mix(base, "#000000", 0.08));
    background.addColorStop(1, mix(base, "#000000", 0.55));
    return {
      background,
      panel: "rgba(255,255,255,0.1)",
      text: "#ffffff",
      quiet: "rgba(255,255,255,0.85)",
      levels: ["rgba(255,255,255,0.12)", "rgba(255,255,255,0.4)", "rgba(255,255,255,0.7)", "#ffffff"],
      streak: "#ffffff",
      accent: "#ffffff",
      logo: base,
      plain: true,
    };
  }
  const dark = look === "dark";
  const color = card.color ?? (dark ? "#34d399" : GREEN);
  return {
    background: dark ? "#131614" : "#fafaf8",
    panel: dark ? "#1c201c" : "#ffffff",
    text: dark ? "#ecf0ec" : "#1a1d1a",
    quiet: dark ? "#a0aaa0" : "#4a524a",
    levels: dark ? ["#2b322b", "#065f46", "#059669", "#34d399"] : ["#eaede8", "#a7f3d0", "#34d399", "#059669"],
    streak: dark ? "#fbbf24" : "#f59e0b",
    accent: dark && card.color ? mix(color, "#ffffff", 0.25) : color,
    logo: dark ? "#131614" : "#fafaf8",
    plain: false,
  };
}

/** `amount` of the second color in the first. Both are "#rrggbb". */
function mix(from: string, to: string, amount: number) {
  const channel = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount)).join(",")})`;
}

/** The page's own fonts, which have generated names. */
function fonts() {
  const style = getComputedStyle(document.documentElement);
  const family = (name: string) => `${style.getPropertyValue(name) || "system-ui"}, system-ui, sans-serif`;
  const heading = family("--font-space-grotesk");
  const body = family("--font-inter");
  return {
    heading: (size: number) => `700 ${size}px ${heading}`,
    body: (size: number) => `500 ${size}px ${body}`,
  };
}
type Fonts = ReturnType<typeof fonts>;

/** A canvas draws with a stand-in font if the real one isn't there yet, and never corrects it. */
export async function fontsReady() {
  const { heading, body } = fonts();
  await Promise.all([document.fonts.load(heading(40)), document.fonts.load(body(40))]);
}

function shape(ctx: Ctx, { x, y, w, h }: Box, radius: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
  ctx.fill();
}

/** `y` is the baseline. Text that doesn't fit ends in "…". */
function write(ctx: Ctx, text: string, x: number, y: number, font: string, color: string, room = Infinity, align: CanvasTextAlign = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  let shown = text;
  const letters = Array.from(text);
  while (letters.length > 1 && ctx.measureText(shown).width > room) {
    letters.pop();
    shown = `${letters.join("").trimEnd()}…`;
  }
  ctx.fillText(shown, x, y);
}

function icon(ctx: Ctx, path: string, x: number, y: number, size: number, box: number, draw: (path: Path2D) => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / box, size / box);
  draw(new Path2D(path));
  ctx.restore();
}

export function drawCard(canvas: HTMLCanvasElement, card: Card, look: Look, format: Shape) {
  const { width: w, height: h } = SHAPES[format];
  canvas.width = w; // also clears it
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const paint = paintFor(ctx, card, look, w, h);
  const font = fonts();
  ctx.fillStyle = paint.background;
  ctx.fillRect(0, 0, w, h);

  if (format === "square") {
    const pad = 80;
    const inner = w - pad * 2;
    header(ctx, card, paint, font, { x: pad, y: pad, w: inner, h: 0 }, true);
    big(ctx, card, paint, font, { x: pad, y: 156, w: inner, h: 0 }, 208);
    visual(ctx, card.visual, paint, font, { x: pad, y: 450, w: inner, h: 330 });
    columns(ctx, card, paint, font, { x: pad, y: 822, w: inner, h: 0 });
    footer(ctx, paint, font, { x: pad, y: h - 104, w: inner, h: 48 });
  } else {
    const pad = 64;
    const left = 452;
    header(ctx, card, paint, font, { x: pad, y: pad - 8, w: left, h: 0 }, false);
    big(ctx, card, paint, font, { x: pad, y: 152, w: left, h: 0 }, 144);
    rows(ctx, card, paint, font, { x: pad, y: 382, w: left, h: 0 });
    visual(ctx, card.visual, paint, font, { x: pad + left + 48, y: pad, w: w - pad * 2 - left - 48, h: 460 });
    footer(ctx, paint, font, { x: pad, y: h - 88, w: w - pad * 2, h: 44 });
  }
}

function header(ctx: Ctx, card: Card, paint: Paint, font: Fonts, { x, y, w }: Box, oneLine: boolean) {
  const size = oneLine ? 44 : 36;
  write(ctx, card.title, x, y + size * 0.8, font.heading(size), paint.text, oneLine ? w * 0.62 : w);
  if (oneLine) write(ctx, card.dates, x + w, y + size * 0.8, font.body(34), paint.quiet, w * 0.36, "right");
  else write(ctx, card.dates, x, y + size * 0.8 + 42, font.body(26), paint.quiet, w);
}

/** The number the card is about, as large as fits, with its caption below. */
function big(ctx: Ctx, card: Card, paint: Paint, font: Fonts, { x, y, w }: Box, most: number) {
  const flame = card.kind === "streak" ? most * 0.95 : 0;
  let size = most;
  ctx.font = font.heading(size);
  size = Math.min(size, (size * (w - flame)) / ctx.measureText(card.big).width);
  const baseline = y + most * 0.82;
  if (flame) {
    icon(ctx, FLAME, x - flame * 0.18, y - most * 0.05, flame, 24, (path) => {
      ctx.fillStyle = paint.streak;
      ctx.fill(path);
    });
  }
  write(ctx, card.big, x + flame * 0.82 - size * 0.03, baseline, font.heading(size), paint.text);
  const small = most * 0.23;
  write(ctx, card.caption, x, baseline + small * 1.55, font.body(small), paint.quiet, w);
}

function columns(ctx: Ctx, card: Card, paint: Paint, font: Fonts, { x, y, w }: Box) {
  const width = w / 3;
  card.details.forEach(({ label, value, color }, i) => {
    const left = x + i * width;
    const dot = color && !paint.plain ? 30 : 0;
    if (dot) shape(ctx, { x: left, y: y + 7, w: 18, h: 18 }, 9, color!);
    write(ctx, label, left + dot, y + 26, font.body(28), paint.quiet, width - dot - 24);
    write(ctx, value, left, y + 78, font.heading(44), paint.text, width - 24);
  });
}

function rows(ctx: Ctx, card: Card, paint: Paint, font: Fonts, { x, y, w }: Box) {
  card.details.forEach(({ label, value, color }, i) => {
    const baseline = y + 26 + i * 56;
    const dot = color && !paint.plain ? 28 : 0;
    if (dot) shape(ctx, { x, y: baseline - 17, w: 16, h: 16 }, 8, color!);
    write(ctx, value, x + w, baseline, font.heading(32), paint.text, w / 2, "right");
    const taken = ctx.measureText(value).width; // the name gets what the number leaves
    write(ctx, label, x + dot, baseline, font.body(26), paint.quiet, w - dot - Math.max(150, taken + 24));
  });
}

function footer(ctx: Ctx, paint: Paint, font: Fonts, { x, y, w, h }: Box) {
  shape(ctx, { x, y, w: h, h }, h * 0.28, paint.plain ? "#ffffff" : paint.levels[3]);
  icon(ctx, "M16 8a8 8 0 1 1-7.6 10.5", x, y, h, 32, (path) => {
    ctx.strokeStyle = paint.logo;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.stroke(path);
  });
  write(ctx, "SkillTrack", x + h + 14, y + h * 0.7, font.heading(h * 0.66), paint.text);
  write(ctx, ADDRESS, x + w, y + h * 0.68, font.body(24), paint.quiet, w / 2 + 40, "right");
}

function visual(ctx: Ctx, data: Visual, paint: Paint, font: Fonts, box: Box) {
  shape(ctx, box, 32, paint.panel);
  const pad = 36;
  const inside = { x: box.x + pad, y: box.y + pad, w: box.w - pad * 2, h: box.h - pad * 2 };
  switch (data.type) {
    case "bars":
      return bars(ctx, data, paint, font, inside);
    case "month":
      return month(ctx, data, paint, inside);
    case "streak":
      return streak(ctx, data, paint, inside);
    case "climb":
      return climb(ctx, data, paint, font, inside);
  }
}

function bars(ctx: Ctx, { bars }: Extract<Visual, { type: "bars" }>, paint: Paint, font: Fonts, { x, y, w, h }: Box) {
  const room = h - 44; // the letters go below
  const sums = bars.map(({ parts }) => parts.reduce((sum, part) => sum + part.minutes, 0));
  const most = Math.max(...sums);
  const step = w / bars.length;
  const width = Math.min(72, step * 0.68);
  bars.forEach(({ label, parts }, i) => {
    const left = x + step * i + (step - width) / 2;
    write(ctx, label, left + width / 2, y + h - 2, font.body(26), paint.quiet, step, "center");
    if (!parts.length) return shape(ctx, { x: left, y: y + room - 10, w: width, h: 10 }, 5, paint.levels[0]);
    const height = Math.max(24, (sums[i] / most) * room);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, y + room - height, width, height, 14);
    ctx.clip();
    let bottom = y + room;
    parts.forEach((part, at) => {
      const own = (part.minutes / sums[i]) * height;
      ctx.fillStyle = paint.plain ? paint.accent : part.color;
      const gap = at < parts.length - 1 ? 4 : 0; // shows where one skill ends when colors are close
      ctx.fillRect(left, bottom - own + gap, width, own - gap);
      bottom -= own;
    });
    ctx.restore();
  });
}

function month(ctx: Ctx, { offset, days }: Extract<Visual, { type: "month" }>, paint: Paint, { x, y, w, h }: Box) {
  const lines = Math.ceil((offset + days.length) / 7);
  const gap = 10;
  const width = (w - gap * 6) / 7;
  const height = (h - gap * (lines - 1)) / lines;
  days.forEach((day, i) => {
    const at = offset + i;
    ctx.globalAlpha = day.future ? 0.4 : 1;
    shape(ctx, { x: x + (at % 7) * (width + gap), y: y + Math.floor(at / 7) * (height + gap), w: width, h: height }, 10, paint.levels[day.level]);
  });
  ctx.globalAlpha = 1;
}

/** Weeks as columns, like the heatmap: as many as fit in large squares, or more for a long streak. */
function streak(ctx: Ctx, { end, length, practiced }: Extract<Visual, { type: "streak" }>, paint: Paint, { x, y, w, h }: Box) {
  const fit = Math.floor(w / (h / 7));
  const weeks = Math.min(53, Math.max(fit, Math.ceil(length / 7) + 1));
  const step = Math.min(w / weeks, h / 7);
  const cell = step * 0.84;
  const first = addDays(mondayOf(end), (1 - weeks) * 7);
  const left = x + (w - (weeks * step - (step - cell))) / 2;
  const top = y + (h - (7 * step - (step - cell))) / 2;
  const lastDay = practiced.has(end) ? end : addDays(end, -1); // nothing logged yet today
  const started = addDays(lastDay, 1 - length);
  for (let i = 0; i < weeks * 7; i++) {
    const day = addDays(first, i);
    if (day > end) break;
    const lit = day >= started && day <= lastDay;
    const color = lit ? paint.streak : paint.levels[practiced.has(day) ? 1 : 0];
    shape(ctx, { x: left + Math.floor(i / 7) * step, y: top + (i % 7) * step, w: cell, h: cell }, cell * 0.22, color);
  }
}

function climb(ctx: Ctx, { points }: Extract<Visual, { type: "climb" }>, paint: Paint, font: Fonts, { x, y, w, h }: Box) {
  const last = points[points.length - 1];
  const from = Date.parse(points.length > 1 ? points[0].day : addDays(last.day, -1)); // a single day rises from zero
  const span = Date.parse(last.day) - from;
  const top = y + 14; // room for the dot
  const floor = y + h - 48;
  const right = x + w - 14;
  const place = (day: string, minutes: number) => [x + ((Date.parse(day) - from) / span) * (right - x), floor - (minutes / last.minutes) * (floor - top)] as const;

  const line = new Path2D();
  if (points.length === 1) line.moveTo(x, floor);
  for (const { day, minutes } of points) line.lineTo(...place(day, minutes));
  const area = new Path2D(line);
  area.lineTo(right, floor);
  area.lineTo(x, floor);
  area.closePath();

  ctx.globalAlpha = 0.18;
  ctx.fillStyle = paint.accent;
  ctx.fill(area);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = paint.accent;
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke(line);
  shape(ctx, { x: right - 14, y: top - 14, w: 28, h: 28 }, 14, paint.accent);

  const label = daysBetween(points[0].day, last.day) < 365 ? shortDay : shortDayAndYear;
  write(ctx, label(points[0].day), x, y + h - 2, font.body(24), paint.quiet);
  if (points.length > 1) write(ctx, label(last.day), x + w, y + h - 2, font.body(24), paint.quiet, w / 2, "right");
}
