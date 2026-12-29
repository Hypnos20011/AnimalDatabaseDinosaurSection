import {
  DIETS,
  GROUPS,
  LOCOMOTIONS,
  PERIODS,
  UnknownFact,
} from '../dinosaur-model/dinosaur-catalog';
import { FactSource, NewDinosaur, NewDinosaurImage } from '../dinosaur-model/dinosaur.model';
import { composeProfile } from '../shared/profile';
import { MeasurementKind, MeasurementUnit, toCanonical } from '../shared/unit-conversion';
import type { AdminRole } from '../admin/admin-key.service';

export interface ImageDraft {
  kind: string;
  url: string;
  caption: string;
  attribution: string;
  sourcePageUrl: string;
  licenseName: string;
  licenseUrl: string;
  focusX: string;
  focusY: string;
}

export interface DinosaurFormValue {
  commonName: string;
  scientificName: string;
  nameMeaning: string;
  clade: string;
  family: string;
  group: string;
  period: string;
  periodStage: string;
  diet: string;
  locomotion: string;
  livedMin: string;
  livedMax: string;
  lengthMin: string;
  lengthMax: string;
  lengthUnit: MeasurementUnit;
  heightMin: string;
  heightMax: string;
  heightUnit: MeasurementUnit;
  weightMin: string;
  weightMax: string;
  weightUnit: MeasurementUnit;
  wingspanMin: string;
  wingspanMax: string;
  wingspanUnit: MeasurementUnit;
  fossilRegion: string;
  discoveredYear: string;
  namedBy: string;
  extinctionYear: string;
  profile: string;
  funFact: string;
  sourceUrl: string;
  images: ImageDraft[];
}

export interface DinosaurFormErrors {
  commonName?: string;
  period?: string;
  group?: string;
  diet?: string;
  extinctionYear?: string;
  locomotion?: string;
  fossilRegion?: string;
  fossilAreas?: string;
  sourceUrl?: string;
  discoveredYear?: string;
  length?: string;
  height?: string;
  weight?: string;
  wingspan?: string;
  lived?: string;
  images?: string;
}

const LENGTH_UNITS = new Set<MeasurementUnit>(['mm', 'cm', 'm']);
const WEIGHT_UNITS = new Set<MeasurementUnit>(['g', 'kg']);

export function validateDinosaurForm(
  value: DinosaurFormValue,
  fossilAreas: readonly string[],
  unknownFacts: readonly string[],
  role: AdminRole,
  storedImageUrls: ReadonlySet<string> = new Set(),
): DinosaurFormErrors {
  const errors: DinosaurFormErrors = {};
  if (!value.commonName.trim()) errors.commonName = 'Common name is required.';
  if (!PERIODS.includes(value.period as (typeof PERIODS)[number])) {
    errors.period = 'Choose a period.';
  }
  if (!GROUPS.includes(value.group as (typeof GROUPS)[number])) {
    errors.group = 'Choose a group.';
  }
  const extinct = value.extinctionYear.trim();
  if (extinct && !/^\d{1,4}$/.test(extinct))
    errors.extinctionYear = 'Extinction year must be a year.';
  if (!DIETS.includes(value.diet as (typeof DIETS)[number])) errors.diet = 'Choose a diet.';
  if (!LOCOMOTIONS.includes(value.locomotion as (typeof LOCOMOTIONS)[number])) {
    errors.locomotion = 'Choose a locomotion.';
  }
  if (!value.fossilRegion.trim()) errors.fossilRegion = 'Fossil region is required.';
  if (role === 'admin' && fossilAreas.length === 0) {
    errors.fossilAreas = 'Choose at least one fossil area.';
  }
  if (fossilAreas.includes('worldwide') && fossilAreas.length > 1) {
    errors.fossilAreas = "Worldwide can't be combined with other areas.";
  }
  const source = value.sourceUrl.trim();
  if (source && !isHttps(source))
    errors.sourceUrl = 'Source link: only https:// links are allowed.';
  const year = value.discoveredYear.trim();
  if (year && !/^\d{1,4}$/.test(year)) errors.discoveredYear = 'Discovered year must be a year.';

  errors.length = measureError(
    value.lengthMin,
    value.lengthMax,
    unknownFacts.includes('length'),
    'Length',
  );
  errors.height = measureError(
    value.heightMin,
    value.heightMax,
    unknownFacts.includes('height'),
    'Height',
  );
  errors.weight = measureError(
    value.weightMin,
    value.weightMax,
    unknownFacts.includes('weight'),
    'Weight',
  );
  errors.wingspan = measureError(
    value.wingspanMin,
    value.wingspanMax,
    unknownFacts.includes('wingspan'),
    'Wingspan',
  );
  errors.lived = measureError(
    value.livedMin,
    value.livedMax,
    unknownFacts.includes('lived'),
    'Lived',
  );
  if (!errors.length) delete errors.length;
  if (!errors.height) delete errors.height;
  if (!errors.weight) delete errors.weight;
  if (!errors.wingspan) delete errors.wingspan;
  if (!errors.lived) delete errors.lived;

  const filledImages = value.images.filter((image) => image.url.trim());
  if (filledImages.length > 10) errors.images = 'An extinct animal can have at most 10 photos.';
  for (const image of filledImages) {
    const problem = imageError(image, storedImageUrls.has(image.url.trim()));
    if (problem) {
      errors.images = problem;
      break;
    }
  }
  return errors;
}

