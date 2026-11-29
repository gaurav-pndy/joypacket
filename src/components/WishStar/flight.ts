import { darken, isHexColor, lighten } from "../PixelPet/pets/color";
import { STAR_H, STAR_ROWS, STAR_W, starColors } from "./starBitmap";
import type { WishStarPath, WishStarTrail } from "./types";

export interface Point {
  x: number;
  y: number;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Where the star lands: roughly across the screen from where it started. */
export function pickTarget(
  from: Point,
  width: number,
  height: number,
  rand: () => number = Math.random,
): Point {
  const x = width - from.x + (rand() - 0.5) * width * 0.4;
  const y = height - from.y + (rand() - 0.5) * height * 0.4;
  return {
    x: clamp(x, width * 0.14, width * 0.86),
    y: clamp(y, height * 0.2, height * 0.8),
  };
}

/** A spot beside the star (towards the screen centre) for reduced motion. */
export function pickNearby(from: Point, width: number, height: number): Point {
  const dx = width / 2 - from.x;
  const dy = height / 2 - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x: clamp(from.x + (dx / len) * 110, 24, width - 24),
    y: clamp(from.y + (dy / len) * 110, 24, height - 24),
  };
}

export const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/**
 * The speed curve of the flight: a gentle start, a fast streak, then a long
 * glide to a stop (like a shooting star running out of momentum).
 */
export const easeFlight = (t: number) => {
  const smooth = t * t * (3 - 2 * t);
  return 1 - Math.pow(1 - smooth, 2);
};

/** A point `t` (0..1) of the way along the route. `bend` is 1 or -1. */
export function pathPoint(
  kind: WishStarPath,
  a: Point,
  b: Point,
  t: number,
  bend: number,
): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const lift = kind === "straight" ? 0 : len * (kind === "wave" ? 0.1 : 0.28) * bend;
  // Quadratic curve whose midpoint sits `lift` px off the straight line.
  const cx = (a.x + b.x) / 2 + nx * lift * 2;
  const cy = (a.y + b.y) / 2 + ny * lift * 2;
  const u = 1 - t;
  let x = u * u * a.x + 2 * u * t * cx + t * t * b.x;
  let y = u * u * a.y + 2 * u * t * cy + t * t * b.y;
  if (kind === "wave") {
    const wiggle = Math.sin(t * Math.PI * 4) * Math.min(46, len * 0.07) * Math.sin(Math.PI * t);
    x += nx * wiggle;
    y += ny * wiggle;
  }
  return { x, y };
}

/* ------------------------------------------------------------------ */
/*  Trails                                                             */
/* ------------------------------------------------------------------ */

interface TrailStyle {
  /** Px between emitted dots along the route. */
  spacing: number;
  life: [number, number];
  size: [number, number];
  /** Random offset of each dot, in px. */
  scatter: number;
  /** Dots slowly fall by this much (px per ms). */
  fall: number;
  shrink: boolean;
  /** Emit one parallel stripe per colour instead of a single dot. */
  stripes: boolean;
  plus: boolean;
  /** Also emit a smaller, bright dot in the middle of each one. */
  core: boolean;
  /** Dots flicker like real stardust. */
  flicker: boolean;
  colors: string[];
}

const RAINBOW = ["#ff5d73", "#ff9f4a", "#ffe14a", "#5be37d", "#4ac8ff", "#9a7bff"];

export function trailStyle(
  type: WishStarTrail,
  star: string,
  custom?: string[],
): TrailStyle | null {
  const palette = custom?.filter(isHexColor);
  const colors = palette && palette.length ? palette : undefined;
  switch (type) {
    case "none":
      return null;
    case "comet":
      return {
        spacing: 2, life: [560, 560], size: [14, 14], scatter: 0, fall: 0,
        shrink: true, stripes: false, plus: false, core: true, flicker: false,
        colors: colors ?? [star],
      };
    case "rainbow":
      return {
        spacing: 3, life: [520, 520], size: [4, 4], scatter: 0, fall: 0,
        shrink: false, stripes: true, plus: false, core: false, flicker: false,
        colors: colors ?? RAINBOW,
      };
    case "pixel":
      return {
        spacing: 10, life: [800, 800], size: [8, 8], scatter: 0, fall: 0,
        shrink: false, stripes: false, plus: false, core: false, flicker: false,
        colors: colors ?? [star, darken(star, 0.25)],
      };
    case "sparkle":
    default:
      return {
        spacing: 6, life: [600, 1300], size: [2, 4], scatter: 14, fall: 0.00012,
        shrink: false, stripes: false, plus: true, core: false, flicker: true,
        colors: colors ?? [star, "#ffffff", lighten(star, 0.5), "#ff9ecb"],
      };
  }
}

