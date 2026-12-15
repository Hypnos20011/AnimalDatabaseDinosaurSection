const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

function formatMya(value: number): string {
  return numberFormat.format(value);
}

function hasNumber(value: number | null | undefined): value is number {
  return value !== null && value !== undefined && Number.isFinite(Number(value));
}

export function formatLived(
  min: number | null | undefined,
  max: number | null | undefined,
  unknown = false,
): string {
  if (unknown) return 'Lived unknown';
  const hasMin = hasNumber(min);
  const hasMax = hasNumber(max);
  if (hasMin && hasMax) {
    const low = Number(min);
    const high = Number(max);
    return low === high
      ? `lived ${formatMya(low)} million years ago`
      : `lived ${formatMya(low)} to ${formatMya(high)} million years ago`;
  }
  if (hasMin) return `lived from ${formatMya(Number(min))} million years ago`;
  if (hasMax) return `lived until ${formatMya(Number(max))} million years ago`;
  return '';
}
