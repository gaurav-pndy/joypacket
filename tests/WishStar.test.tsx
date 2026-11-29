import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WishStar as RealWishStar } from "../src/wish-star";
import type { WishStarProps } from "../src/wish-star";

// Golden stars are random by default; these tests need a predictable star.
const WishStar = (props: WishStarProps) => <RealWishStar goldenChance={0} {...props} />;

const star = () => screen.getByRole("button", { name: /make a wish/i });
const live = () => screen.getByRole("status");
const root = (c: HTMLElement) => c.querySelector<HTMLElement>(".jp-wish-star")!;
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no canvas: the flight lands immediately, which is what we want.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WishStar", () => {
  it("renders an accessible star button in the chosen corner", () => {
    const { container } = render(<WishStar position="bottom-left" />);
    expect(star().getAttribute("aria-label")).toBe("Make a wish");
    expect(root(container).className).toContain("jp-wish-star--bottom-left");
    expect(root(container).dataset.phase).toBe("idle");
  });

  it("a click launches the star and shows one of the wishes", () => {
    const onWish = vi.fn();
    const { container } = render(<WishStar wishes={["Be well"]} onWish={onWish} />);
    fireEvent.click(star());
    expect(root(container).dataset.phase).toBe("away");
    expect(live().textContent).toBe("Be well");
    expect(container.ownerDocument.querySelector(".jp-wish-star__wish")?.textContent).toBe("Be well");
    expect(onWish).toHaveBeenCalledTimes(1);
    expect(onWish).toHaveBeenCalledWith("Be well", { golden: false, href: undefined });
  });

  it("the wish fades away, then the star comes back after the cooldown", () => {
    const { container } = render(
      <WishStar wishes={["Hi"]} wishDuration={1000} cooldown={3000} />,
    );
    fireEvent.click(star());
    tick(900);
    expect(live().textContent).toBe("Hi");
    tick(200);
    expect(live().textContent).toBe("");
    tick(500);
    expect(document.querySelector(".jp-wish-star__wish")).toBeNull();
    expect(root(container).dataset.phase).toBe("away");
    tick(2000);
    expect(root(container).dataset.phase).toBe("idle");
  });

  it("ignores clicks while the star is away", () => {
    const onWish = vi.fn();
    render(<WishStar wishes={["Hi"]} onWish={onWish} />);
    fireEvent.click(star());
    fireEvent.click(star());
    expect(onWish).toHaveBeenCalledTimes(1);
  });

  it("flies silently with wishes={[]}", () => {
    const onWish = vi.fn();
    const { container } = render(<WishStar wishes={[]} onWish={onWish} />);
    fireEvent.click(star());
    expect(root(container).dataset.phase).toBe("away");
    expect(live().textContent).toBe("");
    expect(onWish).not.toHaveBeenCalled();
  });

  it("never shows the same wish twice in a row", () => {
    render(<WishStar wishes={["A", "B"]} wishDuration={100} cooldown={200} />);
    let previous = "";
    for (let i = 0; i < 12; i++) {
      fireEvent.click(star());
      const text = live().textContent!;
      expect(text).not.toBe(previous);
      previous = text;
      tick(300);
    }
  });

  it("uses the built-in wishes when none are given", () => {
    render(<WishStar />);
    fireEvent.click(star());
    expect(live().textContent!.length).toBeGreaterThan(5);
  });

  it("skips the flight (no canvas) when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<WishStar wishes={["Calm"]} />);
    fireEvent.click(star());
    expect(document.querySelector(".jp-wish-star__canvas")).toBeNull();
    expect(live().textContent).toBe("Calm");
  });

  it("launches by itself with autoLaunchEvery", () => {
    const { container } = render(<WishStar wishes={["Auto"]} autoLaunchEvery={2000} appearAfter={0} />);
    expect(root(container).dataset.phase).toBe("idle");
    tick(2100);
    expect(root(container).dataset.phase).toBe("away");
    expect(live().textContent).toBe("Auto");
  });

  it("does not launch by itself by default", () => {
    const { container } = render(<WishStar />);
    tick(10 * 60 * 1000);
    expect(root(container).dataset.phase).toBe("idle");
  });

  it("plays sound only when asked, and only for a real click", () => {
    let created = 0;
    class FakeAudio {
      state = "running";
      constructor() {
        created++;
      }
    }
    vi.stubGlobal("AudioContext", FakeAudio);
    window.AudioContext = FakeAudio as unknown as typeof AudioContext;

    render(<WishStar wishes={["x"]} />);
    fireEvent.click(star());
    expect(created).toBe(0);
    cleanup();

    render(<WishStar wishes={["x"]} sound autoLaunchEvery={1000} appearAfter={0} />);
    tick(1100); // launched by itself: browsers block sound without a click
    expect(created).toBe(0);
    cleanup();

    render(<WishStar wishes={["x"]} sound />);
    fireEvent.click(star());
    expect(created).toBe(1);
  });

  it("falls back to the default colour when given an invalid one", () => {
    const { container } = render(<WishStar color="url(javascript:alert(1))" />);
    const style = root(container).getAttribute("style") ?? "";
    expect(style).toContain("#ffd84d");
    expect(style).not.toContain("javascript");
  });

  it("fades in a moment after load, and not before", () => {
    const { container } = render(<WishStar appearAfter={1500} />);
    expect(root(container).dataset.armed).toBe("false");
    expect(root(container).className).toContain("jp-wish-star--waiting");
    expect(star().getAttribute("tabindex")).toBe("-1");
    tick(1400);
    expect(root(container).dataset.armed).toBe("false");
    tick(200);
    expect(root(container).dataset.armed).toBe("true");
    expect(root(container).className).not.toContain("jp-wish-star--waiting");
    expect(star().getAttribute("tabindex")).toBe("0");
  });

  it("appears at once with appearAfter={0}", () => {
    const { container } = render(<WishStar appearAfter={0} />);
    expect(root(container).dataset.armed).toBe("true");
  });

  it("does not auto-launch before it has appeared", () => {
    const { container } = render(<WishStar autoLaunchEvery={500} appearAfter={5000} />);
    tick(4000);
    expect(root(container).dataset.phase).toBe("idle");
  });

  it("is small and quiet by default, and the look can be tuned", () => {
    const { container, rerender } = render(<WishStar />);
    let style = root(container).getAttribute("style") ?? "";
    expect(style).toContain("--jp-wish-size: 18px");
    expect(style).toContain("--jp-wish-rest: 0.6");
    rerender(<WishStar size={30} restingOpacity={0.8} />);
    style = root(container).getAttribute("style") ?? "";
    expect(style).toContain("--jp-wish-size: 30px");
    expect(style).toContain("--jp-wish-rest: 0.8");
    rerender(<WishStar restingOpacity={9} />);
    expect(root(container).getAttribute("style")).toContain("--jp-wish-rest: 1");
  });

  it("can be rendered on the server", () => {
    const html = renderToString(<WishStar position="left-center" />);
    expect(html).toContain("jp-wish-star--left-center");
    expect(html).not.toContain("jp-wish-star__wish");
  });
});
