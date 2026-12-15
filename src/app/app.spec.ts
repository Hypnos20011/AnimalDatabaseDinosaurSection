import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('uses the Unusual Animals header and links home and the dinosaur list', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Unusual Animals');
    expect(element.querySelector('.brand')?.getAttribute('href')).toBe('/');
    expect(element.querySelector('.footer-links a')?.getAttribute('href')).toBe('/');
    expect(element.textContent).toContain('Extinct animals');
    expect(element.textContent).toContain('Wikimedia Commons');
  });
});
