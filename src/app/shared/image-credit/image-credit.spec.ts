import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ImageCredit } from './image-credit';

describe('ImageCredit', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ImageCredit],
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('links the photographer and the licence', () => {
    const fixture = TestBed.createComponent(ImageCredit);
    fixture.componentRef.setInput('attribution', 'Ada Lovelace');
    fixture.componentRef.setInput('sourcePageUrl', 'https://example.com/photo');
    fixture.componentRef.setInput('licenseName', 'CC BY 4.0');
    fixture.componentRef.setInput('licenseUrl', 'https://creativecommons.org/licenses/by/4.0/');
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Credit:');
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('CC BY 4.0');
    const links = fixture.nativeElement.querySelectorAll('a');
    expect(links[0].getAttribute('href')).toBe('https://example.com/photo');
    expect(links[1].getAttribute('href')).toBe('https://creativecommons.org/licenses/by/4.0/');
  });
});
