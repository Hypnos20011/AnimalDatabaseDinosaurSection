import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ExtinctAnimalFormService } from './dinosaur-form.service';

describe('ExtinctAnimalFormService', () => {
  let service: ExtinctAnimalFormService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ExtinctAnimalFormService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('calls the extinct form endpoints by name', () => {
    service.checkScientificName('Raphus cucullatus').subscribe();
    const check = http.expectOne(
      (request) =>
        request.url === '/api/extinct/check' &&
        request.params.get('scientificName') === 'Raphus cucullatus',
    );
    check.flush({ exact: null, near: [] });

    service.getFormOptions().subscribe();
    http.expectOne('/api/extinct/form-options').flush({
      periods: ['Quaternary'],
      diets: ['herbivore'],
      locomotions: ['bipedal'],
      fossilAreas: [],
    });

    service.importFromWikipedia('Dodo').subscribe();
    const imported = http.expectOne(
      (request) =>
        request.url === '/api/extinct/import/wikipedia' && request.params.get('q') === 'Dodo',
    );
    imported.flush({});

    service.getSuggestions('Raphus cucullatus').subscribe();
    http
      .expectOne(
        (request) =>
          request.url === '/api/extinct/suggestions' &&
          request.params.get('scientificName') === 'Raphus cucullatus',
      )
      .flush([]);

    service.draftTexts({ commonName: 'Dodo' }).subscribe();
    const draft = http.expectOne('/api/extinct/ai/text-draft');
    expect(draft.request.method).toBe('POST');
    expect(draft.request.body).toEqual({ commonName: 'Dodo' });
    draft.flush({ profile: null, funFact: null });

    service.lookupImage('https://example.com/dodo.jpg').subscribe();
    http
      .expectOne(
        (request) =>
          request.url === '/api/images/lookup' &&
          request.params.get('url') === 'https://example.com/dodo.jpg',
      )
      .flush({
        url: 'https://example.com/dodo.jpg',
        attribution: null,
        sourcePageUrl: null,
        licenseName: null,
        licenseUrl: null,
      });
  });
});
