import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DinosaurFiltersDialog } from './dinosaur-filters-dialog';
import { DinosaurListState } from './dinosaur-list-state';

describe('DinosaurFiltersDialog', () => {
  let fixture: ComponentFixture<DinosaurFiltersDialog>;
  let state: DinosaurListState;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DinosaurFiltersDialog],
      providers: [provideZonelessChangeDetection(), DinosaurListState],
    }).compileComponents();
    state = TestBed.inject(DinosaurListState);
    fixture = TestBed.createComponent(DinosaurFiltersDialog);
    fixture.componentRef.setInput('resultCount', 3);
    await fixture.whenStable();
  });

  it('turns a diet pill on and off', async () => {
    const carnivore = [...fixture.nativeElement.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Carnivore',
    ) as HTMLButtonElement;
    carnivore.click();
    await fixture.whenStable();
    expect(state.diet()).toBe('carnivore');
    expect(carnivore.getAttribute('aria-pressed')).toBe('true');
    carnivore.click();
    await fixture.whenStable();
    expect(state.diet()).toBeNull();
  });
});
