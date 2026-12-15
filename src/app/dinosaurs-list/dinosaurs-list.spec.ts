import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { sampleDinosaur } from '../testing/sample-dinosaur';
import { DinosaurService } from '../shared/dinosaur.service';
import { DinosaurListState } from './dinosaur-list-state';
import { DinosaursList } from './dinosaurs-list';

describe('DinosaursList', () => {
  let fixture: ComponentFixture<DinosaursList>;
  const getAll = vi.fn(() =>
    of([
      sampleDinosaur(),
      sampleDinosaur({
        id: 2,
        commonName: 'Stegosaurus',
        scientificName: 'Stegosaurus stenops',
        period: 'Jurassic',
        diet: 'herbivore',
        thumbnailUrl: null,
        thumbnail: null,
      }),
    ]),
  );

  beforeEach(async () => {
    getAll.mockClear();
    await TestBed.configureTestingModule({
      imports: [DinosaursList],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        DinosaurListState,
        { provide: DinosaurService, useValue: { getAll } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DinosaursList);
    await fixture.whenStable();
  });

  it('shows a card for each dinosaur with the period and diet', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('app-dinosaur-card').length).toBe(2);
    expect(element.textContent).toContain('Tyrannosaurus rex');
    expect(element.textContent).toContain('Cretaceous');
    expect(element.textContent).toContain('Carnivore');
    expect(element.textContent).toContain('2 extinct animals');
  });

  it('asks the API again when a period filter is chosen', async () => {
    const button = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      item.textContent?.includes('Filters'),
    ) as HTMLButtonElement;
    button.click();
    await fixture.whenStable();
    const jurassic = [...fixture.nativeElement.querySelectorAll('button')].find(
      (item) => item.textContent?.trim() === 'Jurassic',
    ) as HTMLButtonElement;
    jurassic.click();
    await fixture.whenStable();
    expect(getAll).toHaveBeenCalledWith({ period: 'Jurassic', diet: null, group: null });
  });

  it('uses the no-photo placeholder when a dinosaur has no picture', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('No photo known yet');
  });
});
