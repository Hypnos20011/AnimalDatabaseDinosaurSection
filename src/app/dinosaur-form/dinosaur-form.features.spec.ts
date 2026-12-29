import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AdminKeyService } from '../admin/admin-key.service';
import type { Dinosaur, DinosaurImage } from '../dinosaur-model/dinosaur.model';
import { CommonsPhotosService } from '../shared/commons-photos.service';
import { DinosaurService } from '../shared/dinosaur.service';
import { DinosaurForm } from './dinosaur-form';
import { ExtinctAnimalFormService } from './dinosaur-form.service';
import type { DinosaurImportDraft } from './dinosaur-form.service';

const emptyPage = {
  category: null,
  categoryUrl: null,
  categoryFound: false,
  categorySource: null,
  subcategoryCount: 0,
  totalFiles: 0,
  candidates: [],
  nextCursor: null,
  hidden: { licence: 0, notPhoto: 0 },
};

function setup(
  role: 'admin' | 'tester',
  create = vi.fn(() => of({ id: 4, status: 'approved' })),
  importDraft?: DinosaurImportDraft,
  existingDinosaur?: Dinosaur,
) {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  const update = vi.fn(() => of({ id: existingDinosaur?.id ?? 4, status: 'approved' }));
  const formApi = {
    importFromWikipedia: vi.fn(() =>
      of(
        importDraft ?? {
          commonName: 'Dodo',
          scientificName: 'Raphus cucullatus',
          group: 'bird',
          period: 'Quaternary',
          diet: 'herbivore',
        },
      ),
    ),
    draftTexts: vi.fn(() =>
      of({ profile: 'A flightless bird.', funFact: 'It lived on Mauritius.' }),
    ),
    checkScientificName: vi.fn(() =>
      of({
        exact: null,
        near: [{ id: 9, commonName: 'Rodrigues solitaire', scientificName: 'Pezophaps solitaria' }],
      }),
    ),
    getSuggestions: vi.fn(() =>
      of([
        {
          sourceLabel: 'Paleobiology Database',
          sourceUrl: 'https://paleobiodb.org',
          period: 'Quaternary',
          periodStage: null,
          livedMyaMin: 0.01,
          livedMyaMax: 0,
          fossilAreas: ['africa'],
          fossilRegion: 'Mauritius',
          clade: 'Aves',
          family: 'Raphidae',
          diet: 'herbivore',
          factSources: [],
        },
      ]),
    ),
    getFormOptions: vi.fn(() => of({ periods: [], diets: [], locomotions: [], fossilAreas: [] })),
    lookupImage: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [DinosaurForm],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      provideHttpClient(),
      {
        provide: DinosaurService,
        useValue: {
          getAll: () => of([]),
          create,
          update,
          getById: vi.fn(() => of(existingDinosaur ?? (null as unknown as Dinosaur))),
          getImages: vi.fn(() => of([])),
        },
      },
      { provide: ExtinctAnimalFormService, useValue: formApi },
      { provide: CommonsPhotosService, useValue: { getCandidates: () => of(emptyPage) } },
      { provide: AdminKeyService, useValue: { role: () => role, unlocked: () => true } },
    ],
  });
  const fixture = TestBed.createComponent(DinosaurForm);
  return { fixture, formApi, create, update };
}

const storedAnimal = {
  id: 42,
  commonName: 'Stegosaurus',
  scientificName: 'Stegosaurus stenops',
  nameMeaning: null,
  clade: 'Dinosauria',
  family: 'Stegosauridae',
  group: 'dinosaur',
  period: 'Jurassic',
  periodStage: null,
  livedMyaMin: null,
  livedMyaMax: null,
  diet: 'herbivore',
  locomotion: 'quadrupedal',
  lengthMmMin: 9000,
  lengthMmMax: 11000,
  heightMmMin: null,
  heightMmMax: null,
  weightGramsMin: null,
  weightGramsMax: null,
  wingspanMmMin: null,
  wingspanMmMax: null,
  fossilAreas: ['north america'],
  fossilRegion: 'Morrison Formation',
  discoveredYear: null,
  namedBy: null,
  extinctionYear: null,
  unknownFacts: [],
  profile: null,
  sourceUrl: null,
  factSources: [],
  thumbnailUrl: null,
  thumbnail: null,
  thumbnailFocusX: null,
  thumbnailFocusY: null,
  status: 'approved',
  submittedBy: 'admin',
  reviewedAt: null,
  reviewNote: null,
  createdAt: '',
  updatedAt: '',
} as Dinosaur;

