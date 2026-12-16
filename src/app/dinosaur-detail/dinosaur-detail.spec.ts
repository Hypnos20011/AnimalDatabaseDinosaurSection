import { provideZonelessChangeDetection, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AdminKeyService } from '../admin/admin-key.service';
import { DinosaurImage } from '../dinosaur-model/dinosaur.model';
import { DinosaurService } from '../shared/dinosaur.service';
import { sampleDinosaur } from '../testing/sample-dinosaur';
import { DinosaurDetail } from './dinosaur-detail';

function sampleImages(): DinosaurImage[] {
  return [
    {
      id: 9,
      dinosaurId: 1,
      kind: 'unspecified',
      url: 'https://example.com/tyrannosaurus.jpg',
      caption: 'Mounted skeleton',
      attribution: 'Museum photo desk',
      sourcePageUrl: 'https://example.com/source',
      licenseName: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      focusX: 40,
      focusY: 20,
      media: null,
      sortOrder: 0,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 10,
      dinosaurId: 1,
      kind: 'unspecified',
      url: 'https://example.com/tyrannosaurus-side.jpg',
      caption: 'Side view',
      attribution: null,
      sourcePageUrl: null,
      licenseName: null,
      licenseUrl: null,
      focusX: null,
      focusY: null,
      media: null,
      sortOrder: 1,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];
}

describe('DinosaurDetail', () => {
  let fixture: ComponentFixture<DinosaurDetail>;
  let getById: ReturnType<typeof vi.fn>;
  let unlocked: WritableSignal<boolean>;

  beforeEach(async () => {
    localStorage.clear();
    window.history.replaceState({}, '', '/extinct/1');
    const dinosaur = sampleDinosaur({
      scientificName: 'Tyrannosaurus rex',
      commonName: 'Tyrannosaurus',
      heightMmMin: null,
      heightMmMax: null,
      unknownFacts: ['wingspan'],
    });
    getById = vi.fn(() => of(dinosaur));
    unlocked = signal(false);
    await TestBed.configureTestingModule({
      imports: [DinosaurDetail],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: DinosaurService,
          useValue: {
            getById,
            getImages: () => of(sampleImages()),
            getAll: () => of([dinosaur]),
          },
        },
        {
          provide: AdminKeyService,
          useValue: { unlocked, role: () => 'none' },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DinosaurDetail);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'clipboard');
    vi.restoreAllMocks();
  });

  it('shows the period, lived range, diet and locomotion as pills', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Cretaceous');
    expect(text).toContain('lived 68 to 66 million years ago');
    expect(text).toContain('Carnivore');
    expect(text).toContain('Bipedal');
  });

  it('keeps the extinct facts, source, unknown and profile text visible', () => {
    unlocked.set(true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent as string;
    const labels = Array.from(element.querySelectorAll('.stats-grid dt')).map((item) =>
      item.textContent?.trim(),
    );
    expect(labels).toEqual(
      expect.arrayContaining([
        'Body length',
        'Height',
        'Weight',
        'Wingspan',
        'Fossil areas',
        'Fossil region',
        'Name meaning',
        'Discovered',
      ]),
    );
    expect(text).toContain('12–12.4 m');
    expect(text).toContain('North America');
    expect(text).toContain('Hell Creek Formation, Montana');
    expect(text).toContain('Tyrant lizard king');
    expect(text).toContain('1902');
    expect(text).toContain('Henry Fairfield Osborn');
    expect(text).toContain('Source: Wikipedia');
    expect(text).toContain('Unknown');
    expect(text).toContain('Not filled in');
    expect(text).toContain('Did you know?');
    expect(text).toContain('Its teeth were serrated.');
    expect(text).toContain('A large theropod.');
    expect(text).toContain('Museum photo desk');
    expect(text).toContain('CC BY-SA 4.0');
  });

  it('shows a scientific-name fallback title in scientific styling', async () => {
    getById.mockReturnValueOnce(
      of(sampleDinosaur({ id: 2, commonName: '', scientificName: 'Coelophysis bauri' })),
    );
    fixture.componentRef.setInput('id', '2');
    await fixture.whenStable();
    fixture.detectChanges();
    const heading = (fixture.nativeElement as HTMLElement).querySelector('.detail-header h2');
    expect(heading?.textContent?.trim()).toBe('Coelophysis bauri');
    expect(heading?.classList.contains('is-scientific-title')).toBe(true);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.detail-header em.sci'),
    ).toBeNull();
  });

  it('selects photos from the thumbnail strip and marks the active image', () => {
    const element = fixture.nativeElement as HTMLElement;
    const thumbnails = element.querySelectorAll<HTMLButtonElement>('.thumbnail-strip button');
    expect(thumbnails).toHaveLength(2);
    expect(thumbnails[0].classList.contains('is-active')).toBe(true);
    expect(thumbnails[0].getAttribute('aria-current')).toBe('true');
    thumbnails[1].click();
    fixture.detectChanges();
    expect(thumbnails[1].classList.contains('is-active')).toBe(true);
    expect(thumbnails[1].getAttribute('aria-current')).toBe('true');
    expect(element.querySelector('.hero-image')?.getAttribute('src')).toBe(
      'https://example.com/tyrannosaurus-side.jpg',
    );
    expect(element.querySelector('.gallery-counter')?.textContent?.trim()).toBe('2 / 2');
  });

  it('moves through photos with the left and right arrow keys', () => {
    const hero = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.hero');
    hero?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.gallery-counter')?.textContent,
    ).toContain('2 / 2');
    hero?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.gallery-counter')?.textContent,
    ).toContain('1 / 2');
  });

  it('shares the current extinct URL and animal name', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    window.history.replaceState({}, '', '/extinct/1?view=detail');
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.share-toggle')
      ?.click();
    await fixture.whenStable();
    expect(share).toHaveBeenCalledOnce();
    expect(share.mock.calls[0][0]).toMatchObject({
      title: 'Tyrannosaurus',
      text: expect.stringContaining('Tyrannosaurus'),
      url: window.location.href,
    });
  });

  it('copies the current extinct URL when native sharing is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.share-toggle')
      ?.click();
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.share-status')?.textContent,
    ).toContain('Link copied to clipboard');
  });

  it('prints the detail page when Print is activated', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.print-toggle')
      ?.click();
    expect(print).toHaveBeenCalledOnce();
  });

  it('stores favorites under the extinct key without changing the main favorite key', () => {
    const mainFavorites = JSON.stringify([{ id: 1, commonName: 'Main animal', starredAt: 'now' }]);
    const mainCompare = JSON.stringify([{ id: 1, commonName: 'Main animal' }]);
    localStorage.setItem('animaldb.favorites', mainFavorites);
    localStorage.setItem('animaldb.compare', mainCompare);
    const element = fixture.nativeElement as HTMLElement;
    const favorite = element.querySelector<HTMLButtonElement>('.favorite-toggle');
    expect(favorite).not.toBeNull();
    favorite?.click();
    fixture.detectChanges();
    const stored = JSON.parse(localStorage.getItem('animaldb.extinct.favorites') ?? '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: 1, commonName: 'Tyrannosaurus' });
    expect(typeof stored[0].starredAt).toBe('string');
    expect(localStorage.getItem('animaldb.favorites')).toBe(mainFavorites);
    expect(localStorage.getItem('animaldb.compare')).toBe(mainCompare);
    expect(favorite?.getAttribute('aria-pressed')).toBe('true');
    expect(favorite?.textContent).toContain('Saved');
    favorite?.click();
    fixture.detectChanges();
    expect(JSON.parse(localStorage.getItem('animaldb.extinct.favorites') ?? '[]')).toEqual([]);
    expect(localStorage.getItem('animaldb.favorites')).toBe(mainFavorites);
    expect(localStorage.getItem('animaldb.compare')).toBe(mainCompare);
  });

  it('omits Compare and keeps the remaining actions in the main-page order', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.compare-toggle')).toBeNull();
    const actions = element.querySelector('.detail-actions');
    const labels = Array.from(actions?.children ?? []).map(
      (action) =>
        action.getAttribute('aria-label') || action.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(labels).toEqual([
      'Share Tyrannosaurus',
      'Source',
      'Add Tyrannosaurus to favorites',
      'Print Tyrannosaurus',
    ]);
    expect(element.querySelector('.more')?.textContent).toContain('More details');
  });
});
