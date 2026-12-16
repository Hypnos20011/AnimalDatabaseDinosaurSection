const WHEEL_SNAP_IDLE_MS = 100;

interface WheelSnapLock {
  timer: ReturnType<typeof setTimeout> | undefined;
  originalValue: string;
  originalPriority: string;
}

const wheelSnapLocks = new WeakMap<HTMLElement, WheelSnapLock>();

function lockCardRowWheelSnap(row: HTMLElement): void {
  const lock = wheelSnapLocks.get(row) ?? {
    timer: undefined,
    originalValue: row.style.getPropertyValue('scroll-snap-type'),
    originalPriority: row.style.getPropertyPriority('scroll-snap-type'),
  };

  if (lock.timer !== undefined) clearTimeout(lock.timer);
  row.style.setProperty('scroll-snap-type', 'none');
  lock.timer = setTimeout(() => restoreCardRowWheelSnap(row), WHEEL_SNAP_IDLE_MS);
  wheelSnapLocks.set(row, lock);
}

export function restoreCardRowWheelSnap(row: HTMLElement): void {
  const lock = wheelSnapLocks.get(row);
  if (!lock) return;

  if (lock.timer !== undefined) clearTimeout(lock.timer);
  wheelSnapLocks.delete(row);
  if (lock.originalValue) {
    row.style.setProperty('scroll-snap-type', lock.originalValue, lock.originalPriority);
  } else {
    row.style.removeProperty('scroll-snap-type');
  }
}

export function scrollCardRow(row: HTMLElement, direction: -1 | 1): void {
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  row.scrollBy({
    left: row.clientWidth * 0.8 * direction,
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
}

export function scrollCardRowWithWheel(row: HTMLElement, event: WheelEvent): void {
  const maxScroll = row.scrollWidth - row.clientWidth;
  if (maxScroll <= 1 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;

  const toPixels = (delta: number) => {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return delta * 16;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return delta * row.clientWidth;
    return delta;
  };
  const deltaX = toPixels(event.deltaX);
  const deltaY = toPixels(event.deltaY);
  if (Math.abs(deltaX) >= Math.abs(deltaY) || deltaY === 0) return;

  const current = Math.max(0, Math.min(maxScroll, row.scrollLeft));
  if (deltaY > 0 && current >= maxScroll - 1) return;
  if (deltaY < 0 && current <= 1) return;

  const next = Math.max(0, Math.min(maxScroll, current + deltaY));
  if (next === current) return;
  lockCardRowWheelSnap(row);
  row.scrollLeft = next;
  event.preventDefault();
}
