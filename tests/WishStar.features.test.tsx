import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PixelPet } from "../src/pixel-pet";
import {
  WISH_STAR_DEFAULT_GOLDEN_WISHES,
  WISH_STAR_EVENTS,
  WishStar,
} from "../src/wish-star";
import { collectAvoidRects, chooseLanding, overlapArea } from "../src/components/WishStar/flight";
import { safeHref, normalizeWish } from "../src/components/WishStar/wishes";
import { countWish, limitReached } from "../src/components/WishStar/limit";
import { scheduleArrive, scheduleLaunch } from "../src/components/WishStar/sound";

const star = () => screen.getByRole("button", { name: /make a wish/i });
const live = () => document.querySelector<HTMLElement>(".jp-wish-star__sr")!;
const root = () => document.querySelector<HTMLElement>(".jp-wish-star")!;
const bubble = () => document.querySelector<HTMLElement>(".jp-wish-star__wish");
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("golden star", () => {
  it("with goldenChance={1} every launch is golden, with a golden wish", () => {
    const onWish = vi.fn();
    render(<WishStar goldenChance={1} onWish={onWish} />);
    fireEvent.click(star());
    expect(bubble()!.className).toContain("is-golden");
    expect(bubble()!.textContent).toContain("golden wish");
    expect(live().textContent).toMatch(/^Golden wish\. /);
    const text = onWish.mock.calls[0][0];
    expect(WISH_STAR_DEFAULT_GOLDEN_WISHES).toContain(text);
    expect(onWish.mock.calls[0][1]).toMatchObject({ golden: true });
  });

  it("with goldenChance={0} it is never golden", () => {
    render(<WishStar goldenChance={0} wishDuration={50} cooldown={100} />);
    for (let i = 0; i < 25; i++) {
      fireEvent.click(star());
      expect(bubble()!.className).not.toContain("is-golden");
      tick(500);
    }
  });

  it("is rare by default: about one launch in ten", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.05);
    render(<WishStar wishDuration={50} cooldown={100} />);
    fireEvent.click(star());
    expect(bubble()!.className).toContain("is-golden");
    tick(500);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    fireEvent.click(star());
    expect(bubble()!.className).not.toContain("is-golden");
  });

  it("uses your own golden wishes, or the normal ones when told to", () => {
    render(<WishStar goldenChance={1} goldenWishes={["Mine!"]} wishes={["Plain"]} />);
    fireEvent.click(star());
    expect(bubble()!.textContent).toContain("Mine!");
    cleanup();
    render(<WishStar goldenChance={1} goldenWishes={[]} wishes={["Plain"]} />);
    fireEvent.click(star());
    expect(bubble()!.textContent).toContain("Plain");
    expect(bubble()!.className).toContain("is-golden");
  });

  it("stays silent when wishes={[]}, golden or not", () => {
    render(<WishStar goldenChance={1} wishes={[]} />);
    fireEvent.click(star());
    expect(bubble()).toBeNull();
  });
});

describe("events and the pixel pet", () => {
  it("announces launch and landing on window", () => {
    const launch = vi.fn();
    const land = vi.fn();
    window.addEventListener(WISH_STAR_EVENTS.launch, launch);
    window.addEventListener(WISH_STAR_EVENTS.land, land);
    render(<WishStar goldenChance={0} wishes={["Hi"]} />);
    fireEvent.click(star());
    expect(launch).toHaveBeenCalledTimes(1);
    expect(land).toHaveBeenCalledTimes(1);
    const detail = (land.mock.calls[0][0] as CustomEvent).detail;
    expect(detail).toMatchObject({ golden: false, wish: "Hi" });
    expect(typeof detail.x).toBe("number");
    window.removeEventListener(WISH_STAR_EVENTS.launch, launch);
    window.removeEventListener(WISH_STAR_EVENTS.land, land);
  });

  const mood = (c: HTMLElement) => c.querySelector<HTMLElement>(".jp-pixel-pet--back")!.dataset.mood;
  const petSays = (c: HTMLElement) => c.querySelector(".jp-pixel-pet__sr")!.textContent;

  it("a sleeping pet wakes up, speaks, and smiles when the star lands", () => {
    const { container } = render(
      <>
        <PixelPet sleepAfter={500} wishReactions={["Ooh!"]} />
        <WishStar goldenChance={0} wishes={["Hi"]} />
      </>,
    );
    tick(600);
    expect(mood(container)).toBe("sleeping");
    fireEvent.click(star());
    expect(mood(container)).toBe("happy");
    expect(petSays(container)).toBe("Ooh!");
  });

  it("settles down again after a while", () => {
    const { container } = render(
      <>
        <PixelPet sleepAfter={null} />
        <WishStar goldenChance={0} wishes={["Hi"]} />
      </>,
    );
    fireEvent.click(star());
    tick(1300); // happy face ends
    expect(mood(container)).toBe("idle");
  });

  it("a golden star gets a golden reaction", () => {
    const { container } = render(
      <>
        <PixelPet />
        <WishStar goldenChance={1} wishes={["Hi"]} />
      </>,
    );
    fireEvent.click(star());
    expect(petSays(container)).toMatch(/golden|rare|wish for treats/i);
  });

  it("can be told not to react, or to react silently", () => {
    const quiet = render(
      <>
        <PixelPet sleepAfter={500} reactToWishes={false} />
        <WishStar goldenChance={0} />
      </>,
    );
    tick(600);
    fireEvent.click(star());
    expect(mood(quiet.container)).toBe("sleeping");
    cleanup();
    const silent = render(
      <>
        <PixelPet wishReactions={[]} />
        <WishStar goldenChance={0} />
      </>,
    );
    fireEvent.click(star());
    expect(petSays(silent.container)).toBe("");
    expect(mood(silent.container)).toBe("happy");
  });
});

