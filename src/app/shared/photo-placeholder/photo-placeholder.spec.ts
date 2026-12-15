import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { PhotoPlaceholder } from './photo-placeholder';

describe('PhotoPlaceholder', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhotoPlaceholder],
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('shows a silhouette and the empty photo sentence', () => {
    const fixture = TestBed.createComponent(PhotoPlaceholder);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('svg')).not.toBeNull();
    expect(element.textContent).toContain('No photo known yet');
  });
});
