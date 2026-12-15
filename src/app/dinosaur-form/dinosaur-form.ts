import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminKeyService, AdminRole } from '../admin/admin-key.service';
import {
  DIETS,
  FOSSIL_AREAS,
  IMAGE_KINDS,
  LOCOMOTIONS,
  GROUPS,
  PERIODS,
  UnknownFact,
  UNKNOWN_FACTS,
  titleLabel,
} from '../dinosaur-model/dinosaur-catalog';
import { Dinosaur, DinosaurImage, FactSource } from '../dinosaur-model/dinosaur.model';
import { apiErrorMessage } from '../shared/api-error';
import { DinosaurService } from '../shared/dinosaur.service';
import { splitProfile } from '../shared/profile';
import { shouldShowScientificName } from '../shared/scientific-name';
import {
  fromCanonical,
  MeasurementKind,
  MeasurementUnit,
  chooseDisplayUnit,
} from '../shared/unit-conversion';
import {
  DinosaurFormErrors,
  DinosaurFormValue,
  buildDinosaurRequest,
  validateDinosaurForm,
} from './dinosaur-request';

@Component({
  selector: 'app-dinosaur-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './dinosaur-form.html',
  styleUrls: ['./dinosaur-form.css', './dinosaur-form-controls.css', './dinosaur-form-range.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurForm {
  readonly id = input<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly dinosaursApi = inject(DinosaurService);
  private readonly router = inject(Router);
  protected readonly admin = inject(AdminKeyService);
  protected readonly periods = PERIODS;
  protected readonly groups = GROUPS;
  protected readonly diets = DIETS;
  protected readonly locomotions = LOCOMOTIONS;
  protected readonly unknownFactKeys = UNKNOWN_FACTS;
  protected readonly fossilAreaOptions = FOSSIL_AREAS;
  protected readonly imageKinds = IMAGE_KINDS;
  protected readonly titleLabel = titleLabel;
  protected readonly shouldShowScientificName = shouldShowScientificName;
  protected readonly lengthUnits: MeasurementUnit[] = ['mm', 'cm', 'm'];
  protected readonly weightUnits: MeasurementUnit[] = ['g', 'kg'];

  readonly form = this.formBuilder.nonNullable.group({
    commonName: '',
    scientificName: '',
    nameMeaning: '',
    clade: '',
    family: '',
    group: '',
    period: '',
    periodStage: '',
    diet: '',
    locomotion: '',
    livedMin: '',
    livedMax: '',
    lengthMin: '',
    lengthMax: '',
    lengthUnit: 'm',
    heightMin: '',
    heightMax: '',
    heightUnit: 'm',
    weightMin: '',
    weightMax: '',
    weightUnit: 'kg',
    wingspanMin: '',
    wingspanMax: '',
    wingspanUnit: 'm',
    fossilRegion: '',
    discoveredYear: '',
    namedBy: '',
    extinctionYear: '',
    profile: '',
    funFact: '',
    sourceUrl: '',
    images: this.formBuilder.array([this.createImageGroup(null)]),
  });

  protected readonly fossilAreas = signal<string[]>([]);
  protected readonly unknownFacts = signal<UnknownFact[]>([]);
  protected readonly openSections = signal({
    general: true,
    measurements: true,
    fossils: true,
    story: true,
    photos: true,
  });
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errors = signal<DinosaurFormErrors>({});
  protected readonly saveError = signal('');
  protected readonly catalog = signal<Dinosaur[]>([]);
  protected readonly formVersion = signal(0);
  protected readonly status = signal('');
  protected readonly submittedPending = signal<Dinosaur | null>(null);
  protected readonly rejectNote = signal('');
  protected readonly reviewing = signal(false);
  private readonly factSources = signal<FactSource[]>([]);
  private requestId = 0;

  protected readonly editing = computed(() => Number(this.id()) > 0);
  protected readonly duplicates = computed(() => {
    this.formVersion();
    const name = normalize(this.form.controls.commonName.value);
    const scientific = normalize(this.form.controls.scientificName.value);
    const currentId = Number(this.id());
    if (!name && !scientific) return [];
    return this.catalog().filter((dinosaur) => {
      if (dinosaur.id === currentId) return false;
      return (
        (!!name && normalize(dinosaur.commonName) === name) ||
        (!!scientific && normalize(dinosaur.scientificName) === scientific)
      );
    });
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.formVersion.update((version) => version + 1));
    this.dinosaursApi.getAll().subscribe({
      next: (dinosaurs) => this.catalog.set(dinosaurs),
      error: () => this.catalog.set([]),
    });
    effect(() => {
      const id = Number(this.id());
      if (Number.isInteger(id) && id > 0) this.loadDinosaur(id);
    });
  }

  protected sectionOpen(name: FormSection): boolean {
    return this.openSections()[name];
  }

  protected toggleSection(name: FormSection): void {
    this.openSections.update((sections) => ({ ...sections, [name]: !sections[name] }));
  }

  protected error(name: keyof DinosaurFormErrors): string | null {
    return this.submitted() ? (this.errors()[name] ?? null) : null;
  }

  protected areaSelected(id: string): boolean {
    return this.fossilAreas().includes(id);
  }

  protected toggleArea(id: string): void {
    this.fossilAreas.update((areas) => {
      if (areas.includes(id)) return areas.filter((area) => area !== id);
      if (id === 'worldwide') return ['worldwide'];
      return [...areas.filter((area) => area !== 'worldwide'), id];
    });
  }

  protected unknownSelected(fact: UnknownFact): boolean {
    return this.unknownFacts().includes(fact);
  }

  protected toggleUnknown(fact: UnknownFact): void {
    const selected = this.unknownFacts().includes(fact);
    this.unknownFacts.update((facts) =>
      selected ? facts.filter((item) => item !== fact) : [...facts, fact],
    );
    const [min, max] = measureFields(fact);
    const minControl = this.form.get(min);
    const maxControl = this.form.get(max);
    if (selected) {
      minControl?.enable();
      maxControl?.enable();
    } else {
      minControl?.setValue('');
      maxControl?.setValue('');
      minControl?.disable();
      maxControl?.disable();
    }
  }

  protected addImage(): void {
    if (this.form.controls.images.length >= 10) return;
    this.form.controls.images.push(this.createImageGroup(null));
  }

  protected removeImage(index: number): void {
    if (this.form.controls.images.length === 1) {
      this.form.controls.images.at(0).reset({
        kind: 'unspecified',
        url: '',
        caption: '',
        attribution: '',
        sourcePageUrl: '',
        licenseName: '',
        licenseUrl: '',
        focusX: '',
        focusY: '',
      });
      return;
    }
    this.form.controls.images.removeAt(index);
  }

  protected submit(): void {
    if (this.saving()) return;
    this.submitted.set(true);
    this.saveError.set('');
    const value = this.form.getRawValue() as DinosaurFormValue;
    const role = this.role();
    const errors = validateDinosaurForm(value, this.fossilAreas(), this.unknownFacts(), role);
    this.errors.set(errors);
    if (Object.keys(errors).length > 0) return;
    const request = buildDinosaurRequest(
      value,
      this.fossilAreas(),
      this.unknownFacts(),
      role,
      this.factSources(),
    );
    this.saving.set(true);
    const id = Number(this.id());
    const save =
      Number.isInteger(id) && id > 0
        ? this.dinosaursApi.update(id, request)
        : this.dinosaursApi.create(request);
    save.subscribe({
      next: (dinosaur) => {
        this.saving.set(false);
        if (dinosaur.status === 'pending') {
          this.submittedPending.set(dinosaur);
          return;
        }
        this.router.navigate(['/', dinosaur.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.saveError.set(apiErrorMessage(error, "Couldn't save this extinct animal."));
      },
    });
  }

  protected approve(): void {
    const id = Number(this.id());
    if (!Number.isInteger(id) || this.reviewing()) return;
    this.reviewing.set(true);
    this.dinosaursApi.approve(id).subscribe({
      next: () => this.router.navigate(['/', id]),
      error: (error: unknown) => {
        this.reviewing.set(false);
        this.saveError.set(apiErrorMessage(error, "Couldn't approve this extinct animal."));
      },
    });
  }

  protected reject(): void {
    const id = Number(this.id());
    if (!Number.isInteger(id) || this.reviewing()) return;
    this.reviewing.set(true);
    this.dinosaursApi.reject(id, this.rejectNote()).subscribe({
      next: () => this.router.navigate(['/admin/review']),
      error: (error: unknown) => {
        this.reviewing.set(false);
        this.saveError.set(apiErrorMessage(error, "Couldn't reject this extinct animal."));
      },
    });
  }

  protected addAnother(): void {
    this.submittedPending.set(null);
    this.submitted.set(false);
    this.errors.set({});
    this.fossilAreas.set([]);
    this.unknownFacts.set([]);
    this.factSources.set([]);
    this.status.set('');
    this.form.reset({
      lengthUnit: 'm',
      heightUnit: 'm',
      weightUnit: 'kg',
      wingspanUnit: 'm',
    });
    this.form.controls.images.clear();
    this.form.controls.images.push(this.createImageGroup(null));
  }

  private role(): AdminRole {
    return this.admin.role() === 'admin' ? 'admin' : 'tester';
  }

  private loadDinosaur(id: number): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.dinosaursApi.getById(id).subscribe({
      next: (dinosaur) => {
        if (requestId !== this.requestId) return;
        this.applyDinosaur(dinosaur);
        this.dinosaursApi.getImages(id).subscribe({
          next: (images) => {
            if (requestId !== this.requestId) return;
            this.replaceImages(images);
            this.loading.set(false);
          },
          error: () => {
            if (requestId !== this.requestId) return;
            this.loading.set(false);
            this.saveError.set("Couldn't load the photos. Reload the page before saving.");
          },
        });
      },
      error: () => {
        if (requestId !== this.requestId) return;
        this.loading.set(false);
        this.saveError.set('Extinct animal not found.');
      },
    });
  }

  private applyDinosaur(dinosaur: Dinosaur): void {
    const parts = splitProfile(dinosaur.profile);
    const length = displayMeasure(dinosaur.lengthMmMin, dinosaur.lengthMmMax, 'length');
    const height = displayMeasure(dinosaur.heightMmMin, dinosaur.heightMmMax, 'height');
    const weight = displayMeasure(dinosaur.weightGramsMin, dinosaur.weightGramsMax, 'weight');
    const wingspan = displayMeasure(dinosaur.wingspanMmMin, dinosaur.wingspanMmMax, 'wingspan');
    this.form.patchValue({
      commonName: dinosaur.commonName,
      scientificName: dinosaur.scientificName ?? '',
      nameMeaning: dinosaur.nameMeaning ?? '',
      clade: dinosaur.clade ?? '',
      family: dinosaur.family ?? '',
      group: dinosaur.group ?? '',
      period: dinosaur.period ?? '',
      periodStage: dinosaur.periodStage ?? '',
      diet: dinosaur.diet ?? '',
      locomotion: dinosaur.locomotion ?? '',
      livedMin: dinosaur.livedMyaMin === null ? '' : String(dinosaur.livedMyaMin),
      livedMax: dinosaur.livedMyaMax === null ? '' : String(dinosaur.livedMyaMax),
      lengthMin: length.min,
      lengthMax: length.max,
      lengthUnit: length.unit,
      heightMin: height.min,
      heightMax: height.max,
      heightUnit: height.unit,
      weightMin: weight.min,
      weightMax: weight.max,
      weightUnit: weight.unit,
      wingspanMin: wingspan.min,
      wingspanMax: wingspan.max,
      wingspanUnit: wingspan.unit,
      fossilRegion: dinosaur.fossilRegion ?? '',
      discoveredYear: dinosaur.discoveredYear === null ? '' : String(dinosaur.discoveredYear),
      namedBy: dinosaur.namedBy ?? '',
      extinctionYear: dinosaur.extinctionYear === null ? '' : String(dinosaur.extinctionYear),
      profile: parts.text,
      funFact: parts.funFact,
      sourceUrl: dinosaur.sourceUrl ?? '',
    });
    const unknown = dinosaur.unknownFacts.filter((fact): fact is UnknownFact =>
      UNKNOWN_FACTS.includes(fact as UnknownFact),
    );
    this.unknownFacts.set(unknown);
    for (const fact of UNKNOWN_FACTS) {
      const [min, max] = measureFields(fact);
      if (unknown.includes(fact)) {
        this.form.get(min)?.disable();
        this.form.get(max)?.disable();
      } else {
        this.form.get(min)?.enable();
        this.form.get(max)?.enable();
      }
    }
    this.fossilAreas.set(dinosaur.fossilAreas ?? []);
    this.factSources.set(dinosaur.factSources ?? []);
    this.status.set(dinosaur.status);
  }

  private replaceImages(images: DinosaurImage[]): void {
    this.form.controls.images.clear();
    const rows = images.length ? images : [];
    if (rows.length === 0) {
      this.form.controls.images.push(this.createImageGroup(null));
      return;
    }
    for (const image of rows) this.form.controls.images.push(this.createImageGroup(image));
  }

  private createImageGroup(image: DinosaurImage | null): FormGroup {
    return this.formBuilder.nonNullable.group({
      kind: image?.kind || 'unspecified',
      url: image?.url ?? '',
      caption: image?.caption ?? '',
      attribution: image?.attribution ?? '',
      sourcePageUrl: image?.sourcePageUrl ?? '',
      licenseName: image?.licenseName ?? '',
      licenseUrl: image?.licenseUrl ?? '',
      focusX: image?.focusX === null || image?.focusX === undefined ? '' : String(image.focusX),
      focusY: image?.focusY === null || image?.focusY === undefined ? '' : String(image.focusY),
    });
  }
}

function measureFields(fact: UnknownFact): [string, string] {
  if (fact === 'length') return ['lengthMin', 'lengthMax'];
  if (fact === 'height') return ['heightMin', 'heightMax'];
  if (fact === 'weight') return ['weightMin', 'weightMax'];
  if (fact === 'wingspan') return ['wingspanMin', 'wingspanMax'];
  return ['livedMin', 'livedMax'];
}

function displayMeasure(
  min: number | null,
  max: number | null,
  kind: MeasurementKind,
): { min: string; max: string; unit: MeasurementUnit } {
  if (min === null && max === null) {
    return { min: '', max: '', unit: kind === 'weight' ? 'kg' : 'm' };
  }
  const unit = chooseDisplayUnit(kind, min, max);
  const low = fromCanonical(min, kind, unit);
  const high = fromCanonical(max, kind, unit);
  return {
    min: low === null ? '' : String(roundDisplay(low)),
    max: high === null ? '' : String(roundDisplay(high)),
    unit,
  };
}

function roundDisplay(value: number): number {
  return Number(value.toPrecision(6));
}

type FormSection = 'general' | 'measurements' | 'fossils' | 'story' | 'photos';

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
}
