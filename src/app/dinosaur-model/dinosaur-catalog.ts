export const PERIODS = [
  'Ediacaran',
  'Cambrian',
  'Ordovician',
  'Silurian',
  'Devonian',
  'Carboniferous',
  'Permian',
  'Triassic',
  'Jurassic',
  'Cretaceous',
  'Paleogene',
  'Neogene',
  'Quaternary',
] as const;

export const GROUPS = [
  'dinosaur',
  'pterosaur',
  'marine reptile',
  'synapsid',
  'mammal',
  'bird',
  'fish',
  'amphibian',
  'invertebrate',
  'other',
] as const;

export const DIETS = ['herbivore', 'carnivore', 'omnivore', 'piscivore', 'insectivore'] as const;

export const LOCOMOTIONS = ['bipedal', 'quadrupedal', 'facultative', 'flying', 'swimming'] as const;

export const UNKNOWN_FACTS = ['length', 'wingspan', 'height', 'weight', 'lived'] as const;

export type UnknownFact = (typeof UNKNOWN_FACTS)[number];

export const IMAGE_KINDS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'baby', label: 'Baby' },
  { value: 'unspecified', label: 'Other' },
] as const;

export interface FossilArea {
  id: string;
  name: string;
}

export const FOSSIL_AREAS: readonly FossilArea[] = [
  { id: 'worldwide', name: 'Worldwide' },
  { id: 'africa', name: 'Africa' },
  { id: 'antarctica', name: 'Antarctica' },
  { id: 'asia', name: 'Asia' },
  { id: 'europe', name: 'Europe' },
  { id: 'north america', name: 'North America' },
  { id: 'south america', name: 'South America' },
  { id: 'oceania', name: 'Oceania' },
  { id: 'atlantic ocean', name: 'Atlantic Ocean' },
  { id: 'pacific ocean', name: 'Pacific Ocean' },
  { id: 'indian ocean', name: 'Indian Ocean' },
  { id: 'arctic ocean', name: 'Arctic Ocean' },
  { id: 'southern ocean', name: 'Southern Ocean' },
];

export function catalogValue(
  allowed: readonly string[],
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return null;
  return (
    allowed.find((item) => item.toLocaleLowerCase('en') === trimmed.toLocaleLowerCase('en')) ?? null
  );
}

export function fossilAreaName(id: string | null | undefined): string {
  const match = FOSSIL_AREAS.find((area) => area.id === id);
  return match?.name ?? id?.trim() ?? '';
}

export function titleLabel(value: string | null | undefined): string {
  const text = value?.trim() ?? '';
  if (!text) return '';
  return text.charAt(0).toLocaleUpperCase('en') + text.slice(1);
}
