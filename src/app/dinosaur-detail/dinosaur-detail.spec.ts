import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminKeyService } from '../admin/admin-key.service';
import { sampleDinosaur } from '../testing/sample-dinosaur';
import { DinosaurService } from '../shared/dinosaur.service';
import { DinosaurDetail } from './dinosaur-detail';

describe('DinosaurDetail', () => {
  let fixture: ComponentFixture<DinosaurDetail>;

  beforeEach(async () => {
    const dinosaur = sampleDinosaur({
      scientificName: 'Tyrannosaurus rex',
      commonName: 'Tyrannosaurus',
    });
    await TestBed.configureTestingModule({
      imports: [DinosaurDetail],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: DinosaurService,
          useValue: {
            getById: () => of(dinosaur),
            getImages: () =>
              of([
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
              ]),
          },
        },
        {
          provide: AdminKeyService,
          useValue: { unlocked: () => false, role: () => 'none' },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DinosaurDetail);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
  });

  it('shows the period, lived range, diet and locomotion as pills', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Cretaceous');
    expect(text).toContain('lived 68 to 66 million years ago');
    expect(text).toContain('Carnivore');
    expect(text).toContain('Bipedal');
  });

  it('formats sizes, fossil places, discovery and the fun fact', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('12–12.4 m');
    expect(text).toContain('North America');
    expect(text).toContain('Hell Creek Formation, Montana');
    expect(text).toContain('Tyrant lizard king');
    expect(text).toContain('1902');
    expect(text).toContain('Henry Fairfield Osborn');
    expect(text).toContain('Did you know?');
    expect(text).toContain('Its teeth were serrated.');
    expect(text).toContain('A large theropod.');
    expect(text).toContain('Museum photo desk');
    expect(text).toContain('CC BY-SA 4.0');
  });
});
