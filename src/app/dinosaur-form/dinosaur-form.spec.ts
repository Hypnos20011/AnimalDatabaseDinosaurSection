import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminKeyService } from '../admin/admin-key.service';
import { DinosaurService } from '../shared/dinosaur.service';
import { DinosaurForm } from './dinosaur-form';

describe('DinosaurForm', () => {
  let fixture: ComponentFixture<DinosaurForm>;
  const create = vi.fn();

  beforeEach(async () => {
    create.mockReset();
    await TestBed.configureTestingModule({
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
            update: vi.fn(),
            getById: vi.fn(),
            getImages: vi.fn(),
          },
        },
        {
          provide: AdminKeyService,
          useValue: { role: () => 'admin', unlocked: () => true },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DinosaurForm);
    await fixture.whenStable();
  });

  it('does not save until the required fields are filled', async () => {
    const submit = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    await fixture.whenStable();
    expect(create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Common name is required.');
  });
});
