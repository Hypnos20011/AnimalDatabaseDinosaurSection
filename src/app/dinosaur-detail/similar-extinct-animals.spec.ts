import { similarExtinctAnimals } from './similar-extinct-animals-ranking';
import { sampleDinosaur } from '../testing/sample-dinosaur';

describe('similarExtinctAnimals', () => {
  it('ranks approved animals by matching extinct traits and excludes unrelated records', () => {
    const current = sampleDinosaur({
      id: 1,
      group: 'dinosaur',
      family: 'Tyrannosauridae',
      clade: 'Theropoda',
      period: 'Cretaceous',
      fossilAreas: ['north america', 'asia'],
    });
    const catalog = [
      sampleDinosaur({ id: 1 }),
      sampleDinosaur({
        id: 2,
        commonName: 'Full match',
        group: ' dinosaur ',
        family: 'Tyrannosauridae',
        clade: 'Theropoda',
        period: 'Cretaceous',
        fossilAreas: ['Asia', 'North America'],
      }),
      sampleDinosaur({
        id: 3,
        commonName: 'Group and period',
        family: 'Different family',
        clade: 'Different clade',
        group: 'dinosaur',
        period: 'Cretaceous',
        fossilAreas: [],
      }),
      sampleDinosaur({
        id: 4,
        commonName: 'Period only',
        group: 'pterosaur',
        family: 'Different family',
        clade: 'Different clade',
        period: 'Cretaceous',
        fossilAreas: [],
      }),
      sampleDinosaur({ id: 5, commonName: 'Pending match', status: 'pending' }),
      sampleDinosaur({
        id: 6,
        commonName: 'No match',
        group: 'mammal',
        family: 'Different family',
        clade: 'Different clade',
        period: 'Jurassic',
        fossilAreas: ['europe'],
      }),
    ];

    expect(similarExtinctAnimals(current, catalog).map((animal) => animal.id)).toEqual([2, 3, 4]);
  });

  it('returns no more than eight matches', () => {
    const current = sampleDinosaur({ id: 1 });
    const catalog = Array.from({ length: 10 }, (_, index) =>
      sampleDinosaur({ id: index + 2, commonName: `Candidate ${index}`, group: 'dinosaur' }),
    );

    expect(similarExtinctAnimals(current, catalog)).toHaveLength(8);
  });
});