export function buildDinosaurRequest(
  value: DinosaurFormValue,
  fossilAreas: readonly string[],
  unknownFacts: readonly UnknownFact[],
  role: AdminRole,
  factSources: FactSource[] = [],
): NewDinosaur {
  const length = measure(
    value.lengthMin,
    value.lengthMax,
    value.lengthUnit,
    'length',
    unknownFacts.includes('length'),
  );
  const height = measure(
    value.heightMin,
    value.heightMax,
    value.heightUnit,
    'height',
    unknownFacts.includes('height'),
  );
  const weight = measure(
    value.weightMin,
    value.weightMax,
    value.weightUnit,
    'weight',
    unknownFacts.includes('weight'),
  );
  const wingspan = measure(
    value.wingspanMin,
    value.wingspanMax,
    value.wingspanUnit,
    'wingspan',
    unknownFacts.includes('wingspan'),
  );
  const livedUnknown = unknownFacts.includes('lived');
  return {
    commonName: value.commonName.trim(),
    scientificName: emptyToNull(value.scientificName),
    nameMeaning: emptyToNull(value.nameMeaning),
    clade: emptyToNull(value.clade),
    family: emptyToNull(value.family),
    group: emptyToNull(value.group),
    period: value.period,
    periodStage: emptyToNull(value.periodStage),
    livedMyaMin: livedUnknown ? null : parseNumber(value.livedMin),
    livedMyaMax: livedUnknown ? null : parseNumber(value.livedMax),
    diet: value.diet,
    locomotion: value.locomotion,
    lengthMmMin: length.min,
    lengthMmMax: length.max,
    heightMmMin: height.min,
    heightMmMax: height.max,
    weightGramsMin: weight.min,
    weightGramsMax: weight.max,
    wingspanMmMin: wingspan.min,
    wingspanMmMax: wingspan.max,
    fossilAreas: role === 'tester' ? [] : [...fossilAreas],
    fossilRegion: value.fossilRegion.trim(),
    discoveredYear: parseNumber(value.discoveredYear),
    namedBy: emptyToNull(value.namedBy),
    extinctionYear: parseNumber(value.extinctionYear),
    unknownFacts: [...unknownFacts],
    profile: emptyToNull(composeProfile(value.profile, value.funFact)),
    sourceUrl: emptyToNull(value.sourceUrl),
    images: value.images.filter((image) => image.url.trim()).map(toImage),
    factSources,
  };
}

export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed ? trimmed : null;
}

export function parseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function measure(
  minText: string,
  maxText: string,
  unit: MeasurementUnit,
  kind: MeasurementKind,
  unknown: boolean,
): { min: number | null; max: number | null } {
  if (unknown) return { min: null, max: null };
  const min = parseNumber(minText);
  const max = parseNumber(maxText);
  return {
    min: min === null ? null : toCanonical(min, kind, unit),
    max: max === null ? null : toCanonical(max, kind, unit),
  };
}

function measureError(
  minText: string,
  maxText: string,
  unknown: boolean,
  label: string,
): string | undefined {
  const min = minText.trim();
  const max = maxText.trim();
  if (unknown && (min || max)) return `${label} can't have both a value and Unknown.`;
  if (
    !unknown &&
    ((min && parseNumber(minText) === null) || (max && parseNumber(maxText) === null))
  ) {
    return `${label}: enter a number.`;
  }
  const low = parseNumber(minText);
  const high = parseNumber(maxText);
  if (low !== null && high !== null && low > high) {
    return `${label}: the minimum can't be larger than the maximum.`;
  }
  return undefined;
}

function imageError(image: ImageDraft, stored: boolean): string | undefined {
  const url = image.url.trim();
  if (url.includes('://') && !isHttps(url)) return 'Image link: use an https:// image link.';
  const focusX = image.focusX.trim();
  const focusY = image.focusY.trim();
  const focusMissing = !focusX && !focusY;
  if (!stored || !focusMissing) {
    if (!focusX || !focusY) return 'Photo focus point: set both values between 0 and 100.';
    const x = Number(focusX);
    const y = Number(focusY);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > 100 || y < 0 || y > 100) {
      return 'Photo focus point: set both values between 0 and 100.';
    }
  }
  if (!['male', 'female', 'baby', 'unspecified'].includes(image.kind))
    return 'Choose a photo kind.';
  const source = image.sourcePageUrl.trim();
  const licence = image.licenseUrl.trim();
  if (source && !isHttp(source))
    return 'Image source page: only http:// or https:// links are allowed.';
  if (licence && !isHttp(licence))
    return 'Image licence: only http:// or https:// links are allowed.';
  return undefined;
}

function toImage(image: ImageDraft): NewDinosaurImage {
  return {
    kind: image.kind,
    url: image.url.trim(),
    caption: emptyToNull(image.caption),
    attribution: emptyToNull(image.attribution),
    sourcePageUrl: emptyToNull(image.sourcePageUrl),
    licenseName: emptyToNull(image.licenseName),
    licenseUrl: emptyToNull(image.licenseUrl),
    focusX: parseNumber(image.focusX),
    focusY: parseNumber(image.focusY),
  };
}

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isHttp(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

export function unitChoices(kind: 'length' | 'weight'): MeasurementUnit[] {
  return kind === 'weight' ? [...WEIGHT_UNITS] : [...LENGTH_UNITS];
}
