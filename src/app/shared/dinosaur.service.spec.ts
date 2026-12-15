import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { sampleDinosaur } from '../testing/sample-dinosaur';
import { DinosaurService } from './dinosaur.service';

describe('DinosaurService', () => {
  let service: DinosaurService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(DinosaurService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the list from /api/extinct and adds period and diet when they are set', () => {
    service.getAll().subscribe();
    http.expectOne('/api/extinct').flush([]);

    service.getAll({ period: 'Jurassic', diet: 'herbivore' }).subscribe();
    const filtered = http.expectOne(
      (request) =>
        request.url === '/api/extinct' &&
        request.params.get('period') === 'Jurassic' &&
        request.params.get('diet') === 'herbivore',
    );
    expect(filtered.request.method).toBe('GET');
    filtered.flush([]);
  });

  it('loads one dinosaur and its photos', () => {
    const dinosaur = sampleDinosaur();
    service.getById(4).subscribe((row) => expect(row.id).toBe(1));
    http.expectOne('/api/extinct/4').flush(dinosaur);

    service.getImages(4).subscribe();
    http.expectOne('/api/extinct/4/images').flush([]);
  });

  it('creates, updates and deletes with the dinosaur routes', () => {
    const body = {
      commonName: 'Stegosaurus',
      scientificName: null,
      nameMeaning: null,
      clade: null,
      family: null,
      group: 'dinosaur',
      period: 'Jurassic',
      periodStage: null,
      livedMyaMin: null,
      livedMyaMax: null,
      diet: 'herbivore',
      locomotion: 'quadrupedal',
      lengthMmMin: null,
      lengthMmMax: null,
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
      images: [],
      factSources: [],
    };
    service.create(body).subscribe();
    const created = http.expectOne('/api/extinct');
    expect(created.request.method).toBe('POST');
    expect(created.request.body).toEqual(body);
    created.flush(sampleDinosaur());

    service.update(3, body).subscribe();
    expect(http.expectOne('/api/extinct/3').request.method).toBe('PUT');

    service.delete(3).subscribe();
    expect(http.expectOne('/api/extinct/3').request.method).toBe('DELETE');
  });

  it('approves and rejects through the admin review routes', () => {
    service.pendingReview().subscribe();
    expect(http.expectOne('/api/extinct/review').request.method).toBe('GET');

    service.approve(8).subscribe();
    const approved = http.expectOne('/api/extinct/review/8/approve');
    expect(approved.request.body).toBeNull();
    approved.flush(null);

    service.reject(8, '  needs a fossil area  ').subscribe();
    const rejected = http.expectOne('/api/extinct/review/8/reject');
    expect(rejected.request.body).toEqual({ note: 'needs a fossil area' });
    rejected.flush(null);

    service.reject(8, '   ').subscribe();
    expect(http.expectOne('/api/extinct/review/8/reject').request.body).toBeNull();
  });
});