/* ------------------------------------------------------------------ */
/*  Flight                                                             */
/* ------------------------------------------------------------------ */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  startSize: number;
  color: string;
  plus: boolean;
  shrink: boolean;
  /** Gravity: px per ms squared. */
  fall: number;
  /** Phase of the flicker, or null for steady dots. */
  twinkle: number | null;
}

export interface FlightOptions {
  canvas: HTMLCanvasElement;
  from: Point;
  to: Point;
  path: WishStarPath;
  /** 1 or -1: which side the route bows to. */
  bend: number;
  duration: number;
  /** Star width in px. */
  size: number;
  color: string;
  trail: WishStarTrail;
  trailColors?: string[];
  /** A rare golden star: bigger, brighter, with a bigger landing. */
  golden?: boolean;
  /** Opacity of the resting star, so the take-off starts seamlessly. */
  restOpacity?: number;
  /** Ms the star charges up before it takes off. Default 280. */
  windup?: number;
  /** Called once when the star lands. */
  onArrive: () => void;
  /** Called when the last particle is gone. */
  onDone: () => void;
  rand?: () => number;
}

const MAX_PARTICLES = 900;
const snap = (v: number) => Math.round(v / 2) * 2;
const WINDUP_MS = 280;
const LAND_MS = 520;
/** How much bigger than the resting star it is while it flies. */
const FLY_SCALE = 1.8;
const START_SCALE = 1.2;

