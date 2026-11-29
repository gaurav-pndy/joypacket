/**
 * WishStar tells the page what it is doing through two window events, so other
 * components (like the pixel pet) can react without importing each other.
 */
export const WISH_STAR_EVENTS = {
  launch: "joypacket:wish-launch",
  land: "joypacket:wish-land",
} as const;

export interface WishStarEventDetail {
  /** Was it the rare golden star? */
  golden: boolean;
  /** The wish text, or null for a silent flight. */
  wish: string | null;
  /** Viewport position: the star's start (launch) or landing spot (land). */
  x: number;
  y: number;
}

export function emitWishEvent(kind: keyof typeof WISH_STAR_EVENTS, detail: WishStarEventDetail) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(WISH_STAR_EVENTS[kind], { detail }));
  } catch {
    /* events are optional */
  }
}
