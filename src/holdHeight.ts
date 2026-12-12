/**
 * Keeps the results area from shrinking while a search is running, so the tile-mode search
 * panel under it (position: sticky) stands still instead of jumping as the old result is
 * removed and the new one is drawn piece by piece.
 *
 * The area's height is tracked while nothing is pending; the first pending status that mounts
 * pins it as a minimum height, and the last one to unmount releases it two frames later,
 * after the new result has been laid out. Only in tile mode; the classic layout is untouched.
 */
let area: HTMLElement | null = null;
let observer: ResizeObserver | null = null;
let lastHeight = 0;
let holds = 0;

/** Ref callback for the results area. */
export function trackResultsArea(node: HTMLElement | null): void {
  observer?.disconnect();
  observer = null;
  area = node;
  if (!node || typeof ResizeObserver === 'undefined') return;
  lastHeight = node.offsetHeight;
  observer = new ResizeObserver(() => {
    if (holds === 0 && area) lastHeight = area.offsetHeight;
  });
  observer.observe(node);
}

const inTileMode = () => Boolean(area?.closest('[data-pills="on"]'));

export function holdResultsHeight(): void {
  holds++;
  if (holds === 1 && area && lastHeight > 0 && inTileMode()) {
    area.style.minBlockSize = `${lastHeight}px`;
  }
}

export function releaseResultsHeight(): void {
  holds = Math.max(0, holds - 1);
  if (holds > 0) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (holds === 0 && area) {
        area.style.minBlockSize = '';
        lastHeight = area.offsetHeight;
      }
    })
  );
}
