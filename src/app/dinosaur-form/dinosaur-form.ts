import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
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
import { CommonsPhotoCandidate } from '../shared/commons-candidate.model';
import { ConfirmDialog } from '../shared-form/confirm-dialog/confirm-dialog';
import { MeasurementRangeFields } from '../shared-form/measurement-range-fields/measurement-range-fields';
import { DinosaurService } from '../shared/dinosaur.service';
import { photoKeys } from '../shared/photo-identity';
import { composeProfile, splitProfile } from '../shared/profile';
import { shouldShowScientificName } from '../shared/scientific-name';
import {
  chooseDisplayUnit,
  fromCanonical,
  MeasurementKind,
  MeasurementUnit,
  toCanonical,
} from '../shared-form/unit-conversion';
import { CommonsPhotoPicker } from '../shared-form/commons-photo-picker/commons-photo-picker';
import {
  DinosaurImportDraft,
  DinosaurTextDraft,
  DinosaurTrustedSuggestion,
  ExtinctAnimalFormService,
} from './dinosaur-form.service';
import { imageDragAutoScrollDelta } from '../shared-form/image-drag-auto-scroll';
import { checkDinosaurPlausibility } from './dinosaur-plausibility';
import {
  DinosaurFormErrors,
  DinosaurFormValue,
  buildDinosaurRequest,
  validateDinosaurForm,
} from './dinosaur-request';

