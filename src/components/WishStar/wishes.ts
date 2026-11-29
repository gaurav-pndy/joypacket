/** A wish can be plain text, or text with a link and/or a code to copy. */
export type WishStarWish =
  | string
  | {
      text: string;
      /** Makes the wish a link: http(s), mailto, tel, or a relative URL. */
      href?: string;
      /** Makes the wish copy this code (a coupon, say) when clicked. */
      code?: string;
    };

export interface NormalizedWish {
  text: string;
  href?: string;
  code?: string;
}

/** Only links that cannot run script: never `javascript:` or `data:`. */
export function safeHref(href: unknown): string | undefined {
  if (typeof href !== "string") return undefined;
  const value = href.trim();
  if (!value) return undefined;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^(\/(?!\/)|\.{1,2}\/|#|\?)/.test(value)) return value;
  return undefined;
}

export function normalizeWish(wish: WishStarWish | null | undefined): NormalizedWish | null {
  if (wish == null) return null;
  if (typeof wish === "string") return wish.trim() ? { text: wish } : null;
  if (typeof wish.text !== "string" || !wish.text.trim()) return null;
  const code = typeof wish.code === "string" && wish.code.trim() ? wish.code.trim() : undefined;
  return { text: wish.text, href: safeHref(wish.href), code };
}

/** Do links like this leave the current site? */
export function isExternal(href: string): boolean {
  if (!/^https?:/i.test(href)) return false;
  try {
    return new URL(href).origin !== window.location.origin;
  } catch {
    return false;
  }
}
