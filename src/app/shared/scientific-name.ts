export function shouldShowScientificName(
  commonName: string | null | undefined,
  scientificName: string | null | undefined,
): boolean {
  const scientific = normalize(scientificName);
  return !!scientific && scientific !== normalize(commonName);
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
}