function rgba(hex: string, alpha: number): string {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/**
 * Runs one flight on `canvas`: a short wind-up, the streak across the screen
 * with a trail, then a soft landing (ring, flare, falling stardust).
 * Returns a function that cancels it.
 */
export function startFlight(options: FlightOptions): () => void {
  const { canvas, from, to, path, bend, duration, size, color, onArrive, onDone } = options;
  const rand = options.rand ?? Math.random;
  const windup = options.windup ?? WINDUP_MS;
  const golden = options.golden === true;
  const flyScale = golden ? FLY_SCALE * 1.35 : FLY_SCALE;
  const rest = options.restOpacity ?? 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onArrive();
    onDone();
    return () => undefined;
  }

  const style = trailStyle(options.trail, color, options.trailColors);
  const dustColors = style?.colors ?? [color, "#ffffff", lighten(color, 0.5)];
  const particles: Particle[] = [];
  const cell = size / STAR_W;
  const bitmapColors = starColors(color);

  let startedAt: number | undefined;
  let lastTs = 0;
  let previous = from;
  let arrivedAt: number | undefined;
  let puffed = false;
  let frameId = 0;
  let cancelled = false;

  const between = (range: [number, number]) => range[0] + (range[1] - range[0]) * rand();
  const pick = <T,>(items: T[]) => items[Math.floor(rand() * items.length)];

  const add = (
    p: Partial<Particle> & Pick<Particle, "x" | "y" | "color" | "size" | "life">,
  ) => {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      vx: 0, vy: 0, age: 0, plus: false, shrink: false, fall: 0,
      twinkle: null, startSize: p.size, ...p,
    });
  };

  const emitAlong = (a: Point, b: Point) => {
    if (!style) return;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist === 0) return;
    const ux = (b.x - a.x) / dist;
    const uy = (b.y - a.y) / dist;
    const steps = Math.max(1, Math.floor(dist / style.spacing));
    for (let i = 1; i <= steps; i++) {
      const px = a.x + ux * style.spacing * i;
      const py = a.y + uy * style.spacing * i;
      if (style.stripes) {
        const n = style.colors.length;
        style.colors.forEach((c, k) => {
          const off = (k - (n - 1) / 2) * style.size[0];
          add({
            x: px - uy * off, y: py + ux * off, color: c,
            size: style.size[0], life: style.life[0],
          });
        });
      } else {
        add({
          x: px + (rand() - 0.5) * style.scatter,
          y: py + (rand() - 0.5) * style.scatter,
          // Dust drifts a little behind the star, then slowly falls.
          vx: -ux * 0.02 + (rand() - 0.5) * 0.03,
          vy: -uy * 0.02 + (rand() - 0.5) * 0.02,
          color: pick(style.colors),
          size: pick(style.size),
          life: between(style.life),
          plus: style.plus && rand() < 0.4,
          shrink: style.shrink,
          fall: style.fall,
          twinkle: style.flicker ? rand() * 6.28 : null,
        });
        if (style.core) {
          add({
            x: px, y: py, color: lighten(style.colors[0], 0.7),
            size: Math.round(style.size[0] / 2), life: style.life[0] * 0.7,
            shrink: true,
          });
        }
      }
    }
  };

  /** Dust thrown out in all directions, falling softly afterwards. */
  const spray = (at: Point, count: number, speed: [number, number], life: [number, number]) => {
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const v = speed[0] + rand() * (speed[1] - speed[0]);
      add({
        x: at.x, y: at.y,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 0.02,
        color: pick(dustColors), size: pick([2, 2, 4]),
        life: between(life), plus: rand() < 0.3, fall: 0.00015,
        twinkle: rand() * 6.28,
      });
    }
  };

  const drawDot = (p: Particle) => {
    const k = p.age / p.life;
    const s = Math.max(2, snap(p.shrink ? p.startSize * (1 - k) : p.startSize));
    let alpha = Math.max(0, 1 - k * k);
    if (p.twinkle !== null) alpha *= 0.7 + 0.3 * Math.sin(p.age / 55 + p.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    const x = snap(p.x - s / 2);
    const y = snap(p.y - s / 2);
    ctx.fillRect(x, y, s, s);
    if (p.plus) {
      ctx.fillRect(x - s, y, s, s);
      ctx.fillRect(x + s, y, s, s);
      ctx.fillRect(x, y - s, s, s);
      ctx.fillRect(x, y + s, s, s);
    }
  };

  const drawGlow = (at: Point, radius: number, alpha: number) => {
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius);
    g.addColorStop(0, rgba(color, 0.5 * alpha));
    g.addColorStop(0.45, rgba(color, 0.16 * alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(at.x - radius, at.y - radius, radius * 2, radius * 2);
  };

  const drawStar = (at: Point, scale: number, alpha: number) => {
    const w = cell * scale;
    const left = at.x - (STAR_W * w) / 2;
    const top = at.y - (STAR_H * w) / 2;
    ctx.globalAlpha = alpha;
    STAR_ROWS.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const code = row[rx];
        if (code === ".") continue;
        ctx.fillStyle = bitmapColors[code];
        ctx.fillRect(
          Math.round(left + rx * w), Math.round(top + ry * w),
          Math.ceil(w), Math.ceil(w),
        );
      }
    });
  };

  /** A ring of pixels that expands and fades where the star lands. */
  const drawRing = (at: Point, age: number, reach = 80) => {
    if (age < 0 || age >= LAND_MS) return;
    const k = age / LAND_MS;
    const radius = 10 + reach * (1 - (1 - k) * (1 - k));
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.fillStyle = color;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.fillRect(snap(at.x + Math.cos(a) * radius) - 2, snap(at.y + Math.sin(a) * radius) - 2, 4, 4);
    }
  };

  /** A four-point flash, like light catching a lens. */
  const drawFlare = (at: Point, age: number) => {
    if (age >= 360) return;
    const k = age / 360;
    const len = 6 + (golden ? 78 : 46) * (1 - k);
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(at.x - len), Math.round(at.y) - 1, Math.round(len * 2), 2);
    ctx.fillRect(Math.round(at.x) - 1, Math.round(at.y - len), 2, Math.round(len * 2));
  };

  const frame = (ts: number) => {
    if (cancelled) return;
    if (startedAt === undefined) {
      startedAt = ts;
      lastTs = ts;
    }
    const dt = Math.min(ts - lastTs, 50);
    lastTs = ts;
    const elapsed = ts - startedAt;

    let head: Point = from;
    let scale = START_SCALE;
    let alpha = 1;

    if (elapsed < windup) {
      // Charging up: the star swells, brightens and shivers.
      const k = elapsed / windup;
      const e = 1 - (1 - k) * (1 - k);
      scale = START_SCALE + (flyScale - START_SCALE) * e + Math.sin(k * Math.PI * 4) * 0.06;
      alpha = rest + (1 - rest) * e;
      if (!puffed) {
        puffed = true;
        spray(from, 10, [0.03, 0.09], [500, 900]);
      }
    } else if (arrivedAt === undefined) {
      const t = Math.min(1, (elapsed - windup) / duration);
      head = pathPoint(path, from, to, easeFlight(t), bend);
      emitAlong(previous, head);
      previous = head;
      scale = flyScale * (1 + Math.sin(ts / 70) * 0.06);
      if (t >= 1) {
        arrivedAt = ts;
        spray(to, golden ? 56 : 26, [0.05, golden ? 0.26 : 0.2], [600, 1200]);
        spray(to, golden ? 26 : 12, [0.01, 0.05], [1200, golden ? 2400 : 1800]);
        onArrive();
      }
    }

    const landed = arrivedAt === undefined ? -1 : ts - arrivedAt;
    if (landed >= 0) {
      head = to;
      scale = flyScale + (landed / LAND_MS) * 0.9;
      alpha = Math.max(0, 1 - landed / (LAND_MS * 0.8));
    }

    for (const p of particles) {
      p.age += dt;
      p.vy += p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      if (particles[i].age >= particles[i].life) particles.splice(i, 1);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (alpha > 0) drawGlow(head, cell * STAR_W * scale * 0.95, alpha);
    particles.forEach(drawDot);
    if (alpha > 0) drawStar(head, scale, alpha);
    if (landed >= 0) {
      drawRing(to, landed);
      if (golden) drawRing(to, landed - 140, 120);
      drawFlare(to, landed);
    }
    ctx.globalAlpha = 1;

    if (landed > LAND_MS && particles.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onDone();
      return;
    }
    frameId = requestAnimationFrame(frame);
  };

  frameId = requestAnimationFrame(frame);
  return () => {
    cancelled = true;
    cancelAnimationFrame(frameId);
  };
}

