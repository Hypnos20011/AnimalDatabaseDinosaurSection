import { APP_BASE_HREF } from '@angular/common';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { DinosaurService } from '../shared/dinosaur.service';
import { sampleDinosaur } from '../testing/sample-dinosaur';
import { SimilarExtinctAnimals } from './similar-extinct-animals';

describe('SimilarExtinctAnimals', () => {
  let fixture: ComponentFixture<SimilarExtinctAnimals>;
  let getAll: ReturnType<typeof vi.fn>;
  const current = sampleDinosaur({ id: 1 });
  const candidate = sampleDinosaur({
    id: 2,
    commonName: 'Triceratops horridus',
    family: 'Ceratopsidae',
    clade: 'Ceratopsia',
  });

  beforeEach(async () => {
    getAll = vi.fn(() => of([current, candidate]));
    await TestBed.configureTestingModule({
      imports: [SimilarExtinctAnimals],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: APP_BASE_HREF, useValue: '/extinct/' },
        { provide: DinosaurService, useValue: { getAll } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SimilarExtinctAnimals);
    fixture.componentRef.setInput('dinosaur', current);
    await fixture.whenStable();
  });

  it('loads the extinct catalog and links similar cards within the extinct route', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(getAll).toHaveBeenCalledOnce();
    expect(element.querySelector('h3')?.textContent?.trim()).toBe('Similar extinct animals');
    expect(element.querySelector('app-dinosaur-card a')?.getAttribute('href')).toBe('/extinct/2');
  });

  it('hides the carousel when there are no approved matches', async () => {
    getAll.mockReturnValueOnce(of([]));
    fixture.componentRef.setInput('dinosaur', sampleDinosaur({ id: 3 }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.similar-animals')).toBeNull();
  });
});
