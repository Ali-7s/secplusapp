/**
 * Where each page of this tab's history was scrolled to, so Back and Forward return to the same spot. The page
 * scrolls inside the side-nav content, not the window, so neither the browser nor the router does this on its own.
 *
 * Each history entry gets its own key in its history state (the router's navigation ids start again after a
 * refresh, so they cannot tell entries apart). Positions are kept in sessionStorage, which belongs to the tab just
 * as its history does, so they survive a refresh too.
 */

const STORE = 'sp-scroll';
const KEY = 'spScroll';
/** Entries kept: older ones are as far back as anyone presses Back. */
const MAX = 60;
/**
 * How long a position is held once reached, while the page finishes drawing (content loading in, or a page that
 * scrolls itself to the top as it opens), and the longest it waits for the page to grow tall enough to reach it.
 */
const HOLD_MS = 1000;
const WAIT_MS = 5000;

/** Whether the app is putting back a page's remembered position, so pages leave the scrolling to it. */
let restoring = false;
export function isRestoring(): boolean { return restoring; }
export function setRestoring(on: boolean) { restoring = on; }

type Positions = Record<string, number>;

function load(): Positions {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
    return v && typeof v === 'object' ? v as Positions : {};
  } catch {
    return {};
  }
}

/** The key in a history state, if it has one. */
export function keyOf(state: unknown): string | undefined {
  const have = (state as Record<string, unknown> | null)?.[KEY];
  return typeof have === 'string' ? have : undefined;
}

/** This history entry's key, giving it one if it has none yet (a new page, or the router replaced its state). */
export function entryKey(): string {
  const state = history.state as Record<string, unknown> | null;
  const have = keyOf(state);
  if (have) return have;
  const key = Math.random().toString(36).slice(2, 10);
  history.replaceState({ ...(state ?? {}), [KEY]: key }, '');
  return key;
}

export function savePosition(key: string, top: number) {
  const all = load();
  delete all[key];
  all[key] = Math.round(top);
  const keys = Object.keys(all);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX))) delete all[k];
  try { sessionStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage full or blocked: Back starts at the top */ }
}

export function savedPosition(key: string): number | undefined {
  return load()[key];
}

/**
 * Runs `place` every frame until it reports the spot reached, then for a moment more while the page draws, since
 * content that loads in (or a page that scrolls itself to the top as it opens) would otherwise move it. Any
 * scrolling of your own ends it. `place` returns whether the spot is reached.
 */
function hold(place: () => boolean, done?: () => void) {
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  let over = false;
  const stop = () => {
    if (over) return;
    over = true;
    for (const type of inputs) document.removeEventListener(type, stop, true);
    done?.();
  };
  // Keys reach the document even with nothing focused in the page.
  for (const type of inputs) document.addEventListener(type, stop, { passive: true, capture: true });
  const start = performance.now();
  let reached: number | undefined;
  const step = () => {
    if (over) return;
    const now = performance.now();
    if (place()) reached ??= now;
    if ((reached === undefined || now - reached < HOLD_MS) && now - start < WAIT_MS) requestAnimationFrame(step);
    else stop();
  };
  step();
}

/** Scrolls back to `top` and holds it there while the page draws; ends the app's restoring when done. */
export function holdPosition(scroller: HTMLElement, top: number) {
  restoring = true;
  hold(() => {
    if (Math.abs(scroller.scrollTop - top) > 1) scroller.scrollTop = top;
    return Math.abs(scroller.scrollTop - top) <= 1;
  }, () => (restoring = false));
}

/** Scrolls an element to the top of the page once it is drawn, and keeps it there while the page settles. */
export function holdInView(find: () => HTMLElement | null) {
  let at: number | undefined;
  hold(() => {
    const el = find();
    if (!el) return false;
    const top = el.getBoundingClientRect().top;
    if (at === undefined || Math.abs(top - at) > 2) {
      el.scrollIntoView({ block: 'start' });
      at = el.getBoundingClientRect().top;
    }
    return true;
  });
}
