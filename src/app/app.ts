import { Component, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminKeyService } from './admin/admin-key.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly admin = inject(AdminKeyService);
  protected readonly title = signal('Unusual Animals');
  protected readonly copyrightYear = new Date().getFullYear();
  protected readonly mobileMenuOpen = signal(false);
  private readonly mobileMenuToggle = viewChild<ElementRef<HTMLButtonElement>>('mobileMenuToggle');

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(returnFocus = false): void {
    this.mobileMenuOpen.set(false);
    if (returnFocus) this.mobileMenuToggle()?.nativeElement.focus();
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: Event): void {
    if (!this.mobileMenuOpen() || !(event instanceof KeyboardEvent) || event.key !== 'Escape') {
      return;
    }
    event.preventDefault();
    this.closeMobileMenu(true);
  }

  lock(): void {
    this.closeMobileMenu();
    this.admin.lock();
  }
}
