import { buildDinosaurRequest, validateDinosaurForm } from './dinosaur-request';
import { DinosaurFormValue } from './dinosaur-request';

function value(overrides: Partial<DinosaurFormValue> = {}): DinosaurFormValue {
  return {
    commonName: 'Triceratops',
    scientificName: 'Triceratops horridus',
    nameMeaning: 'Three-horned face',
    clade: 'Ceratopsia',
    family: 'Ceratopsidae',
    group: 'dinosaur',
    period: 'Cretaceous',
    periodStage: 'Late Cretaceous (Maastrichtian)',
    diet: 'herbivore',
    locomotion: 'quadrupedal',
    livedMin: '68',
    livedMax: '66',
    lengthMin: '8',
    lengthMax: '9',
    lengthUnit: 'm',
    heightMin: '',
    heightMax: '',
    heightUnit: 'm',
    weightMin: '6',
    weightMax: '12',
    weightUnit: 'kg',
    wingspanMin: '',
    wingspanMax: '',
    wingspanUnit: 'm',
    fossilRegion: 'Hell Creek Formation',
    discoveredYear: '1889',
    namedBy: 'Othniel Charles Marsh',
    extinctionYear: '',
    profile: 'A horned herbivore.',
    funFact: 'The frill was bone.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Triceratops',
    images: [
      {
        kind: 'unspecified',
        url: 'https://example.com/triceratops.jpg',
        caption: 'Skull',
        attribution: 'Museum',
        sourcePageUrl: 'https://example.com/page',
        licenseName: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        focusX: '50',
        focusY: '40',
      },
    ],
    ...overrides,
  };
}

describe('buildDinosaurRequest', () => {
  it('converts metres and kilograms into the API units and keeps the fun fact in the profile', () => {
    const request = buildDinosaurRequest(value(), ['north america'], [], 'admin', []);
    expect(request.lengthMmMin).toBe(8000);
    expect(request.lengthMmMax).toBe(9000);
    expect(request.weightGramsMin).toBe(6000);
    expect(request.weightGramsMax).toBe(12000);
    expect(request.livedMyaMin).toBe(68);
    expect(request.livedMyaMax).toBe(66);
    expect(request.profile).toBe('A horned herbivore.\n\nFun fact: The frill was bone.');
    expect(request.fossilAreas).toEqual(['north america']);
    expect(request.images[0].focusX).toBe(50);
    expect(request.factSources).toEqual([]);
  });

  it('clears fossil areas for a tester and drops a measurement marked unknown', () => {
    const request = buildDinosaurRequest(
      value({ lengthMin: '8', lengthMax: '9' }),
      ['asia'],
      ['length'],
      'tester',
    );
    expect(request.fossilAreas).toEqual([]);
    expect(request.lengthMmMin).toBeNull();
    expect(request.lengthMmMax).toBeNull();
    expect(request.unknownFacts).toEqual(['length']);
  });
});

describe('validateDinosaurForm', () => {
  it('requires the identity fields and an admin fossil area', () => {
    const errors = validateDinosaurForm(
      value({ commonName: ' ', period: '', diet: '', locomotion: '', fossilRegion: '' }),
      [],
      [],
      'admin',
    );
    expect(errors.commonName).toBeTruthy();
    expect(errors.period).toBeTruthy();
    expect(errors.diet).toBeTruthy();
    expect(errors.locomotion).toBeTruthy();
    expect(errors.fossilRegion).toBeTruthy();
    expect(errors.fossilAreas).toBeTruthy();
  });

  it('lets a tester submit without fossil areas', () => {
    const errors = validateDinosaurForm(value(), [], [], 'tester');
    expect(errors.fossilAreas).toBeUndefined();
  });

  it('rejects a reversed length and a photo without a focus point', () => {
    const errors = validateDinosaurForm(
      value({
        lengthMin: '9',
        lengthMax: '1',
        images: [{ ...value().images[0], focusX: '', focusY: '' }],
      }),
      ['europe'],
      [],
      'admin',
    );
    expect(errors.length).toContain('minimum');
    expect(errors.images).toContain('focus');
  });
});
