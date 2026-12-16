import { Dinosaur } from '../dinosaur-model/dinosaur.model';

export function similarExtinctAnimals(
  current: Dinosaur,
  catalog: Dinosaur[],
  limit = 8,
): Dinosaur[] {
  const fossilAreas = new Set((current.fossilAreas ?? []).map(normalize));
  return catalog
    .filter((candidate) => candidate.id !== current.id && candidate.status === 'approved')
    .map((candidate) => {
      const sharedFossilAreas = new Set(
        (candidate.fossilAreas ?? []).map(normalize).filter((area) => fossilAreas.has(area)),
      ).size;
      const sameGroup = sameValue(current.group, candidate.group);
      const sameFamily = sameValue(current.family, candidate.family);
      const sameClade = sameValue(current.clade, candidate.clade);
      const samePeriod = sameValue(current.period, candidate.period);
      const score =
        (sameGroup ? 3 : 0) +
        (sameFamily ? 2 : 0) +
        (sameClade ? 2 : 0) +
        (samePeriod ? 1 : 0) +
        sharedFossilAreas;
      return { dinosaur: candidate, score, sharedFossilAreas };
    })
    .filter((candidate) => candidate.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.sharedFossilAreas - a.sharedFossilAreas ||
        a.dinosaur.commonName.localeCompare(b.dinosaur.commonName, 'en'),
    )
    .slice(0, Math.max(0, limit))
    .map(({ dinosaur }) => dinosaur);
}

function sameValue(left: string | null | undefined, right: string | null | undefined): boolean {
  const normalizedLeft = normalize(left ?? '');
  return !!normalizedLeft && normalizedLeft === normalize(right ?? '');
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase('en');
}
