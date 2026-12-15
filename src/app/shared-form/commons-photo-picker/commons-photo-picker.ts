import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnChanges,
  OnDestroy,
  output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { Subscription } from 'rxjs';
import type {
  CommonsPhotoCandidate,
  CommonsPhotoCandidatesResponse,
  PhotoSource,
} from '../commons-candidate.model';
import { apiErrorMessage } from '../../shared/api-error';
import { CommonsPhotosService } from '../../shared/commons-photos.service';
import { isRateLimited, rateLimitMessage } from '../../shared/rate-limit';
import { LOW_RESOLUTION_WIDTH, photoKeys } from '../../shared/photo-identity';

@Component({
  selector: 'app-commons-photo-picker',
  standalone: true,
  templateUrl: './commons-photo-picker.html',
  styleUrls: ['./commons-photo-picker.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommonsPhotoPicker implements OnChanges, OnDestroy {
  readonly scientificName = input.required<string>();
  readonly animalId = input<number | null>(null);
  readonly maxImages = input(10);
  readonly existingPhotoCount = input(0);
  readonly existingKeys = input<ReadonlySet<string>>(new Set<string>());
  readonly isOpen = input(false);
  readonly candidatesChosen = output<CommonsPhotoCandidate[]>();
  readonly enlargeRequested = output<{
    candidate: CommonsPhotoCandidate;
    opener: HTMLButtonElement;
  }>();
  readonly escapePressed = output<void>();

  readonly candidates = signal<CommonsPhotoCandidate[]>([]);
  readonly response = signal<CommonsPhotoCandidatesResponse | null>(null);
  readonly loading = signal(false);
  readonly requestError = signal('');
  readonly liveAnnouncement = signal('');
  readonly scientificNameChanged = signal(false);
  readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  readonly resultsExpanded = signal(true);
  readonly source = signal<PhotoSource>('commons');

  private readonly service = inject(CommonsPhotosService);
  private activeRequest: Subscription | null = null;
  private requestVersion = 0;
  private retryCursor: string | null = null;
  private hasCompletedRequest = false;
  private loadedSearchName = signal('');
  private loadedSource = signal<PhotoSource>('commons');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['scientificName'] && this.isOpen()) {
      const currentName = this.scientificName().trim();
      const loadedName = this.loadedSearchName();
      if (loadedName && currentName !== loadedName) {
        this.scientificNameChanged.set(true);
        this.cancelRequest();
      }
    }

    if (changes['existingKeys'] || changes['existingPhotoCount'] || changes['maxImages']) {
      this.reconcileSelection();
    }

    if (changes['isOpen']) {
      if (this.isOpen()) this.openPanel();
      else this.cancelRequest();
    }
  }

  ngOnDestroy(): void {
    this.cancelRequest();
  }

  freeSlots(): number {
    return Math.max(0, this.maxImages() - this.existingPhotoCount());
  }

  toggleResults(): void {
    this.resultsExpanded.update((expanded) => !expanded);
  }

  selectedCount(): number {
    return this.candidates().filter((candidate) => this.isSelected(candidate)).length;
  }

  limitReached(): boolean {
    return this.freeSlots() === 0 || this.selectedCount() >= this.freeSlots();
  }

  isAlreadyAdded(candidate: CommonsPhotoCandidate): boolean {
    const existing = this.existingKeys();
    return Array.from(photoKeys(candidate.url)).some((key) => existing.has(key));
  }

  isSelected(candidate: CommonsPhotoCandidate): boolean {
    return !this.isAlreadyAdded(candidate) && this.selectedIds().has(candidate.url);
  }

  checkboxDisabled(candidate: CommonsPhotoCandidate): boolean {
    return (
      this.isAlreadyAdded(candidate) ||
      (!this.isSelected(candidate) &&
        (this.freeSlots() === 0 || this.selectedCount() >= this.freeSlots()))
    );
  }

  setCandidateSelected(candidate: CommonsPhotoCandidate, selected: boolean): void {
    if (this.isAlreadyAdded(candidate)) return;
    if (selected && (this.freeSlots() === 0 || this.selectedCount() >= this.freeSlots())) {
      return;
    }

    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (selected) next.add(candidate.url);
      else next.delete(candidate.url);
      return next;
    });
  }

  clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  addSelected(): void {
    const chosen = this.candidates()
      .filter((candidate) => this.isSelected(candidate))
      .slice(0, this.freeSlots());
    if (chosen.length === 0) return;
    this.resultsExpanded.set(false);
    this.clearSelection();
    this.candidatesChosen.emit(chosen);
  }

  candidateTitle(candidate: CommonsPhotoCandidate): string {
    return (candidate.title || candidate.fileName).replace(/^File:/i, '').replace(/\.[^/.]+$/, '');
  }

  enlargeCandidate(candidate: CommonsPhotoCandidate, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.enlargeRequested.emit({
      candidate,
      opener: event.currentTarget as HTMLButtonElement,
    });
  }

  sizeWarning(width: number | null | undefined): string | null {
    return width !== null && width !== undefined && width < LOW_RESOLUTION_WIDTH
      ? `Only ${width} px wide`
      : null;
  }

  hiddenText(): string {
    const hidden = this.response()?.hidden;
    const count = (hidden?.licence ?? 0) + (hidden?.notPhoto ?? 0);
    return count > 0
      ? `${count} files were hidden because they are not a free licence or not a photo.`
      : '';
  }

  emptyState(): string | null {
    const page = this.response();
    if (!page || this.loading() || this.requestError()) return null;
    const source = page.source ?? this.loadedSource();
    if (!page.categoryFound && source === 'commons') {
      return `No Commons category found for ${this.loadedSearchName()}. Try another scientific name or paste a link.`;
    }
    if (this.candidates().length === 0 && page.nextCursor === null) {
      const emptyMessage =
        source === 'inaturalist'
          ? 'No usable photos found on iNaturalist.'
          : 'No usable photos in this category.';
      return `${emptyMessage}${this.hiddenText() ? ` ${this.hiddenText()}` : ''}`;
    }
    return null;
  }

  canLoadMore(): boolean {
    const cursor = this.response()?.nextCursor;
    return cursor !== null && cursor !== undefined && !this.requestError();
  }

  isAtEnd(): boolean {
    return (
      !!this.response() &&
      this.response()?.nextCursor === null &&
      this.candidates().length > 0 &&
      !this.loading() &&
      !this.requestError()
    );
  }

  loadMore(): void {
    const cursor = this.response()?.nextCursor;
    if (cursor && !this.loading()) this.loadPage(cursor, true);
  }

  retry(): void {
    if (!this.requestError() || this.loading()) return;
    this.loadPage(this.retryCursor, this.retryCursor !== null);
  }

  searchAgain(): void {
    const name = this.scientificName().trim();
    if (name.length < 3) return;
    this.startSearch(name, this.source());
  }

  setSource(source: string): void {
    if (source === 'commons' || source === 'inaturalist') this.source.set(source);
  }

  sourceName(source: PhotoSource = this.source()): string {
    return source === 'inaturalist' ? 'iNaturalist' : 'Commons';
  }

  resultSource(): PhotoSource {
    return this.response()?.source ?? this.loadedSource();
  }

  onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.escapePressed.emit();
  }

  private openPanel(): void {
    const name = this.scientificName().trim();
    if (name.length < 3) return;
    if (
      name !== this.loadedSearchName() ||
      this.source() !== this.loadedSource() ||
      (!this.hasCompletedRequest && !this.response())
    ) {
      this.startSearch(name, this.source());
    }
  }

  private startSearch(name: string, source: PhotoSource): void {
    this.cancelRequest();
    this.loadedSearchName.set(name);
    this.loadedSource.set(source);
    this.scientificNameChanged.set(false);
    this.response.set(null);
    this.candidates.set([]);
    this.selectedIds.set(new Set());
    this.requestError.set('');
    this.hasCompletedRequest = false;
    this.loadPage(null, false);
  }

  private loadPage(cursor: string | null, append: boolean): void {
    const name = this.loadedSearchName();
    if (!this.isOpen() || name.length < 3) return;

    this.activeRequest?.unsubscribe();
    const requestId = ++this.requestVersion;
    this.retryCursor = cursor;
    this.requestError.set('');
    this.liveAnnouncement.set(
      append
        ? 'Loading more photos...'
        : `Looking for photos on ${this.sourceName(this.loadedSource())}...`,
    );
    this.loading.set(true);
    this.activeRequest = this.service
      .getCandidates(name, cursor, this.animalId(), this.loadedSource())
      .subscribe({
        next: (page) => {
          if (requestId !== this.requestVersion || !this.isOpen()) return;
          const previous = this.response();
          if (append && previous) {
            this.candidates.update((candidates) => [...candidates, ...page.candidates]);
            this.response.set({
              ...page,
              hidden: {
                licence: previous.hidden.licence + page.hidden.licence,
                notPhoto: previous.hidden.notPhoto + page.hidden.notPhoto,
              },
            });
          } else {
            this.candidates.set(page.candidates);
            this.response.set(page);
          }
          const count = this.candidates().length;
          this.liveAnnouncement.set(
            `Loaded ${count} ${count === 1 ? 'photo' : 'photos'}${append ? ' in total' : ''}.`,
          );
          this.hasCompletedRequest = true;
          this.reconcileSelection();
        },
        error: (error: unknown) => {
          if (requestId !== this.requestVersion) return;
          this.loading.set(false);
          this.liveAnnouncement.set('');
          this.hasCompletedRequest = true;
          this.requestError.set(this.errorMessage(error));
        },
        complete: () => {
          if (requestId !== this.requestVersion) return;
          this.loading.set(false);
          this.activeRequest = null;
        },
      });
  }

  private cancelRequest(): void {
    this.requestVersion++;
    this.activeRequest?.unsubscribe();
    this.activeRequest = null;
    this.loading.set(false);
    this.liveAnnouncement.set('');
  }

  private reconcileSelection(): void {
    const selected = this.selectedIds();
    const next = new Set<string>();
    let remaining = this.freeSlots();
    for (const candidate of this.candidates()) {
      if (remaining > 0 && selected.has(candidate.url) && !this.isAlreadyAdded(candidate)) {
        next.add(candidate.url);
        remaining--;
      }
    }
    if (next.size !== selected.size || Array.from(next).some((id) => !selected.has(id))) {
      this.selectedIds.set(next);
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return '';
      if (error.status === 404) return "Photo search isn't available yet.";
      if (isRateLimited(error)) return rateLimitMessage(error, 'photo searches');
    }
    return apiErrorMessage(
      error,
      `${this.loadedSource() === 'inaturalist' ? 'iNaturalist' : 'Wikimedia Commons'} is busy right now. Try again in a minute.`,
    );
  }
}
