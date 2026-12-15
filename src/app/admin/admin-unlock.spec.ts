import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminKeyService } from './admin-key.service';
import { AdminUnlock } from './admin-unlock';

describe('AdminUnlock', () => {
  let fixture: ComponentFixture<AdminUnlock>;
  const verify = vi.fn(() => of(null));
  const set = vi.fn();

  beforeEach(async () => {
    verify.mockClear();
    await TestBed.configureTestingModule({
      imports: [AdminUnlock],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        {
          provide: AdminKeyService,
          useValue: {
            role: () => 'none',
            unlocked: () => false,
            verify,
            set,
            lock: vi.fn(),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminUnlock);
    await fixture.whenStable();
  });

  it('shows an error when the key is rejected', async () => {
    const input = fixture.nativeElement.querySelector('#admin-key') as HTMLInputElement;
    input.value = 'nope';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.key.set('nope');
    fixture.detectChanges();
    const submit = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    await fixture.whenStable();
    expect(verify).toHaveBeenCalledWith('nope');
    expect(fixture.nativeElement.textContent).toContain("That key doesn't match");
    expect(set).not.toHaveBeenCalled();
  });
});
