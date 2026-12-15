import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CommonsPhotoCandidate,
  CommonsPhotoCandidatesResponse,
} from '../../shared/commons-candidate.model';
import { CommonsPhotosService } from '../../shared/commons-photos.service';
import { photoKeys } from '../../shared/photo-identity';
import { CommonsPhotoPicker } from './commons-photo-picker';

const firstPhoto: CommonsPhotoCandidate = {
  fileName: 'Penguinu.jpg',
  title: 'File:Penguinu.jpg',
  url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Penguinu.jpg',
  thumbnailUrl:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Penguinu.jpg/320px-Penguinu.jpg',
  width: 414,
  height: 295,
  attribution: 'Commons photographer',
  sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Penguinu.jpg',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  licenseId: 'cc-by-sa-4.0',
  usedOnAnimal: null,
};

const secondPhoto: CommonsPhotoCandidate = {
  ...firstPhoto,
  fileName: 'Emperor_pengu.jpg',
  title: 'File:Emperor pengu.jpg',
  url: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Emperor_pengu.jpg',
  thumbnailUrl:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Emperor_pengu.jpg/320px-Emperor_pengu.jpg',
  width: 2400,
  height: 1600,
  attribution: 'Second photographer',
  sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Emperor_pengu.jpg',
  usedOnAnimal: { id: 8, commonName: 'Emperor penguin' },
};

function candidatesPage(
  candidates: CommonsPhotoCandidate[] = [firstPhoto, secondPhoto],
  overrides: Partial<CommonsPhotoCandidatesResponse> = {},
): CommonsPhotoCandidatesResponse {
  return {
    category: 'Emperor penguins',
    categoryUrl: 'https://commons.wikimedia.org/wiki/Category:Emperor_penguins',
    categoryFound: true,
    categorySource: 'wikidata',
    subcategoryCount: 2,
    totalFiles: candidates.length,
    candidates,
    nextCursor: null,
    hidden: { licence: 0, notPhoto: 0 },
    ...overrides,
  };
}

function setup(
  pages: Observable<CommonsPhotoCandidatesResponse>[] = [of(candidatesPage())],
  inputs: {
    scientificName?: string;
    isOpen?: boolean;
    maxImages?: number;
    existingPhotoCount?: number;
    existingKeys?: ReadonlySet<string>;
    animalId?: number | null;
  } = {},
) {
  const getCandidates = vi.fn(() => pages.shift() ?? of(candidatesPage()));
  TestBed.configureTestingModule({
    imports: [CommonsPhotoPicker],
    providers: [{ provide: CommonsPhotosService, useValue: { getCandidates } }],
  });
  const fixture: ComponentFixture<CommonsPhotoPicker> = TestBed.createComponent(CommonsPhotoPicker);
  fixture.componentRef.setInput('scientificName', inputs.scientificName ?? 'Aptenodytes forsteri');
  fixture.componentRef.setInput('isOpen', inputs.isOpen ?? false);
  fixture.componentRef.setInput('maxImages', inputs.maxImages ?? 10);
  fixture.componentRef.setInput('existingPhotoCount', inputs.existingPhotoCount ?? 0);
  fixture.componentRef.setInput('existingKeys', inputs.existingKeys ?? new Set<string>());
  fixture.componentRef.setInput('animalId', inputs.animalId ?? null);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, getCandidates };
}

function checkbox(fixture: ComponentFixture<CommonsPhotoPicker>, index: number): HTMLInputElement {
  return (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]',
  )[index];
}

afterEach(() => TestBed.resetTestingModule());

