import {
  createElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { isHexColor } from "../PixelPet/pets/color";
import { DEFAULT_AVOID, DEFAULT_GOLDEN_WISHES, DEFAULT_WISHES } from "./defaults";
import { emitWishEvent } from "./events";
import {
  chooseLanding,
  collectAvoidRects,
  pickNearby,
  pickTarget,
  startFlight,
  type Point,
} from "./flight";
import { countWish, limitReached } from "./limit";
import { playArriveSound, playLaunchSound, playUrlSound } from "./sound";
import { STAR_H, STAR_ROWS, STAR_W, starColors } from "./starBitmap";
import type { WishStarProps } from "./types";
import { isExternal, normalizeWish, type NormalizedWish } from "./wishes";
import "./WishStar.css";

// useLayoutEffect warns during server rendering, so fall back to useEffect.
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const DEFAULT_COLOR = "#ffd84d";
const GOLD = "#ffe27a";
const GOLD_TRAIL = ["#fff6c2", "#ffd84d", "#ff9f1c", "#ffffff"];
const DEFAULT_KEY = "joypacket-wish-star";
const LEAVE_MS = 320;
const HOLD_RELEASE_MS = 1500;

interface Launch {
  from: Point;
  to: Point;
  bend: number;
  reduced: boolean;
  wish: NormalizedWish | null;
  /** Launched by a real click (only those make sound). */
  byUser: boolean;
  golden: boolean;
}

interface Wish extends NormalizedWish {
  id: number;
  x: number;
  y: number;
  leaving: boolean;
  golden: boolean;
}

/** The star as crisp SVG rects, one per run of same-coloured pixels. */
function StarArt({ color }: { color: string }) {
  const palette = starColors(color);
  const rects: ReactNode[] = [];
  STAR_ROWS.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const code = row[x];
      if (code === ".") {
        x++;
        continue;
      }
      let end = x;
      while (end + 1 < row.length && row[end + 1] === code) end++;
      rects.push(
        <rect key={`${x}-${y}`} x={x} y={y} width={end - x + 1} height={1} fill={palette[code]} />,
      );
      x = end + 1;
    }
  });
  return (
    <svg
      className="jp-wish-star__art"
      viewBox={`0 0 ${STAR_W} ${STAR_H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rects}
    </svg>
  );
}

/**
 * A tiny, quiet star that waits at the edge of the page. Click it and it
 * shoots across the screen, leaving a trail, and a random wish appears where
 * it lands. Once in a while it is a rare golden star.
 */
export function WishStar({
  position = "top-right",
  size = 18,
  restingOpacity = 0.6,
  appearAfter = 1500,
  appearOnScroll = null,
  limit = null,
  storageKey = DEFAULT_KEY,
  avoid = DEFAULT_AVOID,
  offset = 24,
  wishes,
  goldenChance = 0.1,
  goldenWishes,
  wishDuration = 4500,
  color = DEFAULT_COLOR,
  trail = "sparkle",
  trailColors,
  path = "arc",
  duration = 1900,
  sound = false,
  volume = 0.6,
  cooldown = 5000,
  twinkleEvery = 8000,
  autoLaunchEvery = null,
  zIndex = 9999,
  className = "",
  onWish,
}: WishStarProps) {
  const starColor = isHexColor(color) ? color : DEFAULT_COLOR;

  const timeTrigger = appearAfter != null;
  const scrollTrigger = appearOnScroll != null;
  const [phase, setPhase] = useState<"idle" | "away">("idle");
  // The star fades in a moment after load, so it is found, not shown.
  const [armed, setArmed] = useState(
    (!timeTrigger && !scrollTrigger) || (timeTrigger && appearAfter <= 0),
  );
  const [spent, setSpent] = useState(false); // visit limit reached
  const [hint, setHint] = useState(false);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [showCanvas, setShowCanvas] = useState(false);
  const [wish, setWish] = useState<Wish | null>(null);
  const [hold, setHold] = useState(false);
  const [copied, setCopied] = useState(false);
  const [twinkling, setTwinkling] = useState(false);
  const [autoTick, setAutoTick] = useState(0);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wishRef = useRef<HTMLElement>(null);
  const phaseRef = useRef<"idle" | "away">("idle");
  const spentRef = useRef(false);
  const reachedRef = useRef(false);
  const releasedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const lastText = useRef("");
  const wishId = useRef(0);

  // Always read the latest props from event handlers and timers.
  const latest = useRef({} as Record<string, unknown>);
  latest.current = {
    wishes, goldenChance, goldenWishes, wishDuration, sound, volume, cooldown,
    duration, path, trail, trailColors, onWish, starColor, size, restingOpacity,
    limit, storageKey, avoid,
  };
  const now = () =>
    latest.current as unknown as Required<
      Pick<WishStarProps, "wishDuration" | "volume" | "cooldown" | "duration" | "path" | "trail" | "size" | "restingOpacity" | "storageKey">
    > &
      Pick<WishStarProps, "wishes" | "goldenChance" | "goldenWishes" | "sound" | "trailColors" | "onWish" | "limit" | "avoid"> & {
        starColor: string;
      };

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  // Already used up today / this session? Then stay hidden.
  useEffect(() => {
    if (limitReached(limit, storageKey)) {
      spentRef.current = true;
      setSpent(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Appear after a delay, or once the visitor has scrolled far enough.
  useEffect(() => {
    if (armed || !timeTrigger) return;
    const id = window.setTimeout(() => setArmed(true), Math.max(0, appearAfter));
    return () => window.clearTimeout(id);
  }, [armed, timeTrigger, appearAfter]);

  useEffect(() => {
    if (armed || !scrollTrigger) return;
    const check = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room <= 4) {
        // Nothing to scroll: do not wait for a scroll that cannot happen.
        if (!timeTrigger) setArmed(true);
        return;
      }
      if (window.scrollY / room >= (appearOnScroll as number)) setArmed(true);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [armed, scrollTrigger, timeTrigger, appearOnScroll]);

  // Touch screens have no hover, so give the newcomer a small nudge once.
  useEffect(() => {
    if (!armed || spent) return;
    if (typeof window.matchMedia !== "function") return;
    if (!window.matchMedia("(hover: none)").matches) return;
    setHint(true);
    const id = window.setTimeout(() => setHint(false), 3400);
    return () => window.clearTimeout(id);
  }, [armed, spent]);

  const visible = armed && !spent;

  /** Picks a wish at random, never the same one twice in a row. */
  const pickWish = useCallback((golden: boolean): NormalizedWish | null => {
    const props = now();
    const normal = props.wishes ?? DEFAULT_WISHES;
    let pool = normal;
    if (golden) {
      if (props.goldenWishes !== undefined) {
        if (props.goldenWishes.length) pool = props.goldenWishes;
      } else if (normal.length) {
        pool = DEFAULT_GOLDEN_WISHES;
      }
    }
    const options = pool
      .map((w) => normalizeWish(w))
      .filter((w): w is NormalizedWish => w !== null);
    if (!options.length) return null;
    const fresh = options.filter((w) => w.text !== lastText.current);
    const choices = fresh.length ? fresh : options;
    const picked = choices[Math.floor(Math.random() * choices.length)];
    lastText.current = picked.text;
    return picked;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startWish = useCallback(
    (byUser: boolean) => {
      const button = buttonRef.current;
      if (!button || phaseRef.current !== "idle" || spentRef.current) return;
      const props = now();

      const rect = button.getBoundingClientRect();
      const from = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const chance = Math.min(1, Math.max(0, props.goldenChance ?? 0.1));
      const golden = chance > 0 && Math.random() < chance;
      const chosen = pickWish(golden);

      const to = reduced
        ? pickNearby(from, width, height)
        : props.avoid === false
          ? pickTarget(from, width, height)
          : chooseLanding(from, width, height, collectAvoidRects(props.avoid ?? DEFAULT_AVOID, width, height));

      const sfx = props.sound;
      if (byUser && sfx) {
        if (sfx === true) playLaunchSound(props.volume, golden);
        else if (typeof sfx === "string") playUrlSound(sfx, props.volume);
        else if (sfx.launch) playUrlSound(sfx.launch, props.volume);
      }

      reachedRef.current = countWish(props.limit, props.storageKey);
      emitWishEvent("launch", { golden, wish: chosen?.text ?? null, x: from.x, y: from.y });

      phaseRef.current = "away";
      setPhase("away");
      setHint(false);
      setShowCanvas(!reduced);
      setLaunch({
        from, to, reduced, byUser, golden,
        bend: Math.random() < 0.5 ? 1 : -1,
        wish: chosen,
      });
    },
    [pickWish],
  );
  const startRef = useRef(startWish);
  startRef.current = startWish;

  const arrive = useCallback(
    (l: Launch) => {
      const props = now();
      const sfx = props.sound;
      if (l.byUser && sfx) {
        if (sfx === true) playArriveSound(props.volume, l.golden);
        else if (typeof sfx === "object" && sfx.land) playUrlSound(sfx.land, props.volume);
      }
      emitWishEvent("land", { golden: l.golden, wish: l.wish?.text ?? null, x: l.to.x, y: l.to.y });
      if (l.wish) {
        releasedRef.current = false;
        setCopied(false);
        setHold(false);
        setWish({ ...l.wish, id: ++wishId.current, x: l.to.x, y: l.to.y, leaving: false, golden: l.golden });
        props.onWish?.(l.wish.text, { golden: l.golden, href: l.wish.href });
      }
      later(() => {
        if (reachedRef.current) {
          // That was the last wish allowed: the star stays away.
          spentRef.current = true;
          setSpent(true);
        } else {
          phaseRef.current = "idle";
        }
        setPhase("idle");
        setLaunch(null);
      }, Math.max(props.cooldown, 0));
    },
    [later],
  );

  // How long the wish stays: its duration, then a short grace after a hover.
  useEffect(() => {
    if (!wish || wish.leaving || hold) return;
    const ms = releasedRef.current ? HOLD_RELEASE_MS : now().wishDuration;
    const id = window.setTimeout(
      () => setWish((w) => (w && w.id === wish.id ? { ...w, leaving: true } : w)),
      ms,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wish?.id, wish?.leaving, hold]);

  useEffect(() => {
    if (!wish?.leaving) return;
    const id = window.setTimeout(() => setWish(null), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [wish?.id, wish?.leaving]);

  // Run the flight on the canvas once it is mounted.
  useEffect(() => {
    if (!launch) return;
    if (launch.reduced) {
      arrive(launch);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(document.documentElement.clientWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const props = now();
    return startFlight({
      canvas,
      from: launch.from,
      to: launch.to,
      path: props.path ?? "arc",
      bend: launch.bend,
      duration: props.duration ?? 1900,
      size: props.size ?? 18,
      restOpacity: Math.min(1, Math.max(0, props.restingOpacity ?? 0.6)),
      color: launch.golden ? GOLD : props.starColor,
      golden: launch.golden,
      trail: props.trail ?? "sparkle",
      trailColors:
        launch.golden && props.trail !== "rainbow" ? GOLD_TRAIL : props.trailColors,
      onArrive: () => arrive(launch),
      onDone: () => setShowCanvas(false),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launch, arrive]);

  // Keep the wish inside the viewport, above the landing spot if possible.
  useIsoLayoutEffect(() => {
    const el = wishRef.current;
    if (!el || !wish) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.min(Math.max(wish.x - w / 2, margin), Math.max(margin, vw - margin - w));
    let top = wish.y - h - 22;
    if (top < margin) top = Math.min(wish.y + 22, Math.max(margin, vh - margin - h));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [wish?.id]);

  // A little idle twinkle now and then.
  useEffect(() => {
    if (phase !== "idle" || !visible || !twinkleEvery) return;
    let off = 0;
    const id = window.setInterval(() => {
      setTwinkling(true);
      off = window.setTimeout(() => setTwinkling(false), 900);
    }, twinkleEvery);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(off);
      setTwinkling(false);
    };
  }, [phase, visible, twinkleEvery]);

  // Optional: launch on its own every so often (silently).
  const autoKey = JSON.stringify(autoLaunchEvery);
  useEffect(() => {
    if (phase !== "idle" || !visible || autoLaunchEvery == null) return;
    const [min, max] = Array.isArray(autoLaunchEvery)
      ? autoLaunchEvery
      : [autoLaunchEvery, autoLaunchEvery];
    const delay = Math.max(500, min + Math.random() * Math.max(0, max - min));
    const id = window.setTimeout(() => {
      if (document.hidden) setAutoTick((n) => n + 1);
      else startRef.current(false);
    }, delay);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, visible, autoKey, autoTick]);

  const copyCode = (code: string) => {
    try {
      void navigator.clipboard?.writeText(code).catch(() => undefined);
    } catch {
      /* clipboard is optional */
    }
    setCopied(true);
    releasedRef.current = true;
    later(() => setCopied(false), 1800);
  };

  const vars = {
    "--jp-wish-size": `${size}px`,
    "--jp-wish-rest": Math.min(1, Math.max(0, restingOpacity)),
    "--jp-wish-offset": `${offset}px`,
    "--jp-wish-color": starColor,
    "--jp-wish-z": zIndex,
  } as CSSProperties;

  const classes = [
    "jp-wish-star",
    `jp-wish-star--${position}`,
    `jp-wish-star--${phase}`,
    !visible && "jp-wish-star--waiting",
    twinkling && "jp-wish-star--twinkle",
    hint && "jp-wish-star--hint",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const tag = wish?.href ? "a" : wish?.code ? "button" : "div";
  const interactive = tag !== "div";
  const external = wish?.href ? isExternal(wish.href) : false;

  return (
    <>
      <div className={classes} style={vars} data-phase={phase} data-armed={visible}>
        <button
          ref={buttonRef}
          type="button"
          className="jp-wish-star__button"
          aria-label="Make a wish"
          aria-disabled={phase !== "idle"}
          tabIndex={phase === "idle" && visible ? 0 : -1}
          onClick={() => startWish(true)}
        >
          <StarArt color={starColor} />
        </button>
      </div>

      {showCanvas && (
        <canvas
          ref={canvasRef}
          className="jp-wish-star__canvas"
          style={vars}
          aria-hidden="true"
        />
      )}

      {wish &&
        createElement(
          tag,
          {
            ref: wishRef,
            className: [
              "jp-wish-star__wish",
              wish.golden && "is-golden",
              interactive && "is-interactive",
              wish.leaving && "is-leaving",
            ]
              .filter(Boolean)
              .join(" "),
            style: vars,
            "aria-hidden": interactive ? undefined : true,
            ...(tag === "a"
              ? {
                  href: wish.href,
                  ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
                }
              : {}),
            ...(tag === "button"
              ? { type: "button", onClick: () => copyCode(wish.code as string) }
              : {}),
            ...(interactive
              ? {
                  onMouseEnter: () => setHold(true),
                  onMouseLeave: () => {
                    releasedRef.current = true;
                    setHold(false);
                  },
                  onFocus: () => setHold(true),
                  onBlur: () => {
                    releasedRef.current = true;
                    setHold(false);
                  },
                  onKeyDown: (event: React.KeyboardEvent) => {
                    if (event.key === "Escape") {
                      setHold(false);
                      setWish((w) => (w ? { ...w, leaving: true } : w));
                    }
                  },
                }
              : {}),
          },
          wish.golden && <span className="jp-wish-star__tag">✦ golden wish ✦</span>,
          <span className="jp-wish-star__text">
            {wish.text}
            {tag === "a" && (
              <span className="jp-wish-star__arrow" aria-hidden="true">
                {external ? " ↗" : " →"}
              </span>
            )}
          </span>,
          wish.code && (
            <span className="jp-wish-star__code">
              {copied ? "Copied ✓" : `${wish.code}  ⧉`}
            </span>
          ),
        )}

      {/* Screen readers: a live region that exists before its text changes. */}
      <div className="jp-wish-star__sr" role="status" aria-live="polite">
        {wish && !wish.leaving
          ? `${wish.golden ? "Golden wish. " : ""}${wish.text}${wish.code ? `. Code: ${wish.code}` : ""}`
          : ""}
      </div>
    </>
  );
}
