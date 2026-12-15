import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { sampleDinosaur } from '../../testing/sample-dinosaur';
import { DinosaurService } from '../../shared/dinosaur.service';
import { DinosaurReview } from './dinosaur-review';

describe('DinosaurReview', () => {
  let fixture: ComponentFixture<DinosaurReview>;
  const approve = vi.fn(() => of(undefined));

  beforeEach(async () => {
    approve.mockClear();
    await TestBed.configureTestingModule({
      imports: [DinosaurReview],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: DinosaurService,
          useValue: {
            pendingReview: () =>
              of([sampleDinosaur({ id: 5, status: 'pending', submittedBy: 'sam' })]),
            approve,
            reject: vi.fn(() => of(undefined)),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DinosaurReview);
    await fixture.whenStable();
  });

  it('lists a pending dinosaur and approves it', async () => {
    expect(fixture.nativeElement.textContent).toContain('Tyrannosaurus rex');
    expect(fixture.nativeElement.textContent).toContain('sam');
    const button = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      item.textContent?.includes('Approve'),
    ) as HTMLButtonElement;
    button.click();
    await fixture.whenStable();
    expect(approve).toHaveBeenCalledWith(5);
  });
});
