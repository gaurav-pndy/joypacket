import type { WishStarLimit } from "./limit";
import type { WishStarWish } from "./wishes";

export type { WishStarLimit, WishStarWish };

export type WishStarPosition =
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "top-left"
  | "top-center"
  | "top-right"
  | "left-top"
  | "left-center"
  | "left-bottom"
  | "right-top"
  | "right-center"
  | "right-bottom";

/** What the star leaves behind while it flies. */
export type WishStarTrail = "sparkle" | "comet" | "rainbow" | "pixel" | "none";

/** The shape of the flight across the screen. */
export type WishStarPath = "arc" | "straight" | "wave";

export interface WishStarProps {
  /** Where the little star waits. Default `"top-right"`. */
  position?: WishStarPosition;
  /** Star width in px (height follows). Default 18: small on purpose. */
  size?: number;
  /**
   * How visible the star is while it waits, from 0 to 1. Default 0.6: a
   * quiet easter egg that lights up when the visitor hovers or focuses it.
   */
  restingOpacity?: number;
  /**
   * Ms before the star fades in after the page loads, so it is found rather
   * than shown. `0` for right away, `null` for no timer. Default 1500.
   */
  appearAfter?: number | null;
  /**
   * Also (or instead) wait until the visitor has scrolled this fraction of
   * the page, e.g. `0.25`. The star appears when either this or `appearAfter`
   * happens first; set `appearAfter={null}` to use only scrolling.
   */
  appearOnScroll?: number | null;
  /**
   * Keeps the star from getting annoying: at most `max` wishes per browser
   * `"session"` or per `"day"`. After that the star stays away. Default none.
   */
  limit?: WishStarLimit | null;
  /** Storage key for `limit`, to count several stars separately. */
  storageKey?: string;
  /**
   * A CSS selector for page content the wish should not land on (links,
   * buttons, headings, images...). The star picks the clearest spot. Pass
   * `false` to land anywhere. Default covers common content; add the
   * attribute `data-wish-avoid` to any element to protect it.
   */
  avoid?: string | false;
  /** Distance in px from the screen edge(s). Default 24. */
  offset?: number;
  /**
   * The wishes to show (one is picked at random, never the same twice in a
   * row). Replaces the built-in wishes. Pass `[]` to fly without a message.
   * An item is a string, or `{ text, href }` for a link, or `{ text, code }`
   * for a wish that copies a code (a coupon, say) when clicked.
   */
  wishes?: WishStarWish[];
  /**
   * Chance (0 to 1) that a launch is a rare golden star: bigger, brighter,
   * with a special wish and a longer chime. `0` turns it off. Default 0.1.
   */
  goldenChance?: number;
  /** Wishes for the golden star. Replaces the built-in golden wishes. */
  goldenWishes?: WishStarWish[];
  /** How long the wish stays on screen, in ms. Default 4500. */
  wishDuration?: number;
  /** Star colour, `#rgb` or `#rrggbb`. Default a warm yellow. */
  color?: string;
  /** Trail style. Default `"sparkle"`. */
  trail?: WishStarTrail;
  /** Colours for the trail (`#rgb`/`#rrggbb`). Defaults depend on `trail`. */
  trailColors?: string[];
  /** The route the star takes. Default `"arc"`. */
  path?: WishStarPath;
  /** Flight time in ms. Default 1900. */
  duration?: number;
  /**
   * Click sound. `true` plays a synthesized whoosh and chime (no file
   * needed). A string is the URL of your own take-off sound, or pass
   * `{ launch, land }` with a URL for either moment. Default `false`.
   */
  sound?: boolean | string | { launch?: string; land?: string };
  /** Sound volume from 0 to 1. Default 0.6. */
  volume?: number;
  /** Ms after landing before the star comes back. Default 5000. */
  cooldown?: number;
  /** Ms between little idle twinkles, or `null` for none. Default 8000. */
  twinkleEvery?: number | null;
  /**
   * Make the star launch by itself now and then: a number of ms, or a
   * `[min, max]` range. `null` (default) means only when clicked.
   */
  autoLaunchEvery?: number | [number, number] | null;
  /** CSS z-index. Default 9999. */
  zIndex?: number;
  className?: string;
  /** Called with the wish text when it appears. */
  onWish?: (wish: string, info: { golden: boolean; href?: string }) => void;
}