const storedPhoto = {
  id: 1,
  dinosaurId: 42,
  kind: 'unspecified',
  url: 'https://example.com/a.jpg',
  caption: null,
  attribution: null,
  sourcePageUrl: null,
  licenseName: null,
  licenseUrl: null,
  focusX: null,
  focusY: null,
  media: null,
  sortOrder: 0,
  createdAt: '',
} as DinosaurImage;

async function openForEditing(images: Observable<DinosaurImage[]>) {
  const { fixture, update } = setup('admin', undefined, undefined, storedAnimal);
  vi.mocked(TestBed.inject(DinosaurService).getImages).mockReturnValue(images);
  vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  fixture.componentRef.setInput('id', '42');
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, update };
}

type FormHarness = {
  wikiQuery: { set(value: string): void };
  fillIn(): void;
  onScientificNameBlur(): void;
  confirmSuggestion(): void;
  redraftText(): void;
  fossilAreas(): string[];
  toggleUnknown(fact: string): void;
  unknownSelected(fact: string): boolean;
  submit(): void;
  submittedPending: WritableSignal<Dinosaur | null>;
  addAnother(): void;
  addImage(): void;
  moveImage(from: number, to: number): void;
  form: DinosaurForm['form'];
};

function harness(fixture: ComponentFixture<DinosaurForm>): FormHarness {
  return fixture.componentInstance as unknown as FormHarness;
}

function selectFossilArea(fixture: ComponentFixture<DinosaurForm>, name: string): void {
  const option = [...fixture.nativeElement.querySelectorAll('.habitat-type-option')].find((item) =>
    item.textContent?.includes(name),
  );
  (option?.querySelector('input') as HTMLInputElement | null)?.click();
}

