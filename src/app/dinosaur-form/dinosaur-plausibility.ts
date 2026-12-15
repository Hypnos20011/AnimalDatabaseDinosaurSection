export type PlausibilitySeverity = 'warn' | 'hint';

export interface DinosaurPlausibilityInput {
  lengthMmMin: number | null;
  lengthMmMax: number | null;
  heightMmMin: number | null;
  heightMmMax: number | null;
  weightGramsMin: number | null;
  weightGramsMax: number | null;
  wingspanMmMin: number | null;
  wingspanMmMax: number | null;
  livedMyaMin: number | null;
  livedMyaMax: number | null;
  period: string | null;
  locomotion: string | null;
}

export interface PlausibilityWarning {
  key: string;
  field: string;
  severity: PlausibilitySeverity;
  question: string;
  detail: string;
}

const PERIOD_WINDOWS: Record<string, [number, number]> = {
  Ediacaran: [538, 635],
  Cambrian: [485, 538],
  Ordovician: [444, 485],
  Silurian: [419, 444],
  Devonian: [359, 419],
  Carboniferous: [299, 359],
  Permian: [252, 299],
  Triassic: [201, 252],
  Jurassic: [145, 201],
  Cretaceous: [66, 145],
  Paleogene: [23, 66],
  Neogene: [2.6, 23],
  Quaternary: [0, 2.6],
};

const LIMITS = {
  lengthMm: 50000,
  heightMm: 20000,
  weightGrams: 120000000,
  wingspanMm: 15000,
  livedMya: 420,
};

export function checkDinosaurPlausibility(input: DinosaurPlausibilityInput): PlausibilityWarning[] {
  const warnings: PlausibilityWarning[] = [];
  const length = largest(input.lengthMmMin, input.lengthMmMax);
  const height = largest(input.heightMmMin, input.heightMmMax);
  const weight = largest(input.weightGramsMin, input.weightGramsMax);
  const wingspan = largest(input.wingspanMmMin, input.wingspanMmMax);
  if (length !== null && length > LIMITS.lengthMm) {
    warnings.push(
      warning(
        'length-high',
        'length',
        'warn',
        'Is this length right?',
        'That is longer than 50 m.',
      ),
    );
  }
  if (height !== null && height > LIMITS.heightMm) {
    warnings.push(
      warning(
        'height-high',
        'height',
        'warn',
        'Is this height right?',
        'That is taller than 20 m.',
      ),
    );
  }
  if (weight !== null && weight > LIMITS.weightGrams) {
    warnings.push(
      warning(
        'weight-high',
        'weight',
        'warn',
        'Is this weight right?',
        'That is heavier than 120 tonnes.',
      ),
    );
  }
  if (wingspan !== null && wingspan > LIMITS.wingspanMm) {
    warnings.push(
      warning(
        'wingspan-high',
        'wingspan',
        'warn',
        'Is this wingspan right?',
        'That is wider than 15 m.',
      ),
    );
  }
  if (wingspan !== null && input.locomotion && input.locomotion !== 'flying') {
    warnings.push(
      warning(
        'wingspan-locomotion',
        'wingspan',
        'hint',
        'This dinosaur has a wingspan.',
        'Locomotion is not flying. Check the wingspan or the locomotion.',
      ),
    );
  }
  const livedMax = largest(input.livedMyaMin, input.livedMyaMax);
  if (livedMax !== null && livedMax > LIMITS.livedMya) {
    warnings.push(
      warning(
        'lived-high',
        'lived',
        'warn',
        'Is this age right?',
        'That is older than 420 million years.',
      ),
    );
  }
  const window = input.period ? PERIOD_WINDOWS[input.period] : undefined;
  if (window && input.livedMyaMin !== null && input.livedMyaMax !== null) {
    const outside = input.livedMyaMax < window[0] || input.livedMyaMin > window[1];
    if (outside) {
      warnings.push(
        warning(
          'lived-period',
          'lived',
          'hint',
          'The age and the period do not line up.',
          `${input.period} is about ${window[0]} to ${window[1]} million years ago.`,
        ),
      );
    }
  }
  return warnings;
}

function largest(min: number | null, max: number | null): number | null {
  const values = [min, max].filter(
    (value): value is number => value !== null && Number.isFinite(value),
  );
  return values.length ? Math.max(...values) : null;
}

function warning(
  key: string,
  field: string,
  severity: PlausibilitySeverity,
  question: string,
  detail: string,
): PlausibilityWarning {
  return { key, field, severity, question, detail };
}
