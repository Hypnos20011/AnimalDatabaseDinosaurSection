import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dinosaur } from '../../dinosaur-model/dinosaur.model';
import { apiErrorMessage } from '../../shared/api-error';
import { DinosaurService } from '../../shared/dinosaur.service';
import { photoSource } from '../../shared/photo-source';

@Component({
  selector: 'app-dinosaur-review',
  imports: [RouterLink, DatePipe],
  templateUrl: './dinosaur-review.html',
  styleUrl: './dinosaur-review.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurReview {
  private readonly dinosaursApi = inject(DinosaurService);
  protected readonly rows = signal<Dinosaur[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly rejectingId = signal<number | null>(null);
  protected readonly notes = signal<Record<number, string>>({});
  protected readonly photoSourceFor = photoSource;

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.dinosaursApi.pendingReview().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(
          apiErrorMessage(error, "Couldn't load extinct animals waiting for review."),
        );
      },
    });
  }

  protected approve(id: number): void {
    if (this.busyId() !== null) return;
    this.busyId.set(id);
    this.actionError.set('');
    this.dinosaursApi.approve(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.rows.update((rows) => rows.filter((row) => row.id !== id));
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.actionError.set(apiErrorMessage(error, "Couldn't approve this extinct animal."));
      },
    });
  }

  protected reject(id: number): void {
    if (this.busyId() !== null) return;
    this.busyId.set(id);
    this.actionError.set('');
    this.dinosaursApi.reject(id, this.notes()[id] ?? '').subscribe({
      next: () => {
        this.busyId.set(null);
        this.rejectingId.set(null);
        this.rows.update((rows) => rows.filter((row) => row.id !== id));
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.actionError.set(apiErrorMessage(error, "Couldn't reject this extinct animal."));
      },
    });
  }

  protected setNote(id: number, note: string): void {
    this.notes.update((notes) => ({ ...notes, [id]: note }));
  }
}
