export type DisplayLabelKind = 'diet' | 'locomotion' | 'period' | 'group';

const LABELS: Record<DisplayLabelKind, Record<string, string>> = {
  diet: {
    herbivore: 'Herbivore',
    carnivore: 'Carnivore',
    omnivore: 'Omnivore',
    piscivore: 'Piscivore',
    insectivore: 'Insectivore',
  },
  locomotion: {
    bipedal: 'Bipedal',
    quadrupedal: 'Quadrupedal',
    facultative: 'Facultative',
    flying: 'Flying',
    swimming: 'Swimming',
  },
  period: {
    ediacaran: 'Ediacaran',
    cambrian: 'Cambrian',
    ordovician: 'Ordovician',
    silurian: 'Silurian',
    devonian: 'Devonian',
    carboniferous: 'Carboniferous',
    permian: 'Permian',
    triassic: 'Triassic',
    jurassic: 'Jurassic',
    cretaceous: 'Cretaceous',
    paleogene: 'Paleogene',
    neogene: 'Neogene',
    quaternary: 'Quaternary',
  },
  group: {
    dinosaur: 'Dinosaur',
    pterosaur: 'Pterosaur',
    'marine reptile': 'Marine reptile',
    synapsid: 'Synapsid',
    mammal: 'Mammal',
    bird: 'Bird',
    fish: 'Fish',
    amphibian: 'Amphibian',
    invertebrate: 'Invertebrate',
    other: 'Other',
  },
};

export function displayLabel(kind: DisplayLabelKind, value: string): string {
  return LABELS[kind][value.trim().toLowerCase()] ?? value;
}