describe("when the star appears", () => {
  const scrollTo = (y: number, page = 3000) => {
    Object.defineProperty(document.documentElement, "scrollHeight", { value: page, configurable: true });
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    act(() => void window.dispatchEvent(new Event("scroll")));
  };
  afterEach(() => {
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 0, configurable: true });
  });

  it("appears on scroll, before the timer runs out", () => {
    render(<WishStar appearOnScroll={0.3} appearAfter={60000} />);
    expect(root().dataset.armed).toBe("false");
    scrollTo(100);
    expect(root().dataset.armed).toBe("false");
    scrollTo(900);
    expect(root().dataset.armed).toBe("true");
  });

  it("with appearAfter={null} only scrolling counts", () => {
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
    render(<WishStar appearOnScroll={0.5} appearAfter={null} />);
    tick(60_000);
    expect(root().dataset.armed).toBe("false");
    scrollTo(2000);
    expect(root().dataset.armed).toBe("true");
  });

  it("does not wait for a scroll that cannot happen", () => {
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 700, configurable: true });
    render(<WishStar appearOnScroll={0.5} appearAfter={null} />);
    expect(root().dataset.armed).toBe("true");
  });

  it("the timer still works when scrolling never happens", () => {
    render(<WishStar appearOnScroll={0.5} appearAfter={2000} />);
    tick(2100);
    expect(root().dataset.armed).toBe("true");
  });

  it("nudges touch screens once, with no hover", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("hover: none"), media: q, addEventListener() {}, removeEventListener() {},
    }));
    render(<WishStar appearAfter={0} />);
    expect(root().className).toContain("jp-wish-star--hint");
    tick(3600);
    expect(root().className).not.toContain("jp-wish-star--hint");
  });

  it("does not nudge a mouse user", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false, media: q, addEventListener() {}, removeEventListener() {},
    }));
    render(<WishStar appearAfter={0} />);
    expect(root().className).not.toContain("jp-wish-star--hint");
  });
});

describe("visit limit", () => {
  it("allows at most `max` wishes per session, then stays away", () => {
    render(
      <WishStar goldenChance={0} appearAfter={0} limit={{ per: "session", max: 2 }} storageKey="t-max2" cooldown={100} wishDuration={50} />,
    );
    fireEvent.click(star());
    tick(500);
    expect(root().dataset.phase).toBe("idle");
    expect(root().dataset.armed).toBe("true");
    fireEvent.click(star());
    tick(500);
    expect(root().dataset.armed).toBe("false"); // that was the last one
  });

  it("remembers across page loads", () => {
    const limit = { per: "session", max: 1 } as const;
    render(<WishStar goldenChance={0} limit={limit} storageKey="t-remember" appearAfter={0} cooldown={100} />);
    fireEvent.click(star());
    tick(500);
    cleanup();
    render(<WishStar goldenChance={0} limit={limit} storageKey="t-remember" appearAfter={0} />);
    expect(root().dataset.armed).toBe("false");
  });

  it("counts per day too, and different keys are separate", () => {
    const limit = { per: "day", max: 1 } as const;
    expect(limitReached(limit, "a")).toBe(false);
    expect(countWish(limit, "a")).toBe(true);
    expect(limitReached(limit, "a")).toBe(true);
    expect(limitReached(limit, "b")).toBe(false);
    window.localStorage.setItem("a:day", JSON.stringify({ d: "2001-01-01", n: 99 }));
    expect(limitReached(limit, "a")).toBe(false); // an old day does not count
  });

  it("still limits when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const limit = { per: "session", max: 1 } as const;
    expect(countWish(limit, "blocked")).toBe(true);
    expect(limitReached(limit, "blocked")).toBe(true);
  });

  it("no limit by default", () => {
    expect(limitReached(null, "x")).toBe(false);
    expect(countWish(undefined, "x")).toBe(false);
  });
});

