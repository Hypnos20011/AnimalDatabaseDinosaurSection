import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminKeyService } from './admin-key.service';
import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-admin-unlock',
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-unlock.html',
  styleUrl: './admin-unlock.css',
})
export class AdminUnlock {
  readonly returnUrl = input<string>();
  readonly key = signal('');
  readonly checking = signal(false);
  readonly error = signal('');
  protected readonly admin = inject(AdminKeyService);
  private readonly router = inject(Router);

  unlock(): void {
    const key = this.key().trim();
    if (!key || this.checking()) return;
    this.checking.set(true);
    this.error.set('');
    this.admin.verify(key).subscribe({
      next: (role) => {
        this.checking.set(false);
        if (!role) {
          this.error.set("That key doesn't match. Check it and try again.");
          return;
        }
        this.admin.set(key, role);
        this.key.set('');
        this.router.navigateByUrl(this.safeReturnUrl());
      },
      error: (error: unknown) => {
        this.checking.set(false);
        this.error.set(
          apiErrorMessage(
            error,
            "Couldn't reach the server to check the key. Try again in a moment.",
          ),
        );
      },
    });
  }

  lock(): void {
    this.admin.lock();
  }

  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/admin')
      ? url
      : '/';
  }
}