@Component({
  selector: 'app-dinosaur-form',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog, CommonsPhotoPicker, MeasurementRangeFields],
  templateUrl: './dinosaur-form.html',
  styleUrls: [
    '../shared-form/animal-form.css',
    '../shared-form/animal-form-controls.css',
    '../shared-form/animal-form-range.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurForm {
  readonly id = input<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly dinosaursApi = inject(DinosaurService);
  private readonly formApi = inject(ExtinctAnimalFormService);
  private readonly router = inject(Router);
  protected readonly admin = inject(AdminKeyService);
  protected readonly periods = PERIODS;
  protected readonly groups = GROUPS;
  protected readonly diets = DIETS;
  protected readonly locomotions = LOCOMOTIONS;
  protected readonly fossilAreaOptions = FOSSIL_AREAS;
  protected readonly imageKinds = IMAGE_KINDS;
  protected readonly titleLabel = titleLabel;
  protected readonly shouldShowScientificName = shouldShowScientificName;
  protected readonly lengthUnits: MeasurementUnit[] = ['mm', 'cm', 'm'];
  protected readonly weightUnits: MeasurementUnit[] = ['g', 'kg'];

  protected measurementControl(name: string): FormControl {
    return this.form.get(name) as FormControl;
  }

  protected measurementUnitOptions(units: MeasurementUnit[]) {
    return units.map((value) => ({ value, label: value }));
  }

  protected measurementFields(fact: UnknownFact): { min: string; max: string; unit: string | null } {
    const [min, max] = measureFields(fact);
    return { min, max, unit: measureUnitField(fact) };
  }

  protected measurementLabel(fact: UnknownFact): string {
    return fact === 'lived' ? 'Lived (million years ago)' : titleLabel(fact);
  }

  protected measurementUnits(fact: UnknownFact): MeasurementUnit[] {
    return fact === 'weight' ? this.weightUnits : this.lengthUnits;
  }

  protected isEmptyMeasurement(fact: UnknownFact): boolean {
    if (this.unknownSelected(fact)) return false;
    const [min, max] = measureFields(fact);
    return (
      !String(this.form.get(min)?.value ?? '').trim() &&
      !String(this.form.get(max)?.value ?? '').trim()
    );
  }

  protected addableFacts(): UnknownFact[] {
    const visible = new Set(this.measurementRows());
    return MEASUREMENT_ORDER.filter((fact) => !visible.has(fact));
  }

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
    fossils: true,
    photos: true,
  });
  protected readonly measurementRows = signal<UnknownFact[]>([...MEASUREMENT_ORDER]);
  protected readonly addFactMenuOpen = signal(false);
  protected readonly profileText = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly loadFailed = signal(false);
  private readonly loadedImageUrls = new Set<string>();
  protected readonly submitted = signal(false);
  protected readonly errors = signal<DinosaurFormErrors>({});
  protected readonly saveError = signal('');
  protected readonly catalog = signal<Dinosaur[]>([]);
  protected readonly formVersion = signal(0);
  protected readonly status = signal('');
  protected readonly submittedPending = signal<Dinosaur | null>(null);
  protected readonly rejectNote = signal('');
  protected readonly wikiQuery = signal('');
  protected readonly importing = signal(false);
  protected readonly drafting = signal(false);
  protected readonly importMessage = signal('');
  protected readonly importError = signal('');
  protected readonly draftError = signal('');
  protected readonly scientificNameConflict = signal('');
  protected readonly nearMatches = signal<
    { id: number; commonName: string; scientificName: string | null }[]
  >([]);
  protected readonly suggestion = signal<DinosaurTrustedSuggestion | null>(null);
  protected readonly suggestionConfirmOpen = signal(false);
  protected readonly pendingDraft = signal<DinosaurTextDraft | null>(null);
  protected readonly photoPickerOpen = signal(false);
  protected readonly draggedIndex = signal<number | null>(null);
  protected readonly dropTarget = signal<number | null>(null);
  protected readonly plausibilityWarnings = computed(() => {
    this.formVersion();
    const value = this.form.getRawValue();
    const length = pair(
      value.lengthMin,
      value.lengthMax,
      value.lengthUnit as MeasurementUnit,
      'length',
    );
    const height = pair(
      value.heightMin,
      value.heightMax,
      value.heightUnit as MeasurementUnit,
      'height',
    );
    const weight = pair(
      value.weightMin,
      value.weightMax,
      value.weightUnit as MeasurementUnit,
      'weight',
    );
    const wingspan = pair(
      value.wingspanMin,
      value.wingspanMax,
      value.wingspanUnit as MeasurementUnit,
      'wingspan',
    );
    return checkDinosaurPlausibility({
      lengthMmMin: length.min,
      lengthMmMax: length.max,
      heightMmMin: height.min,
      heightMmMax: height.max,
      weightGramsMin: weight.min,
      weightGramsMax: weight.max,
      wingspanMmMin: wingspan.min,
      wingspanMmMax: wingspan.max,
      livedMyaMin: parseOptional(value.livedMin),
      livedMyaMax: parseOptional(value.livedMax),
      period: value.period || null,
      locomotion: value.locomotion || null,
    });
  });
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
    this.form.controls.profile.valueChanges.subscribe(() => this.syncProfileText());
    this.form.controls.funFact.valueChanges.subscribe(() => this.syncProfileText());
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
    this.setUnknownFact(fact, !this.unknownSelected(fact));
  }

  protected removeMeasurement(fact: UnknownFact): void {
    if (!this.measurementRows().includes(fact)) return;
    const [min, max] = measureFields(fact);
    this.setUnknownFact(fact, false);
    this.form.get(min)?.setValue('');
    this.form.get(max)?.setValue('');
    this.measurementRows.update((rows) => rows.filter((item) => item !== fact));
  }

  protected addMeasurement(fact: UnknownFact): void {
    if (this.measurementRows().includes(fact)) return;
    const [min, max] = measureFields(fact);
    this.setUnknownFact(fact, false);
    this.form.get(min)?.setValue('');
    this.form.get(max)?.setValue('');
    this.measurementRows.update((rows) =>
      MEASUREMENT_ORDER.filter((item) => rows.includes(item) || item === fact),
    );
    this.addFactMenuOpen.set(false);
  }

  protected togglePhotoPicker(): void {
    this.photoPickerOpen.update((open) => !open);
  }

  protected canRedraftText(): boolean {
    return (
      !!this.form.controls.commonName.value.trim() ||
      !!this.form.controls.scientificName.value.trim()
    );
  }

  protected redraftText(): void {
    const name =
      this.form.controls.commonName.value.trim() || this.form.controls.scientificName.value.trim();
    if (name) this.requestDraft(name);
  }

  protected updateProfileText(value: string): void {
    const parts = splitProfile(value);
    this.form.controls.profile.setValue(parts.text);
    this.form.controls.funFact.setValue(parts.funFact);
    this.profileText.set(value);
  }

  protected areaName(id: string): string {
    return this.fossilAreaOptions.find((area) => area.id === id)?.name ?? id;
  }

  private setUnknownFact(fact: UnknownFact, unknown: boolean): void {
    const selected = this.unknownSelected(fact);
    if (selected === unknown) return;
    this.unknownFacts.update((facts) =>
      unknown ? [...facts, fact] : facts.filter((item) => item !== fact),
    );
    const [min, max] = measureFields(fact);
    const minControl = this.form.get(min);
    const maxControl = this.form.get(max);
    if (unknown) {
      minControl?.setValue('');
      maxControl?.setValue('');
      minControl?.disable();
      maxControl?.disable();
    } else {
      minControl?.enable();
      maxControl?.enable();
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

  protected isAdmin(): boolean {
    return this.admin.role() === 'admin';
  }

  protected scientificNameValue(): string {
    this.formVersion();
    return this.form.controls.scientificName.value;
  }

  protected filledPhotoCount(): number {
    this.formVersion();
    return this.form.controls.images.controls.filter((row) =>
      String(row.get('url')?.value ?? '').trim(),
    ).length;
  }

  protected existingPhotoKeys(): ReadonlySet<string> {
    this.formVersion();
    const keys = new Set<string>();
    for (const row of this.form.controls.images.controls) {
      for (const key of photoKeys(String(row.get('url')?.value ?? ''))) keys.add(key);
    }
    return keys;
  }

  protected editingId(): number | null {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  protected fillIn(): void {
    const query = this.wikiQuery().trim();
    if (!query || this.importing() || this.drafting()) return;
    this.importing.set(true);
    this.importMessage.set('');
    this.importError.set('');
    this.formApi.importFromWikipedia(query).subscribe({
      next: (draft) => {
        const filled = this.applyImport(draft);
        this.importMessage.set(
          filled > 0
            ? `Filled in ${filled} field${filled === 1 ? '' : 's'} from Wikipedia. Check them before saving.`
            : 'Wikipedia had nothing new to fill in.',
        );
        this.importing.set(false);
        this.loadSuggestions();
      },
      error: (error: unknown) => {
        this.importing.set(false);
        this.importError.set(apiErrorMessage(error, 'Could not load that Wikipedia page.'));
      },
    });
    if (this.isAdmin()) this.requestDraft(query);
  }

  protected acceptDraft(): void {
    const draft = this.pendingDraft();
    this.pendingDraft.set(null);
    if (draft) this.applyDraft(draft, true);
  }

  protected keepDraftText(): void {
    this.pendingDraft.set(null);
  }

  protected onScientificNameBlur(): void {
    const name = this.form.controls.scientificName.value.trim();
    this.scientificNameConflict.set('');
    if (!name) {
      this.nearMatches.set([]);
      this.suggestion.set(null);
      return;
    }
    this.formApi.checkScientificName(name).subscribe({
      next: (result) => {
        const current = this.editingId();
        const exact = result.exact && result.exact.id !== current ? result.exact : null;
        this.nearMatches.set(
          result.near.filter((match) => match.id !== current && match.id !== exact?.id),
        );
        if (exact) {
          this.scientificNameConflict.set(`${exact.commonName} already uses this scientific name.`);
        }
      },
      error: () => this.nearMatches.set([]),
    });
    this.loadSuggestions();
  }

  protected useSuggestion(): void {
    const suggestion = this.suggestion();
    if (!suggestion) return;
    if (this.suggestionWouldReplace(suggestion)) {
      this.suggestionConfirmOpen.set(true);
      return;
    }
    this.applySuggestion(suggestion, false);
  }

  protected confirmSuggestion(): void {
    const suggestion = this.suggestion();
    this.suggestionConfirmOpen.set(false);
    if (suggestion) this.applySuggestion(suggestion, true);
  }

  protected cancelSuggestion(): void {
    this.suggestionConfirmOpen.set(false);
  }

  protected addChosenPhotos(candidates: CommonsPhotoCandidate[]): void {
    for (const candidate of candidates) {
      if (this.form.controls.images.length >= 10) break;
      const blank = this.form.controls.images.controls.find(
        (row) => !String(row.get('url')?.value ?? '').trim(),
      );
      const group = blank ?? this.createImageGroup(null);
      if (!blank) this.form.controls.images.push(group);
      group.patchValue({
        url: candidate.url,
        attribution: candidate.attribution ?? '',
        sourcePageUrl: candidate.sourcePageUrl ?? '',
        licenseName: candidate.licenseName ?? '',
        licenseUrl: candidate.licenseUrl ?? '',
      });
    }
    this.form.markAsDirty();
    this.formVersion.update((version) => version + 1);
  }

  protected startImageDrag(event: DragEvent, index: number): void {
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
    this.draggedIndex.set(index);
  }

  protected imageDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dropTarget.set(index);
    const delta = imageDragAutoScrollDelta(event.clientY, window.innerHeight);
    if (delta) window.scrollBy({ top: delta });
  }

  protected dropImage(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.draggedIndex();
    this.draggedIndex.set(null);
    this.dropTarget.set(null);
    if (from !== null) this.moveImage(from, index);
  }

  protected moveImage(from: number, to: number): void {
    const images = this.form.controls.images;
    if (from === to || from < 0 || to < 0 || from >= images.length || to >= images.length) return;
    const row = images.at(from);
    images.removeAt(from);
    images.insert(to, row);
    this.form.markAsDirty();
  }

  protected makeMainPhoto(index: number): void {
    this.moveImage(index, 0);
  }

  protected submit(): void {
    if (this.saving() || this.loading() || this.loadFailed()) return;
    this.submitted.set(true);
    this.saveError.set('');
    const value = this.form.getRawValue() as DinosaurFormValue;
    const role = this.role();
    const errors = validateDinosaurForm(
      value,
      this.fossilAreas(),
      this.unknownFacts(),
      role,
      this.loadedImageUrls,
    );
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
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.scientificNameConflict.set(
            apiErrorMessage(error, 'An extinct animal with this scientific name already exists.'),
          );
          this.saveError.set('');
          return;
        }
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
    if (this.editing()) {
      this.router.navigate(['/new']);
      return;
    }
    this.submittedPending.set(null);
    this.submitted.set(false);
    this.errors.set({});
    this.fossilAreas.set([]);
    this.unknownFacts.set([]);
    for (const fact of UNKNOWN_FACTS) {
      const [min, max] = measureFields(fact);
      this.form.get(min)?.enable();
      this.form.get(max)?.enable();
    }
    this.factSources.set([]);
    this.status.set('');
    this.measurementRows.set([...MEASUREMENT_ORDER]);
    this.addFactMenuOpen.set(false);
    this.draftError.set('');
    this.photoPickerOpen.set(false);
    this.form.reset({
      lengthUnit: 'm',
      heightUnit: 'm',
      weightUnit: 'kg',
      wingspanUnit: 'm',
    });
    this.form.controls.images.clear();
    this.form.controls.images.push(this.createImageGroup(null));
  }

  private requestDraft(query: string): void {
    if (!this.isAdmin() || this.drafting()) return;
    this.draftError.set('');
    this.drafting.set(true);
    this.formApi
      .draftTexts({
        name: query,
        commonName: this.form.controls.commonName.value.trim() || undefined,
        scientificName: this.form.controls.scientificName.value.trim() || undefined,
        clade: this.form.controls.clade.value.trim() || undefined,
      })
      .subscribe({
        next: (draft) => {
          this.drafting.set(false);
          if (!draft.profile && !draft.funFact) return;
          if (this.form.controls.profile.value.trim() || this.form.controls.funFact.value.trim()) {
            this.pendingDraft.set(draft);
            return;
          }
          this.applyDraft(draft, false);
        },
        error: (error: unknown) => {
          this.drafting.set(false);
          this.draftError.set(
            error instanceof HttpErrorResponse && error.status === 403
              ? 'The AI draft needs the admin key.'
              : apiErrorMessage(error, 'The AI draft failed. Try again.'),
          );
        },
      });
  }

  private applyDraft(draft: DinosaurTextDraft, replace: boolean): void {
    if (draft.profile && (replace || !this.form.controls.profile.value.trim())) {
      this.form.controls.profile.setValue(draft.profile);
    }
    if (draft.funFact && (replace || !this.form.controls.funFact.value.trim())) {
      this.form.controls.funFact.setValue(draft.funFact);
    }
  }

  private applyImport(draft: DinosaurImportDraft): number {
    let filled = 0;
    const textFields: [keyof DinosaurImportDraft, string][] = [
      ['commonName', 'commonName'],
      ['scientificName', 'scientificName'],
      ['nameMeaning', 'nameMeaning'],
      ['clade', 'clade'],
      ['family', 'family'],
      ['group', 'group'],
      ['period', 'period'],
      ['periodStage', 'periodStage'],
      ['diet', 'diet'],
      ['locomotion', 'locomotion'],
      ['fossilRegion', 'fossilRegion'],
      ['namedBy', 'namedBy'],
      ['profile', 'profile'],
      ['funFact', 'funFact'],
      ['sourceUrl', 'sourceUrl'],
    ];
    for (const [source, controlName] of textFields) {
      const value = draft[source];
      if (typeof value === 'string' && this.setTextIfEmpty(controlName, value)) filled++;
    }
    if (
      draft.discoveredYear != null &&
      this.setTextIfEmpty('discoveredYear', String(draft.discoveredYear))
    ) {
      filled++;
    }
    if (
      draft.extinctionYear != null &&
      this.setTextIfEmpty('extinctionYear', String(draft.extinctionYear))
    ) {
      filled++;
    }
    filled += this.setMeasurementFromSource('lived', draft.livedMyaMin, draft.livedMyaMax);
    filled += this.setMeasurementFromSource('length', draft.lengthMmMin, draft.lengthMmMax);
    filled += this.setMeasurementFromSource('height', draft.heightMmMin, draft.heightMmMax);
    filled += this.setMeasurementFromSource('weight', draft.weightGramsMin, draft.weightGramsMax);
    filled += this.setMeasurementFromSource('wingspan', draft.wingspanMmMin, draft.wingspanMmMax);
    if (draft.fossilAreas?.length && this.fossilAreas().length === 0) {
      this.fossilAreas.set(draft.fossilAreas);
      filled++;
    }
    if (draft.factSources?.length && this.factSources().length === 0) {
      this.factSources.set(draft.factSources);
    }
    if (draft.imageUrl && this.filledPhotoCount() === 0) {
      this.form.controls.images.at(0).patchValue({ url: draft.imageUrl });
      filled++;
    }
    return filled;
  }

  private setTextIfEmpty(controlName: string, value: string): boolean {
    const control = this.form.get(controlName);
    if (!control || !value.trim() || String(control.value ?? '').trim()) return false;
    control.setValue(value);
    control.markAsDirty();
    return true;
  }

  private setMeasurementFromSource(
    fact: UnknownFact,
    minValue: number | null | undefined,
    maxValue: number | null | undefined,
    replace = false,
  ): number {
    const fields = measureFields(fact);
    const values = [minValue, maxValue];
    let filled = 0;
    for (let index = 0; index < fields.length; index++) {
      const value = values[index];
      const control = this.form.get(fields[index]);
      if (value == null || !control) continue;
      const unitField = measureUnitField(fact);
      const displayValue =
        fact === 'lived'
          ? value
          : fromCanonical(
              value,
              fact === 'weight' ? 'weight' : 'length',
              this.form.get(unitField!)?.value as MeasurementUnit,
            );
      if (displayValue === null) continue;
      const text = String(fact === 'lived' ? displayValue : roundDisplay(displayValue));
      if (replace) {
        control.setValue(text);
        control.markAsDirty();
        filled++;
      } else if (this.setTextIfEmpty(fields[index], text)) {
        filled++;
      }
    }
    if (filled > 0 && !this.measurementRows().includes(fact)) {
      this.setUnknownFact(fact, false);
      this.measurementRows.update((rows) =>
        MEASUREMENT_ORDER.filter((item) => rows.includes(item) || item === fact),
      );
    }
    return filled;
  }

  private loadSuggestions(): void {
    const name = this.form.controls.scientificName.value.trim();
    if (!name) {
      this.suggestion.set(null);
      return;
    }
    this.formApi.getSuggestions(name).subscribe({
      next: (suggestions) => this.suggestion.set(suggestions[0] ?? null),
      error: () => this.suggestion.set(null),
    });
  }

  private suggestionWouldReplace(suggestion: DinosaurTrustedSuggestion): boolean {
    const fields: [string, string | null][] = [
      ['period', suggestion.period],
      ['periodStage', suggestion.periodStage],
      ['diet', suggestion.diet],
      ['clade', suggestion.clade],
      ['family', suggestion.family],
      ['fossilRegion', suggestion.fossilRegion],
    ];
    return (
      fields.some(([name, next]) => {
        const current = String(this.form.get(name)?.value ?? '').trim();
        return !!current && !!next && current !== next;
      }) ||
      (this.fossilAreas().length > 0 && suggestion.fossilAreas.length > 0)
    );
  }

  private applySuggestion(suggestion: DinosaurTrustedSuggestion, replace: boolean): void {
    const write = (name: string, value: string | null) => {
      if (!value) return;
      const control = this.form.get(name);
      if (!control) return;
      if (!replace && String(control.value ?? '').trim()) return;
      control.setValue(value);
      control.markAsDirty();
    };
    write('period', suggestion.period);
    write('periodStage', suggestion.periodStage);
    write('diet', suggestion.diet);
    write('clade', suggestion.clade);
    write('family', suggestion.family);
    write('fossilRegion', suggestion.fossilRegion);
    this.setMeasurementFromSource('lived', suggestion.livedMyaMin, suggestion.livedMyaMax, replace);
    if (suggestion.fossilAreas.length && (replace || this.fossilAreas().length === 0)) {
      this.fossilAreas.set(suggestion.fossilAreas);
    }
    if (suggestion.factSources.length) this.factSources.set(suggestion.factSources);
    this.form.markAsDirty();
  }

  private role(): AdminRole {
    return this.admin.role() === 'admin' ? 'admin' : 'tester';
  }

  private loadDinosaur(id: number): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.loadFailed.set(false);
    this.saveError.set('');
    this.loadedImageUrls.clear();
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
            this.loadFailed.set(true);
            this.saveError.set("Couldn't load the photos. Reload the page before saving.");
          },
        });
      },
      error: () => {
        if (requestId !== this.requestId) return;
        this.loading.set(false);
        this.loadFailed.set(true);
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
    this.measurementRows.set([...MEASUREMENT_ORDER]);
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
    this.loadedImageUrls.clear();
    for (const image of images) this.loadedImageUrls.add(image.url.trim());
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

  private syncProfileText(): void {
    this.profileText.set(
      composeProfile(this.form.controls.profile.value, this.form.controls.funFact.value),
    );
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

type FormSection = 'general' | 'fossils' | 'photos';

const MEASUREMENT_ORDER: readonly UnknownFact[] = ['length', 'height', 'weight', 'wingspan', 'lived'];

function measureUnitField(fact: UnknownFact): string | null {
  if (fact === 'lived') return null;
  if (fact === 'length') return 'lengthUnit';
  if (fact === 'height') return 'heightUnit';
  if (fact === 'weight') return 'weightUnit';
  return 'wingspanUnit';
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
}

function pair(minText: string, maxText: string, unit: MeasurementUnit, kind: MeasurementKind) {
  return {
    min: optionalCanonical(minText, unit, kind),
    max: optionalCanonical(maxText, unit, kind),
  };
}

function optionalCanonical(
  text: string,
  unit: MeasurementUnit,
  kind: MeasurementKind,
): number | null {
  const parsed = parseOptional(text);
  return parsed === null ? null : toCanonical(parsed, kind, unit);
}

function parseOptional(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}