describe('DinosaurForm features', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('fills empty fields from Wikipedia and asks the admin AI draft to fill empty text', async () => {
    const { fixture, formApi } = setup('admin');
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('.wiki-import input') as HTMLInputElement;
    input.value = 'Dodo';
    input.dispatchEvent(new Event('input'));
    harness(fixture).wikiQuery.set('Dodo');
    fixture.detectChanges();
    const button = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      item.textContent?.includes('Fill in'),
    ) as HTMLButtonElement;
    button.click();
    await fixture.whenStable();
    expect(formApi.importFromWikipedia).toHaveBeenCalledWith('Dodo');
    expect(formApi.draftTexts).toHaveBeenCalled();
    const form = harness(fixture).form;
    expect(form.controls.commonName.value).toBe('Dodo');
    expect(form.controls.profile.value).toBe('A flightless bird.');
    expect(form.controls.funFact.value).toBe('It lived on Mauritius.');
    expect(
      (fixture.nativeElement.querySelector(
        'textarea[aria-label="Profile and Did you know"]',
      ) as HTMLTextAreaElement).value,
    ).toBe('A flightless bird.\n\nFun fact: It lived on Mauritius.');
  });

  it('does not call the AI draft for a tester', async () => {
    const { fixture, formApi } = setup('tester');
    await fixture.whenStable();
    harness(fixture).wikiQuery.set('Dodo');
    harness(fixture).fillIn();
    await fixture.whenStable();
    expect(formApi.importFromWikipedia).toHaveBeenCalled();
    expect(formApi.draftTexts).not.toHaveBeenCalled();
  });

  it('asks before a suggestion replaces fields that already have values', async () => {
    const { fixture } = setup('admin');
    await fixture.whenStable();
    const form = harness(fixture);
    form.form.controls.scientificName.setValue('Raphus cucullatus');
    form.form.controls.period.setValue('Cretaceous');
    form.onScientificNameBlur();
    fixture.detectChanges();
    await fixture.whenStable();
    const use = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      item.textContent?.includes('Use suggestion'),
    ) as HTMLButtonElement;
    expect(use).toBeTruthy();
    use.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Replace the current details?');
    expect(form.form.controls.period.value).toBe('Cretaceous');
    form.confirmSuggestion();
    expect(form.form.controls.period.value).toBe('Quaternary');
    expect(form.form.controls.fossilRegion.value).toBe('Mauritius');
  });

  it('groups ordered measurement rows in General facts and restores removed facts', async () => {
    const { fixture } = setup('admin');
    await fixture.whenStable();
    const section = fixture.nativeElement.querySelector(
      'fieldset.general-facts section.animal-facts',
    ) as HTMLElement | null;
    expect(section).toBeTruthy();
    expect(
      [...section!.querySelectorAll('.fact-row')].map((row) => row.getAttribute('data-measurement')),
    ).toEqual(['length', 'height', 'weight', 'wingspan', 'lived']);
    expect(section!.querySelectorAll('.fact-row .animal-measurement-fields')).toHaveLength(5);

    const form = harness(fixture);
    form.form.controls.lengthMin.setValue('12');
    form.form.controls.lengthUnit.setValue('cm');
    (section!.querySelector('button[aria-label="Remove Length"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(form.unknownSelected('length')).toBe(false);
    expect(form.form.controls.lengthMin.value).toBe('');
    expect(form.form.controls.lengthMax.value).toBe('');
    expect(form.form.controls.lengthUnit.value).toBe('cm');
    expect(section!.querySelector('[data-measurement="length"]')).toBeNull();

    form.toggleUnknown('height');
    expect(form.unknownSelected('height')).toBe(true);
    expect(form.form.controls.heightMin.disabled).toBe(true);
    (section!.querySelector('button[aria-label="Remove Height"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(form.unknownSelected('height')).toBe(false);
    expect(form.form.controls.heightMin.disabled).toBe(false);
    expect(form.form.controls.heightMin.value).toBe('');

    (section!.querySelector('.add-fact-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const addHeight = [...section!.querySelectorAll('.add-fact-menu button')].find(
      (button) => button.textContent?.trim() === 'Height',
    ) as HTMLButtonElement;
    addHeight.click();
    fixture.detectChanges();
    expect(form.unknownSelected('height')).toBe(false);
    expect(form.form.controls.heightMin.value).toBe('');

    (section!.querySelector('.add-fact-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const addLength = [...section!.querySelectorAll('.add-fact-menu button')].find(
      (button) => button.textContent?.trim() === 'Length',
    ) as HTMLButtonElement;
    addLength.click();
    fixture.detectChanges();
    expect(form.unknownSelected('length')).toBe(false);
    expect(form.form.controls.lengthMin.value).toBe('');
    expect(form.form.controls.lengthUnit.value).toBe('cm');
    expect(
      [...section!.querySelectorAll('.fact-row')].map((row) =>
        row.getAttribute('data-measurement'),
      ),
    ).toEqual(['length', 'height', 'weight', 'wingspan', 'lived']);
  });

  it('restores a removed measurement when Wikipedia fills it', async () => {
    const { fixture } = setup('tester', undefined, { lengthMmMin: 9000, lengthMmMax: 12000 });
    await fixture.whenStable();
    const section = fixture.nativeElement.querySelector(
      'fieldset.general-facts section.animal-facts',
    ) as HTMLElement;
    const form = harness(fixture);
    (section.querySelector('button[aria-label="Remove Length"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    form.wikiQuery.set('Stegosaurus');
    form.fillIn();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(section.querySelector('[data-measurement="length"]')).toBeTruthy();
    expect(form.form.controls.lengthMin.value).toBe('9');
    expect(form.form.controls.lengthMax.value).toBe('12');
    expect(form.unknownSelected('length')).toBe(false);
  });

  it('restores a removed lived measurement when a PBDB suggestion fills it', async () => {
    const { fixture } = setup('admin');
    await fixture.whenStable();
    const section = fixture.nativeElement.querySelector(
      'fieldset.general-facts section.animal-facts',
    ) as HTMLElement;
    const form = harness(fixture);
    (
      section.querySelector(
        'button[aria-label="Remove Lived (million years ago)"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    form.form.controls.scientificName.setValue('Stegosaurus stenops');
    form.onScientificNameBlur();
    await fixture.whenStable();

    const useSuggestion = [...fixture.nativeElement.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Use suggestion'),
    ) as HTMLButtonElement;
    useSuggestion.click();
    fixture.detectChanges();

    expect(section.querySelector('[data-measurement="lived"]')).toBeTruthy();
    expect(form.form.controls.livedMin.value).toBe('0.01');
    expect(form.form.controls.livedMax.value).toBe('0');
  });

  it('saves a removed existing measurement as empty and not Unknown', async () => {
    const { fixture, update } = setup('admin', undefined, undefined, storedAnimal);
    fixture.componentRef.setInput('id', '42');
    await fixture.whenStable();
    fixture.detectChanges();
    const section = fixture.nativeElement.querySelector(
      'fieldset.general-facts section.animal-facts',
    ) as HTMLElement;
    (section.querySelector('button[aria-label="Remove Length"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    harness(fixture).submit();
    await fixture.whenStable();

    expect(update).toHaveBeenCalledWith(
      42,
      expect.objectContaining({
        lengthMmMin: null,
        lengthMmMax: null,
        unknownFacts: expect.not.arrayContaining(['length']),
      }),
    );
  });

  it('keeps Worldwide exclusive when fossil area checkboxes change', async () => {
    const { fixture } = setup('admin');
    await fixture.whenStable();
    const form = harness(fixture);
    selectFossilArea(fixture, 'Worldwide');
    expect(form.fossilAreas()).toEqual(['worldwide']);
    selectFossilArea(fixture, 'Africa');
    expect(form.fossilAreas()).toEqual(['africa']);
    selectFossilArea(fixture, 'Worldwide');
    expect(form.fossilAreas()).toEqual(['worldwide']);
  });

  it('keeps the profile and inline Fun fact in the same saved profile format', async () => {
    const create = vi.fn(() => of({ id: 4, status: 'pending' }));
    const { fixture } = setup('admin', create);
    await fixture.whenStable();
    const form = harness(fixture);
    form.form.patchValue({
      commonName: 'Dodo',
      group: 'bird',
      period: 'Quaternary',
      diet: 'herbivore',
      locomotion: 'bipedal',
      fossilRegion: 'Mauritius',
    });
    for (const fact of ['length', 'height', 'weight', 'wingspan', 'lived']) {
      form.toggleUnknown(fact);
    }
    selectFossilArea(fixture, 'Africa');

    const editor = fixture.nativeElement.querySelector(
      'textarea[aria-label="Profile and Did you know"]',
    ) as HTMLTextAreaElement;
    editor.value = 'A flightless bird.\n\nFun fact: It lived on Mauritius.';
    editor.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(form.form.controls.profile.value).toBe('A flightless bird.');
    expect(form.form.controls.funFact.value).toBe('It lived on Mauritius.');

    form.submit();
    await fixture.whenStable();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ profile: 'A flightless bird.\n\nFun fact: It lived on Mauritius.' }),
    );
  });

  it('shows Pictures, a closed Commons picker toggle, preview, and photo count save bar', async () => {
    const { fixture } = setup('admin');
    await fixture.whenStable();
    const section = fixture.nativeElement.querySelector('fieldset.photos-facts') as HTMLElement;
    expect(section.querySelector('legend')?.textContent).toContain('Pictures');
    expect(section.querySelector('.image-row .preview-container')).toBeTruthy();
    expect(section.querySelector('app-commons-photo-picker')).toBeNull();
    expect(fixture.nativeElement.querySelector('.sticky-save-bar__photo-count')?.textContent).toContain(
      'Photos 0/10',
    );

    const toggle = [...section.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Find photos on Commons'),
    ) as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();
    expect(section.querySelector('app-commons-photo-picker')).toBeTruthy();

    harness(fixture).form.controls.images.at(0).patchValue({ url: 'https://example.com/dodo.jpg' });
    fixture.detectChanges();
    expect(section.querySelector('.preview-container img')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.sticky-save-bar__photo-count')?.textContent).toContain(
      'Photos 1/10',
    );
  });

  it('offers Redraft text only to admins and requests a draft for the current name', async () => {
    const adminSetup = setup('admin');
    await adminSetup.fixture.whenStable();
    const adminForm = harness(adminSetup.fixture);
    adminForm.form.controls.commonName.setValue('Dodo');
    adminSetup.fixture.detectChanges();
    const redraft = [...adminSetup.fixture.nativeElement.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Redraft text'),
    ) as HTMLButtonElement;
    expect(redraft).toBeTruthy();
    redraft.click();
    await adminSetup.fixture.whenStable();
    expect(adminSetup.formApi.draftTexts).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Dodo' }),
    );
  });

  it('hides Redraft text for testers', async () => {
    TestBed.resetTestingModule();
    const testerSetup = setup('tester');
    await testerSetup.fixture.whenStable();
    expect(testerSetup.fixture.nativeElement.textContent).not.toContain('Redraft text');
  });

  it('opens a new form when adding another after editing a pending animal', async () => {
    const { fixture } = setup('admin');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentRef.setInput('id', '42');
    const form = harness(fixture);
    form.submittedPending.set({ id: 42, commonName: 'Dodo', status: 'pending' } as Dinosaur);
    form.addAnother();
    expect(navigate).toHaveBeenCalledWith(['/new']);
  });

  it('resets the form in place when adding another after a new submission', async () => {
    const { fixture } = setup('admin');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const form = harness(fixture);
    form.form.patchValue({ commonName: 'Dodo' });
    form.submittedPending.set({ id: 42, commonName: 'Dodo', status: 'pending' } as Dinosaur);
    form.addAnother();
    expect(navigate).not.toHaveBeenCalled();
    expect(form.submittedPending()).toBeNull();
    expect(form.form.controls.commonName.value).toBe('');
  });

  it('keeps the entered form when save is rejected as a duplicate scientific name', async () => {
    const create = vi.fn(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { detail: 'That scientific name already exists.' },
          }),
      ),
    );
    const { fixture } = setup('admin', create);
    await fixture.whenStable();
    harness(fixture).form.patchValue({
      commonName: 'Dodo',
      scientificName: 'Raphus cucullatus',
      group: 'bird',
      period: 'Quaternary',
      diet: 'herbivore',
      locomotion: 'bipedal',
      fossilRegion: 'Mauritius',
    });
    selectFossilArea(fixture, 'Africa');
    harness(fixture).submit();
    await fixture.whenStable();
    expect(create).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('That scientific name already exists.');
    expect(harness(fixture).form.controls.commonName.value).toBe('Dodo');
    expect(harness(fixture).form.controls.scientificName.value).toBe('Raphus cucullatus');
  });

  it('reorders photos by dragging a row onto another', () => {
    const { fixture } = setup('admin');
    const form = harness(fixture);
    const images = form.form.controls.images;
    images.at(0).patchValue({ url: 'https://example.com/a.jpg' });
    form.addImage();
    images.at(1).patchValue({ url: 'https://example.com/b.jpg' });
    form.moveImage(1, 0);
    expect(images.at(0).get('url')?.value).toBe('https://example.com/b.jpg');
    expect(images.at(1).get('url')?.value).toBe('https://example.com/a.jpg');
  });

  it('blocks saving when the animal or its photos fail to load', async () => {
    const { fixture, update } = await openForEditing(throwError(() => new Error('offline')));
    const save = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;

    harness(fixture).submit();
    await fixture.whenStable();

    expect(update).not.toHaveBeenCalled();
    expect(save.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain("Couldn't load the photos");

    vi.mocked(TestBed.inject(DinosaurService).getImages).mockReturnValue(of([]));
    fixture.componentRef.setInput('id', '43');
    await fixture.whenStable();
    expect(save.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain("Couldn't load the photos");

    vi.mocked(TestBed.inject(DinosaurService).getById).mockReturnValue(
      throwError(() => new Error('offline')),
    );
    fixture.componentRef.setInput('id', '44');
    await fixture.whenStable();
    harness(fixture).submit();
    expect(update).not.toHaveBeenCalled();
    expect(save.disabled).toBe(true);
  });

  it('saves an animal that has no photos', async () => {
    const { fixture, update } = await openForEditing(of([]));
    harness(fixture).submit();
    expect(update).toHaveBeenCalledWith(42, expect.objectContaining({ images: [] }));
  });

  it('keeps a stored photo without a focus point unset when saving', async () => {
    const { fixture, update } = await openForEditing(of([storedPhoto]));
    harness(fixture).submit();
    expect(update).toHaveBeenCalledWith(
      42,
      expect.objectContaining({
        images: [expect.objectContaining({ url: storedPhoto.url, focusX: null, focusY: null })],
      }),
    );
  });

  it('requires a focus point for a new photo and both values for a stored one', async () => {
    const { fixture, update } = await openForEditing(of([storedPhoto]));
    const form = harness(fixture);
    const images = form.form.controls.images;
    form.addImage();
    images.at(1).patchValue({ url: 'https://example.com/b.jpg' });
    form.submit();
    expect(update).not.toHaveBeenCalled();

    images.removeAt(1);
    images.at(0).patchValue({ focusX: '50' });
    form.submit();
    expect(update).not.toHaveBeenCalled();

    images.at(0).patchValue({ focusY: '40' });
    form.submit();
    expect(update).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ images: [expect.objectContaining({ focusX: 50, focusY: 40 })] }),
    );
  });
});