describe("wishes with links and codes", () => {
  it("a wish with href becomes a link", () => {
    render(<WishStar goldenChance={0} wishes={[{ text: "Read more", href: "/blog" }]} />);
    fireEvent.click(star());
    const link = bubble()!;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/blog");
    expect(link.getAttribute("target")).toBeNull();
  });

  it("links to other sites open safely in a new tab", () => {
    render(<WishStar goldenChance={0} wishes={[{ text: "Out", href: "https://example.org/x" }]} />);
    fireEvent.click(star());
    expect(bubble()!.getAttribute("target")).toBe("_blank");
    expect(bubble()!.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("refuses javascript: and data: links", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref("  JaVaScRiPt:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,<script>")).toBeUndefined();
    expect(safeHref("//evil.example")).toBeUndefined();
    expect(safeHref("https://ok.example")).toBe("https://ok.example");
    expect(safeHref("mailto:a@b.c")).toBe("mailto:a@b.c");
    expect(safeHref("/path")).toBe("/path");
    expect(safeHref("#top")).toBe("#top");
    render(<WishStar goldenChance={0} wishes={[{ text: "Nope", href: "javascript:alert(1)" }]} />);
    fireEvent.click(star());
    expect(bubble()!.tagName).toBe("DIV");
    expect(bubble()!.getAttribute("href")).toBeNull();
  });

  it("a wish with a code copies it when clicked", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<WishStar goldenChance={0} wishes={[{ text: "10% off", code: "STAR10" }]} />);
    fireEvent.click(star());
    expect(bubble()!.tagName).toBe("BUTTON");
    expect(bubble()!.textContent).toContain("STAR10");
    fireEvent.click(bubble()!);
    expect(writeText).toHaveBeenCalledWith("STAR10");
    expect(bubble()!.textContent).toContain("Copied");
    expect(live().textContent).toContain("Code: STAR10");
  });

  it("stays while hovered, then leaves a moment after", () => {
    render(
      <WishStar goldenChance={0} wishDuration={1000} wishes={[{ text: "Hi", href: "/x" }]} />,
    );
    fireEvent.click(star());
    fireEvent.mouseEnter(bubble()!);
    tick(5000);
    expect(bubble()!.className).not.toContain("is-leaving");
    fireEvent.mouseLeave(bubble()!);
    tick(1400);
    expect(bubble()!.className).not.toContain("is-leaving");
    tick(200);
    expect(bubble()!.className).toContain("is-leaving");
    tick(400);
    expect(bubble()).toBeNull();
  });

  it("Escape dismisses an interactive wish", () => {
    render(<WishStar goldenChance={0} wishes={[{ text: "Hi", href: "/x" }]} />);
    fireEvent.click(star());
    fireEvent.keyDown(bubble()!, { key: "Escape" });
    expect(bubble()!.className).toContain("is-leaving");
  });

  it("normalizes wishes: blanks are dropped, objects keep their parts", () => {
    expect(normalizeWish("")).toBeNull();
    expect(normalizeWish("  ")).toBeNull();
    expect(normalizeWish({ text: "" })).toBeNull();
    expect(normalizeWish({ text: "A", code: "  X " })).toEqual({ text: "A", href: undefined, code: "X" });
    expect(normalizeWish("Plain")).toEqual({ text: "Plain" });
  });

  it("plain wishes stay hidden from assistive tech (the live region reads them)", () => {
    render(<WishStar goldenChance={0} wishes={["Plain"]} />);
    fireEvent.click(star());
    expect(bubble()!.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("landing on clear ground", () => {
  const rectsEverywhereBut = (cx: number, cy: number): ReturnType<typeof collectAvoidRects> => {
    const out = [];
    for (let x = 0; x < 1000; x += 100) {
      for (let y = 0; y < 700; y += 100) {
        if (Math.hypot(x + 50 - cx, y + 50 - cy) > 160) {
          out.push({ left: x, top: y, right: x + 100, bottom: y + 100 });
        }
      }
    }
    return out;
  };

  it("picks the spot that covers the least content", () => {
    const avoid = rectsEverywhereBut(250, 450);
    let seed = 0.123;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const spots = Array.from({ length: 8 }, () =>
      chooseLanding({ x: 960, y: 40 }, 1000, 700, avoid, rand, 60),
    );
    for (const p of spots) {
      const box = { left: p.x - 130, top: p.y - 90, right: p.x + 130, bottom: p.y + 22 };
      const blocked = avoid.reduce((sum, r) => sum + overlapArea(box, r), 0);
      expect(blocked).toBeLessThan(0.65 * (box.right - box.left) * (box.bottom - box.top));
    }
  });

  it("with nothing to avoid it just lands across the screen", () => {
    const p = chooseLanding({ x: 960, y: 40 }, 1000, 700, [], () => 0.5);
    expect(p.x).toBeLessThan(500);
  });

  it("collects visible content but skips our own elements and huge blocks", () => {
    document.body.innerHTML = `
      <button id="a">A</button><a id="b" href="#">B</a><img id="hero" />
      <button id="gone">gone</button><div class="jp-wish-star"><button id="own">own</button></div>`;
    const box = (id: string, l: number, t: number, w: number, h: number) =>
      (document.getElementById(id)!.getBoundingClientRect = () =>
        ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }) as DOMRect);
    box("a", 100, 100, 80, 30);
    box("b", 300, 200, 60, 20);
    box("hero", 0, 0, 1000, 600); // covers most of the screen
    box("gone", 5000, 5000, 50, 50); // off screen
    box("own", 10, 10, 30, 30);
    const rects = collectAvoidRects("button, a, img", 1000, 700);
    expect(rects).toHaveLength(2);
    expect(collectAvoidRects("[[bad selector", 1000, 700)).toEqual([]);
    document.body.innerHTML = "";
  });

  it("can be turned off", () => {
    render(<WishStar goldenChance={0} avoid={false} wishes={["Hi"]} />);
    fireEvent.click(star());
    expect(bubble()).not.toBeNull();
  });
});

describe("sound", () => {
  const fakeContext = () => {
    const made = { osc: [] as { type: string; start: number }[], noise: 0, connected: 0 };
    const node = () => {
      const n: Record<string, unknown> = {
        connect: (next: unknown) => ((made.connected += 1), next),
        gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        Q: { value: 0 }, threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
        attack: { value: 0 }, release: { value: 0 }, curve: null as unknown,
      };
      return n;
    };
    const ac = {
      currentTime: 0, sampleRate: 8000, destination: node(),
      createGain: node, createDynamicsCompressor: node, createWaveShaper: node, createBiquadFilter: node,
      createBuffer: (_c: number, frames: number) => ({ getChannelData: () => new Float32Array(frames) }),
      createBufferSource: () => ({ ...node(), buffer: null, start() { made.noise += 1; } }),
      createOscillator: () => {
        const o = { ...node(), type: "sine", start(t: number) { made.osc.push({ type: o.type, start: t }); }, stop() {} };
        return o;
      },
    };
    return { ac: ac as unknown as BaseAudioContext, made };
  };

  it("take-off is a sparkle plus a whoosh, and a golden one has more", () => {
    const normal = fakeContext();
    scheduleLaunch(normal.ac, 0.6, false, 0);
    expect(normal.made.noise).toBe(1);
    expect(normal.made.osc.length).toBe(4);
    const golden = fakeContext();
    scheduleLaunch(golden.ac, 0.6, true, 0);
    expect(golden.made.osc.length).toBeGreaterThan(normal.made.osc.length);
  });

  it("the landing chime has layers, and the golden one is longer", () => {
    const normal = fakeContext();
    scheduleArrive(normal.ac, 0.6, false, 0);
    expect(normal.made.osc.length).toBeGreaterThanOrEqual(8);
    const golden = fakeContext();
    scheduleArrive(golden.ac, 0.6, true, 0);
    expect(golden.made.osc.length).toBeGreaterThan(normal.made.osc.length);
    const last = Math.max(...golden.made.osc.map((o) => o.start));
    expect(last).toBeGreaterThan(0.4);
  });

  it("`sound={{ launch, land }}` plays your own files", () => {
    const played: string[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        volume = 1;
        constructor(public url: string) {}
        play() {
          played.push(this.url);
          return Promise.resolve();
        }
      },
    );
    render(<WishStar goldenChance={0} sound={{ launch: "/up.mp3", land: "/down.mp3" }} />);
    fireEvent.click(star());
    expect(played).toEqual(["/up.mp3", "/down.mp3"]);
    cleanup();
    played.length = 0;
    render(<WishStar goldenChance={0} sound={{ land: "/down.mp3" }} />);
    fireEvent.click(star());
    expect(played).toEqual(["/down.mp3"]);
  });
});
