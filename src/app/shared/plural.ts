export interface WordUnit {
  one: string;
  other: string;
}

const englishNumberFormat = new Intl.NumberFormat('en');

export function pluralWord(count: number, unit: WordUnit): string {
  return count === 1 ? unit.one : unit.other;
}

export function formatCount(count: number, unit: WordUnit): string {
  return `${englishNumberFormat.format(count)} ${pluralWord(count, unit)}`;
}
