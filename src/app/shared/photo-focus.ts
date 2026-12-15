export function photoObjectPosition(
  x: number | null | undefined,
  y: number | null | undefined,
  fallback: string,
): string {
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return fallback;
  }
  const horizontal = Math.min(100, Math.max(0, Math.round(x)));
  const vertical = Math.min(100, Math.max(0, Math.round(y)));
  return `${horizontal}% ${vertical}%`;
}