/* ------------------------------------------------------------------ */
/*  Choosing where to land                                             */
/* ------------------------------------------------------------------ */

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/** The space a wish bubble will take if the star lands at `p`. */
export function wishBox(p: Point, width: number, height: number, bubbleWidth = 260): Rect {
  const w = Math.min(bubbleWidth, width - 32);
  const left = Math.min(Math.max(p.x - w / 2, 12), Math.max(12, width - 12 - w));
  const top = Math.max(12, p.y - 22 - 64);
  return { left, top, right: left + w, bottom: Math.min(height, p.y + 22) };
}

/**
 * Picks the landing spot that covers the least of the page's real content:
 * the candidate whose wish bubble (and landing flash) overlaps the fewest
 * `avoid` rectangles, preferring spots that are far from where the star
 * started so the flight stays long and pretty.
 */
export function chooseLanding(
  from: Point,
  width: number,
  height: number,
  avoid: Rect[],
  rand: () => number = Math.random,
  tries = 24,
): Point {
  if (!avoid.length) return pickTarget(from, width, height, rand);
  const diagonal = Math.hypot(width, height);
  let best: Point | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < tries; i++) {
    const p = pickTarget(from, width, height, rand);
    const box = wishBox(p, width, height);
    const flash: Rect = { left: p.x - 30, top: p.y - 30, right: p.x + 30, bottom: p.y + 30 };
    let covered = 0;
    for (const rect of avoid) covered += overlapArea(box, rect) + overlapArea(flash, rect);
    const distance = Math.hypot(p.x - from.x, p.y - from.y);
    const tooClose = distance < diagonal * 0.3 ? (diagonal * 0.3 - distance) * 40 : 0;
    const score = covered + tooClose - distance * 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best ?? pickTarget(from, width, height, rand);
}

/** Visible rectangles of the page's important elements (not our own). */
export function collectAvoidRects(selector: string, width: number, height: number): Rect[] {
  if (typeof document === "undefined") return [];
  let nodes: NodeListOf<Element>;
  try {
    nodes = document.querySelectorAll(selector);
  } catch {
    return [];
  }
  const rects: Rect[] = [];
  const maxArea = width * height * 0.35;
  for (let i = 0; i < nodes.length && rects.length < 250; i++) {
    const el = nodes[i];
    if (el.closest('[class*="jp-wish-star"], [class*="jp-pixel-pet"]')) continue;
    const r = el.getBoundingClientRect();
    const w = r.right - r.left;
    const h = r.bottom - r.top;
    if (w < 4 || h < 4) continue;
    if (r.right < 0 || r.bottom < 0 || r.left > width || r.top > height) continue;
    if (w * h > maxArea) continue; // too big to dodge (a hero image, say)
    rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return rects;
}
