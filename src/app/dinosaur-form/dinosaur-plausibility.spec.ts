import { checkDinosaurPlausibility } from './dinosaur-plausibility';

const empty = {
  lengthMmMin: null,
  lengthMmMax: null,
  heightMmMin: null,
  heightMmMax: null,
  weightGramsMin: null,
  weightGramsMax: null,
  wingspanMmMin: null,
  wingspanMmMax: null,
  livedMyaMin: null,
  livedMyaMax: null,
  period: null,
  locomotion: null,
};

describe('checkDinosaurPlausibility', () => {
  it('warns when a length is past the extinct-animal limit', () => {
    const warnings = checkDinosaurPlausibility({ ...empty, lengthMmMax: 60000 });
    expect(warnings.map((warning) => warning.field)).toContain('length');
  });

  it('hints when the lived range misses the chosen period', () => {
    const warnings = checkDinosaurPlausibility({
      ...empty,
      period: 'Quaternary',
      livedMyaMin: 70,
      livedMyaMax: 66,
    });
    expect(warnings.some((warning) => warning.key === 'lived-period')).toBe(true);
  });

  it('stays quiet for a Cretaceous length inside the limit', () => {
    const warnings = checkDinosaurPlausibility({
      ...empty,
      period: 'Cretaceous',
      livedMyaMin: 68,
      livedMyaMax: 66,
      lengthMmMax: 12000,
    });
    expect(warnings).toEqual([]);
  });
});
