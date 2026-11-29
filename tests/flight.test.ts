import { describe, expect, it } from "vitest";
import {
  easeFlight,
  easeInOut,
  pathPoint,
  pickNearby,
  pickTarget,
  trailStyle,
} from "../src/components/WishStar/flight";

describe("flight maths", () => {
  const a = { x: 900, y: 40 };
  const b = { x: 120, y: 500 };

  it("every route starts and ends exactly where it should", () => {
    for (const kind of ["arc", "straight", "wave"] as const) {
      for (const bend of [1, -1]) {
        const start = pathPoint(kind, a, b, 0, bend);
        const end = pathPoint(kind, a, b, 1, bend);
        expect(start.x).toBeCloseTo(a.x, 5);
        expect(start.y).toBeCloseTo(a.y, 5);
        expect(end.x).toBeCloseTo(b.x, 5);
        expect(end.y).toBeCloseTo(b.y, 5);
      }
    }
  });

  it("a straight route stays on the line, an arc leaves it", () => {
    const mid = pathPoint("straight", a, b, 0.5, 1);
    expect(mid.x).toBeCloseTo((a.x + b.x) / 2, 5);
    expect(mid.y).toBeCloseTo((a.y + b.y) / 2, 5);
    const bowed = pathPoint("arc", a, b, 0.5, 1);
    expect(Math.hypot(bowed.x - mid.x, bowed.y - mid.y)).toBeGreaterThan(30);
  });

  it("the two bends curve to opposite sides", () => {
    const up = pathPoint("arc", a, b, 0.5, 1);
    const down = pathPoint("arc", a, b, 0.5, -1);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    expect((up.x - mid.x) * (down.x - mid.x)).toBeLessThan(0);
  });

  it("easing runs from 0 to 1 and never goes backwards", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    let last = 0;
    for (let t = 0; t <= 1; t += 0.05) {
      const v = easeInOut(t);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });

  it("the flight curve is smooth, starts gently and glides to a stop", () => {
    expect(easeFlight(0)).toBe(0);
    expect(easeFlight(1)).toBe(1);
    let last = -1;
    let fastest = 0;
    for (let t = 0; t <= 1; t += 0.02) {
      const v = easeFlight(t);
      expect(v).toBeGreaterThanOrEqual(last);
      fastest = Math.max(fastest, v - last);
      last = v;
    }
    // gentle start (barely moved at 10%), long glide (still 5% left at 90%)
    expect(easeFlight(0.1)).toBeLessThan(0.1);
    expect(1 - easeFlight(0.9)).toBeLessThan(0.05);
    expect(1 - easeFlight(0.9)).toBeGreaterThan(0);
  });

  it("the landing spot is on screen and across from the star", () => {
    for (const rand of [() => 0, () => 0.5, () => 1]) {
      const t = pickTarget({ x: 970, y: 30 }, 1000, 700, rand);
      expect(t.x).toBeGreaterThanOrEqual(140);
      expect(t.x).toBeLessThanOrEqual(860);
      expect(t.y).toBeGreaterThanOrEqual(140);
      expect(t.y).toBeLessThanOrEqual(560);
    }
    expect(pickTarget({ x: 970, y: 30 }, 1000, 700, () => 0.5).x).toBeLessThan(500);
  });

  it("the reduced-motion spot is near the star and on screen", () => {
    const near = pickNearby({ x: 976, y: 24 }, 1000, 700);
    expect(near.x).toBeLessThan(976);
    expect(near.y).toBeGreaterThan(24);
    expect(Math.hypot(near.x - 976, near.y - 24)).toBeLessThan(160);
  });

  it("trail presets: none is off, custom colours must be hex", () => {
    expect(trailStyle("none", "#ffd84d")).toBeNull();
    expect(trailStyle("comet", "#ffd84d")?.colors).toEqual(["#ffd84d"]);
    expect(trailStyle("rainbow", "#ffd84d")?.stripes).toBe(true);
    expect(trailStyle("pixel", "#ffd84d", ["#f00", "red", "#00ff00"])?.colors).toEqual([
      "#f00",
      "#00ff00",
    ]);
    expect(trailStyle("sparkle", "#ffd84d", ["nope"])?.colors).toContain("#ffd84d");
  });
});
