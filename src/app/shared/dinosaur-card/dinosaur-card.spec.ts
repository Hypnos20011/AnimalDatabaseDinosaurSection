import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DinosaurCard } from './dinosaur-card';

describe('DinosaurCard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DinosaurCard],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
  });

  it('links to the dinosaur and shows the period and diet', () => {
    const fixture = TestBed.createComponent(DinosaurCard);
    fixture.componentRef.setInput('dinosaur', {
      id: 12,
      commonName: 'Ankylosaurus',
      scientificName: 'Ankylosaurus magniventris',
      thumbnailUrl: null,
    });
    fixture.componentRef.setInput('badge', 'Cretaceous');
    fixture.componentRef.setInput('line', 'Herbivore');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/12');
    expect(element.textContent).toContain('Ankylosaurus');
    expect(element.textContent).toContain('Ankylosaurus magniventris');
    expect(element.textContent).toContain('Cretaceous');
    expect(element.textContent).toContain('Herbivore');
    expect(element.textContent).toContain('No photo known yet');
  });
});