describe('CommonsPhotoPicker', () => {
  it('starts the first request when opened and renders candidate details in API order', () => {
    const { fixture, getCandidates } = setup([of(candidatesPage())], { isOpen: true });
    const element = fixture.nativeElement as HTMLElement;
    const cards = Array.from(element.querySelectorAll('.commons-photo-card'));

    expect(getCandidates).toHaveBeenCalledWith('Aptenodytes forsteri', null, null, 'commons');
    expect(cards.map((card) => card.textContent?.includes('Penguinu'))).toEqual([true, false]);
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('Penguinu');
    expect(element.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(element.textContent).toContain('Commons photographer');
    expect(element.textContent).toContain('CC BY-SA 4.0');
    expect(
      element
        .querySelector('a[href="https://commons.wikimedia.org/wiki/File:Penguinu.jpg"]')
        ?.getAttribute('target'),
    ).toBe('_blank');
    expect(element.textContent).toContain('Category: Emperor penguins');
    expect(element.textContent).toContain(
      'Also has 2 subcategories on Commons that are not searched here.',
    );
  });

  it('defaults to Commons and searches iNaturalist only after choosing the source and Search', () => {
    const inaturalistPhoto: CommonsPhotoCandidate = {
      ...firstPhoto,
      fileName: 'Photo-456.jpg',
      title: '14 Mar 2025 · Serengeti National Park, Tanzania',
      url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/456/large.jpg',
      thumbnailUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/456/medium.jpg',
      attribution: 'iNaturalist photographer',
      sourcePageUrl: 'https://www.inaturalist.org/observations/123',
      licenseName: 'CC BY-NC 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
      licenseId: 'cc-by-nc-4.0',
    };
    const { fixture, getCandidates } = setup(
      [
        of(candidatesPage()),
        of(candidatesPage([inaturalistPhoto], { source: 'inaturalist', category: null })),
      ],
      { isOpen: true },
    );
    const element = fixture.nativeElement as HTMLElement;
    const source = element.querySelector<HTMLSelectElement>('#commons-photo-source')!;

    expect(source.value).toBe('commons');
    expect(Array.from(source.options).map((option) => option.textContent?.trim())).toEqual([
      'Wikimedia Commons',
      'iNaturalist',
    ]);
    expect(getCandidates).toHaveBeenCalledWith('Aptenodytes forsteri', null, null, 'commons');

    source.value = 'inaturalist';
    source.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(getCandidates).toHaveBeenCalledTimes(1);

    element
      .querySelector<HTMLButtonElement>('.commons-photo-picker__source-controls button')
      ?.click();
    fixture.detectChanges();

    expect(getCandidates).toHaveBeenLastCalledWith(
      'Aptenodytes forsteri',
      null,
      null,
      'inaturalist',
    );
    expect(element.textContent).toContain('iNaturalist photos');
    expect(element.textContent).toContain('CC BY-NC 4.0');
  });

  it('shows iNaturalist date, place, photographer and link, and enlarges the large image', () => {
    const inaturalistPhoto: CommonsPhotoCandidate = {
      ...firstPhoto,
      fileName: 'Photo-456.jpg',
      title: '14 Mar 2025 · Serengeti National Park, Tanzania',
      url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/456/large.jpg',
      thumbnailUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/456/medium.jpg',
      attribution: 'iNaturalist photographer',
      sourcePageUrl: 'https://www.inaturalist.org/observations/123',
      licenseName: 'CC BY-NC 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
      licenseId: 'cc-by-nc-4.0',
    };
    const { fixture, component } = setup(
      [of(candidatesPage([inaturalistPhoto], { source: 'inaturalist', category: null }))],
      { isOpen: true },
    );
    const enlarged = vi.fn();
    component.enlargeRequested.subscribe(enlarged);
    const element = fixture.nativeElement as HTMLElement;
    const card = element.querySelector<HTMLElement>('.commons-photo-card')!;

    expect(card.textContent).toContain('14 Mar 2025 · Serengeti National Park, Tanzania');
    expect(card.textContent).toContain('iNaturalist photographer');
    expect(card.querySelector<HTMLImageElement>('img')?.getAttribute('src')).toBe(
      inaturalistPhoto.thumbnailUrl,
    );
    expect(
      card.querySelector<HTMLAnchorElement>(
        'a[href="https://www.inaturalist.org/observations/123"]',
      )?.textContent,
    ).toContain('View on iNaturalist');

    card.querySelector<HTMLButtonElement>('.photo-enlarge-button')?.click();

    expect(enlarged).toHaveBeenCalledWith(
      expect.objectContaining({
        candidate: expect.objectContaining({ url: inaturalistPhoto.url }),
      }),
    );
  });

  it('collapses without refetching, preserves selection, and collapses after adding photos', () => {
    const { fixture, component, getCandidates } = setup([of(candidatesPage())], { isOpen: true });
    const element = fixture.nativeElement as HTMLElement;
    const toggle = element.querySelector<HTMLButtonElement>(
      '.commons-photo-picker__results-toggle',
    )!;
    const added = vi.fn();
    component.candidatesChosen.subscribe(added);

    checkbox(fixture, 0).click();
    checkbox(fixture, 0).dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(toggle.textContent).toContain('2 loaded, 1 selected');

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector<HTMLElement>('#commons-photo-results')?.hidden).toBe(true);
    expect(component.selectedCount()).toBe(1);
    expect(getCandidates).toHaveBeenCalledTimes(1);

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(checkbox(fixture, 0).checked).toBe(true);

    expect(element.querySelector('.commons-photo-picker__footer-actions .btn-primary')).toBeNull();
    expect(element.querySelector('.commons-photo-picker__footer')?.textContent).toContain(
      '1 selected',
    );
    expect(element.querySelector('.commons-photo-picker__clear')).not.toBeNull();
    component.addSelected();
    fixture.detectChanges();
    expect(added).toHaveBeenCalledWith([firstPhoto]);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(component.selectedCount()).toBe(0);
    expect(component.candidates()).toHaveLength(2);
    expect(getCandidates).toHaveBeenCalledTimes(1);
  });

  it('shows the low-resolution warning below 800 pixels only', () => {
    const exactly800Wide = { ...secondPhoto, title: 'File:Exactly 800.jpg', width: 800 };
    const missingWidth = {
      ...secondPhoto,
      title: 'File:Unknown size.jpg',
      width: undefined,
    } as unknown as CommonsPhotoCandidate;
    const { fixture } = setup(
      [of(candidatesPage([firstPhoto, secondPhoto, exactly800Wide, missingWidth]))],
      { isOpen: true },
    );
    const element = fixture.nativeElement as HTMLElement;
    const warnings = Array.from(element.querySelectorAll('.commons-photo-picker__size-warning'));

    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.textContent).toContain('Only 414 px wide');
    expect(element.textContent).not.toContain('Only 2400 px wide');
    expect(element.textContent).not.toContain('Only 800 px wide');
    expect(
      element.querySelectorAll('.commons-photo-card input[type="checkbox"]:disabled'),
    ).toHaveLength(0);
  });

  it('marks existing photos as unchecked, disabled, and visibly already added', () => {
    const { fixture } = setup([of(candidatesPage())], {
      isOpen: true,
      existingPhotoCount: 1,
      existingKeys: photoKeys(firstPhoto.url),
    });
    const element = fixture.nativeElement as HTMLElement;
    const firstCheckbox = checkbox(fixture, 0);

    expect(firstCheckbox.checked).toBe(false);
    expect(firstCheckbox.disabled).toBe(true);
    expect(element.querySelectorAll('.commons-photo-picker__already-added')).toHaveLength(1);
  });

  it('shows the non-blocking used-on-another-animal hint and opens the detail link in a new tab', () => {
    const { fixture } = setup([of(candidatesPage())], { isOpen: true });
    const element = fixture.nativeElement as HTMLElement;
    const link = element.querySelector<HTMLAnchorElement>('a[href="/animals/8"]');

    expect(element.textContent).toContain('Also used on Emperor penguin.');
    expect(link?.target).toBe('_blank');
    expect(link?.title).toBe('Check that it shows the right animal.');
    expect(checkbox(fixture, 1).disabled).toBe(false);
  });

  it('limits selection to the free slots and restores choices after unticking', () => {
    const { fixture, component } = setup([of(candidatesPage())], {
      isOpen: true,
      existingPhotoCount: 9,
    });
    const element = fixture.nativeElement as HTMLElement;
    const firstCheckbox = checkbox(fixture, 0);
    const secondCheckbox = checkbox(fixture, 1);

    firstCheckbox.click();
    fixture.detectChanges();

    expect(component.selectedCount()).toBe(1);
    expect(secondCheckbox.disabled).toBe(true);
    expect(element.textContent).toContain('10 photos is the maximum.');

    firstCheckbox.click();
    fixture.detectChanges();

    expect(secondCheckbox.disabled).toBe(false);
  });

  it('counts a blank placeholder as free and appends pages without losing ticks', () => {
    const { fixture, component, getCandidates } = setup(
      [
        of(candidatesPage([firstPhoto, secondPhoto], { nextCursor: 'next-page' })),
        of(candidatesPage([])),
      ],
      { isOpen: true, existingPhotoCount: 0, maxImages: 1 },
    );
    const firstCheckbox = checkbox(fixture, 0);
    firstCheckbox.click();
    fixture.detectChanges();

    expect(component.freeSlots()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('1 of 1 slots free');
    expect(checkbox(fixture, 0).checked).toBe(true);
    expect(checkbox(fixture, 1).disabled).toBe(true);

    const loadMore = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[aria-label="Load more photos"]',
    );
    loadMore?.click();
    fixture.detectChanges();

    expect(getCandidates).toHaveBeenCalledTimes(2);
    expect(component.candidates()).toHaveLength(2);
    expect(component.selectedCount()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain("That's everything in this category.");
  });

  it('does not announce an empty category while a later page is available', () => {
    const { fixture } = setup(
      [
        of(candidatesPage([], { nextCursor: 'next-page', hidden: { licence: 2, notPhoto: 0 } })),
        of(candidatesPage([firstPhoto])),
      ],
      { isOpen: true },
    );

    expect(fixture.nativeElement.textContent).not.toContain('No usable photos in this category.');
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[aria-label="Load more photos"]')
      ?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Penguinu');
    expect(fixture.nativeElement.textContent).toContain(
      '2 files were hidden because they are not a free licence or not a photo.',
    );
  });

  it('shows hidden-file and no-category/empty-category messages without totals', () => {
    const { fixture } = setup(
      [
        of(
          candidatesPage([], {
            categoryFound: true,
            hidden: { licence: 2, notPhoto: 1 },
            totalFiles: 50,
          }),
        ),
      ],
      { isOpen: true },
    );

    expect(fixture.nativeElement.textContent).toContain('No usable photos in this category.');
    expect(fixture.nativeElement.textContent).toContain(
      '3 files were hidden because they are not a free licence or not a photo.',
    );
    expect(fixture.nativeElement.textContent).not.toContain('50');

    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('scientificName', 'Unknown species');
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component['response'].set(candidatesPage([], { categoryFound: false }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No Commons category found for Unknown species. Try another scientific name or paste a link.',
    );
  });

  it.each([
    [429, '', 'Too many photo searches. Try again in a minute.'],
    [
      502,
      'Commons catalogue is temporarily unavailable.',
      'Commons catalogue is temporarily unavailable.',
    ],
    [503, '', 'Wikimedia Commons is busy right now. Try again in a minute.'],
    [0, '', 'Wikimedia Commons is busy right now. Try again in a minute.'],
    [404, '', "Photo search isn't available yet."],
  ])('maps HTTP %s errors and offers retry', (status, errorBody, message) => {
    const { fixture } = setup(
      [
        throwError(
          () =>
            new HttpErrorResponse({
              status,
              statusText: 'Error',
              error: errorBody,
            }),
        ),
      ],
      { isOpen: true },
    );

    expect(fixture.nativeElement.textContent).toContain(message);
    expect(fixture.nativeElement.textContent).toContain('Try again');
  });

  it('keeps existing ticks after a paging error and retries the same cursor', () => {
    const { fixture, component, getCandidates } = setup(
      [
        of(candidatesPage([firstPhoto], { nextCursor: 'next-page' })),
        throwError(() => new HttpErrorResponse({ status: 503, statusText: 'Unavailable' })),
        of(candidatesPage([secondPhoto])),
      ],
      { isOpen: true },
    );
    checkbox(fixture, 0).click();
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[aria-label="Load more photos"]')
      ?.click();
    fixture.detectChanges();

    expect(component.selectedCount()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Try again');
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.commons-photo-picker__error button')
      ?.click();
    fixture.detectChanges();

    expect(getCandidates).toHaveBeenLastCalledWith(
      'Aptenodytes forsteri',
      'next-page',
      null,
      'commons',
    );
    expect(component.selectedCount()).toBe(1);
    expect(component.candidates()).toHaveLength(2);
  });

  it('cancels a changed-name request, waits for Search again, and ignores a late response', () => {
    const staleResponse = new Subject<CommonsPhotoCandidatesResponse>();
    const currentResponse = new Subject<CommonsPhotoCandidatesResponse>();
    const { fixture, getCandidates } = setup([staleResponse, currentResponse], {
      isOpen: true,
    });
    fixture.componentRef.setInput('scientificName', 'Unknown penguin');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('The scientific name changed.');
    expect(fixture.nativeElement.textContent).toContain('Search again');
    expect(getCandidates).toHaveBeenCalledTimes(1);
    staleResponse.next(candidatesPage([firstPhoto]));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Penguinu');

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();
    currentResponse.next(candidatesPage([secondPhoto]));
    currentResponse.complete();
    fixture.detectChanges();

    expect(getCandidates).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Emperor pengu');
  });

  it('reuses loaded pages after close and reopen and emits Escape for the parent toggle', () => {
    const { fixture, getCandidates, component } = setup([of(candidatesPage())], { isOpen: true });
    const escapePressed = vi.fn();
    component.escapePressed.subscribe(escapePressed);
    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fixture.nativeElement.querySelector('section')?.dispatchEvent(event);

    expect(getCandidates).toHaveBeenCalledOnce();
    expect(escapePressed).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it('keeps focus on the load-more button while loading', () => {
    const nextPage = new Subject<CommonsPhotoCandidatesResponse>();
    const { fixture } = setup(
      [of(candidatesPage([firstPhoto], { nextCursor: 'next-page' })), nextPage],
      { isOpen: true },
    );
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[aria-label="Load more photos"]',
    );
    if (!button) return;
    button.focus();
    button.click();
    fixture.detectChanges();

    expect(document.activeElement).toBe(button);
    expect(button.textContent).toContain('Loading photos...');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.commons-photo-picker__live-status')
        ?.textContent,
    ).toContain('Loading more photos...');

    nextPage.next(candidatesPage([secondPhoto]));
    nextPage.complete();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.commons-photo-picker__live-status')
        ?.textContent,
    ).toContain('Loaded 2 photos in total.');
  });
});
