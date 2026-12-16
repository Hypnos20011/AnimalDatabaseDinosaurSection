import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AdminKeyService } from './admin/admin-key.service';
import { ExtinctAccessService } from './admin/extinct-access.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly admin = inject(AdminKeyService);
  protected readonly extinctAccess = inject(ExtinctAccessService);
  protected readonly sectionAllowed = computed(
    () => this.extinctAccess.ready() && this.extinctAccess.allowed(),
  );
  protected readonly title = signal('Unusual Animals');
  protected readonly copyrightYear = new Date().getFullYear();
  protected readonly mobileMenuOpen = signal(false);
  private readonly mobileMenuToggle = viewChild<ElementRef<HTMLButtonElement>>('mobileMenuToggle');
  private readonly router = inject(Router);
  private readonly routeUrl = signal(this.router.url);
  protected readonly isAdminUnlockPage = computed(() =>
    this.routeUrl().split(/[?#]/, 1)[0].endsWith('/admin'),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => this.routeUrl.set(event.urlAfterRedirects));
  }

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
    const returnUrl = this.router.url;
    this.closeMobileMenu();
    this.admin.lock();
    if (returnUrl.startsWith('/admin')) return;
    this.extinctAccess.waitForAccess().subscribe(() => {
      if (!this.extinctAccess.allowed()) {
        this.router.navigate(['/admin'], { queryParams: { returnUrl } });
      }
    });
  }
}
