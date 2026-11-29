/**
 * Optionally limits how often the star shows up, so it never gets annoying:
 * at most `max` wishes per browser session or per day.
 */
export interface WishStarLimit {
  per: "session" | "day";
  max: number;
}

const memory = new Map<string, number>();
const today = () => new Date().toISOString().slice(0, 10);

function read(limit: WishStarLimit, key: string): number {
  try {
    if (limit.per === "session") {
      return Number(window.sessionStorage.getItem(`${key}:session`)) || 0;
    }
    const raw = window.localStorage.getItem(`${key}:day`);
    const saved = raw ? (JSON.parse(raw) as { d?: string; n?: number }) : null;
    return saved && saved.d === today() ? Number(saved.n) || 0 : 0;
  } catch {
    return memory.get(`${key}:${limit.per}`) ?? 0;
  }
}

function write(limit: WishStarLimit, key: string, count: number) {
  memory.set(`${key}:${limit.per}`, count);
  try {
    if (limit.per === "session") {
      window.sessionStorage.setItem(`${key}:session`, String(count));
    } else {
      window.localStorage.setItem(`${key}:day`, JSON.stringify({ d: today(), n: count }));
    }
  } catch {
    /* storage can be blocked: the in-memory count still applies */
  }
}

export function limitReached(limit: WishStarLimit | null | undefined, key: string): boolean {
  if (!limit || typeof window === "undefined") return false;
  return read(limit, key) >= Math.max(0, limit.max);
}

/** Counts one wish. Returns true when that was the last one allowed. */
export function countWish(limit: WishStarLimit | null | undefined, key: string): boolean {
  if (!limit || typeof window === "undefined") return false;
  const next = read(limit, key) + 1;
  write(limit, key, next);
  return next >= Math.max(0, limit.max);
}
