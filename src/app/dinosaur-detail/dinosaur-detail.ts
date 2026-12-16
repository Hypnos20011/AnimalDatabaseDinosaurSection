import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AdminKeyService } from '../admin/admin-key.service';
import { fossilAreaName, titleLabel } from '../dinosaur-model/dinosaur-catalog';
import { Dinosaur, DinosaurImage, FactSource } from '../dinosaur-model/dinosaur.model';
import { ConfirmDialog } from '../shared/confirm-dialog/confirm-dialog';
import { ImageCredit } from '../shared/image-credit/image-credit';
import { PhotoPlaceholder } from '../shared/photo-placeholder/photo-placeholder';
import { apiErrorMessage } from '../shared/api-error';
import { DinosaurService } from '../shared/dinosaur.service';
import { formatLived } from '../shared/lived-label';
import { photoObjectPosition } from '../shared/photo-focus';
import { photoSource } from '../shared/photo-source';
import { splitProfile } from '../shared/profile';
import { shouldShowScientificName } from '../shared/scientific-name';
import { formatMeasurementRange, MeasurementKind } from '../shared/unit-conversion';
import { ExtinctFavoritesService } from './extinct-favorites.service';
import { SimilarExtinctAnimals } from './similar-extinct-animals';

const MEASUREMENT_UNITS = {
  month: { one: 'month', other: 'months' },
  year: { one: 'year', other: 'years' },
};

@Component({
  selector: 'app-dinosaur-detail',
  imports: [
    RouterLink,
    DatePipe,
    ImageCredit,
    PhotoPlaceholder,
    ConfirmDialog,
    SimilarExtinctAnimals,
  ],
  templateUrl: './dinosaur-detail.html',
  styleUrls: ['./dinosaur-detail.css', './dinosaur-detail-text.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurDetail {
  readonly id = input.required<string>();
  protected readonly admin = inject(AdminKeyService);
  private readonly dinosaursApi = inject(DinosaurService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly favorites = inject(ExtinctFavoritesService);
  protected readonly fossilAreaName = fossilAreaName;
  protected readonly titleLabel = titleLabel;
  protected readonly dinosaur = signal<Dinosaur | null>(null);
  protected readonly images = signal<DinosaurImage[]>([]);
  protected readonly galleryIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly imagesLoading = signal(false);
  protected readonly missing = signal(false);
  protected readonly showDetails = signal(false);
  protected readonly confirmOpen = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal('');
  protected readonly failedImageIds = signal<ReadonlySet<number>>(new Set());
  protected readonly favoriteLabel = computed(() => {
    const name = this.displayTitle();
    return this.isFavorite() ? `Remove ${name} from favorites` : `Add ${name} to favorites`;
  });
  protected readonly shareLabel = computed(() => `Share ${this.displayTitle()}`);
  protected readonly printLabel = computed(() => `Print ${this.displayTitle()}`);
  protected readonly shareStatus = signal<'copied' | 'error' | null>(null);
  protected readonly shareMessage = computed(() => {
    const status = this.shareStatus();
    if (status === 'copied') return 'Link copied to clipboard';
    if (status === 'error') return 'Could not share or copy the link';
    return '';
  });
  private shareStatusTimer: ReturnType<typeof setTimeout> | null = null;
  private requestId = 0;

  protected readonly profileParts = computed(() => splitProfile(this.dinosaur()?.profile));
  protected readonly profileText = computed(() => this.profileParts().text);
  protected readonly funFact = computed(() => this.profileParts().funFact);
  protected readonly galleryImages = computed(() =>
    this.images().filter((image) => !this.failedImageIds().has(image.id) && !!image.url?.trim()),
  );
  protected readonly heroImage = computed(
    () => this.galleryImages()[this.galleryIndex()] ?? this.galleryImages()[0] ?? null,
  );
  protected readonly showThumbnail = computed(
    () => !this.imagesLoading() && !this.heroImage() && !!this.dinosaur()?.thumbnailUrl?.trim(),
  );
  protected readonly noPhoto = computed(
    () => !this.loading() && !this.imagesLoading() && !this.heroImage() && !this.showThumbnail(),
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.shareStatusTimer !== null) clearTimeout(this.shareStatusTimer);
    });
    effect(() => {
      const id = Number(this.id());
      this.load(id);
    });
  }

  protected isScientificTitle(): boolean {
    const dinosaur = this.dinosaur();
    if (!dinosaur?.scientificName?.trim()) return false;
    return (
      !dinosaur.commonName?.trim() ||
      !shouldShowScientificName(dinosaur.commonName, dinosaur.scientificName)
    );
  }

  protected displayTitle(): string {
    const dinosaur = this.dinosaur();
    return dinosaur?.commonName?.trim() || dinosaur?.scientificName?.trim() || '';
  }

  protected showScientificName(): boolean {
    const dinosaur = this.dinosaur();
    return (
      !!dinosaur?.commonName?.trim() &&
      shouldShowScientificName(dinosaur.commonName, dinosaur.scientificName)
    );
  }

  protected livedLabel(): string {
    const dinosaur = this.dinosaur();
    if (!dinosaur) return '';
    return formatLived(
      dinosaur.livedMyaMin,
      dinosaur.livedMyaMax,
      dinosaur.unknownFacts?.includes('lived') ?? false,
    );
  }

  protected measurement(min: number | null, max: number | null, kind: MeasurementKind): string {
    return formatMeasurementRange(min, max, kind, MEASUREMENT_UNITS);
  }

  protected isUnknown(fact: string): boolean {
    return this.dinosaur()?.unknownFacts?.includes(fact) ?? false;
  }

  protected showStat(value: string, fact: string): boolean {
    return this.admin.unlocked() || !!value || this.isUnknown(fact);
  }

  protected hasVisibleStats(dinosaur: Dinosaur): boolean {
    return (
      dinosaur.fossilAreas.length > 0 ||
      this.showStat(
        this.measurement(dinosaur.lengthMmMin, dinosaur.lengthMmMax, 'length'),
        'length',
      ) ||
      this.showStat(
        this.measurement(dinosaur.heightMmMin, dinosaur.heightMmMax, 'height'),
        'height',
      ) ||
      this.showStat(
        this.measurement(dinosaur.weightGramsMin, dinosaur.weightGramsMax, 'weight'),
        'weight',
      ) ||
      this.showStat(
        this.measurement(dinosaur.wingspanMmMin, dinosaur.wingspanMmMax, 'wingspan'),
        'wingspan',
      )
    );
  }

  protected sourceLabel(source: FactSource): string {
    return source.label?.trim() || source.citation?.trim() || titleLabel(source.sourceKind);
  }

  protected statText(value: string, fact: string): string {
    if (value) return value;
    if (this.isUnknown(fact)) return 'Unknown';
    return 'Not filled in';
  }

  protected factSource(fact: string): FactSource | null {
    return this.dinosaur()?.factSources?.find((source) => source.fact === fact) ?? null;
  }

  protected photoSourceFor(image: DinosaurImage) {
    return photoSource(image.url, image.media);
  }

  protected thumbnailSource() {
    const dinosaur = this.dinosaur();
    return photoSource(dinosaur?.thumbnailUrl, dinosaur?.thumbnail);
  }

  protected objectPosition(image: DinosaurImage): string {
    return photoObjectPosition(image.focusX, image.focusY, '50% 30%');
  }

  protected thumbnailPosition(): string {
    const dinosaur = this.dinosaur();
    return photoObjectPosition(dinosaur?.thumbnailFocusX, dinosaur?.thumbnailFocusY, '50% 30%');
  }

  protected toggleDetails(): void {
    this.showDetails.update((open) => !open);
  }

  protected showImage(index: number): void {
    const count = this.galleryImages().length;
    if (!count) return;
    this.galleryIndex.set((index + count) % count);
  }

  protected showPreviousImage(): void {
    this.showImage(this.galleryIndex() - 1);
  }

  protected showNextImage(): void {
    this.showImage(this.galleryIndex() + 1);
  }

  protected onGalleryKeydown(event: KeyboardEvent): void {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.target instanceof Element && event.target.matches('input, textarea, select'))
    ) {
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.showPreviousImage();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.showNextImage();
    }
  }

  protected onHeroError(id: number): void {
    this.failedImageIds.update((ids) => new Set(ids).add(id));
  }

  protected onThumbnailError(): void {
    const dinosaur = this.dinosaur();
    if (!dinosaur) return;
    this.dinosaur.set({ ...dinosaur, thumbnailUrl: null, thumbnail: null });
  }

  protected isFavorite(): boolean {
    const dinosaur = this.dinosaur();
    return !!dinosaur && this.favorites.isFavorite(dinosaur.id);
  }

  protected toggleFavorite(): void {
    const dinosaur = this.dinosaur();
    if (dinosaur) this.favorites.toggle(dinosaur.id, this.displayTitle());
  }

  protected async share(): Promise<void> {
    const dinosaur = this.dinosaur();
    if (!dinosaur) return;
    const name = this.displayTitle();
    const url = window.location.href;
    const data: ShareData = {
      title: name,
      text: `Check out the ${name} on Unusual Animals`,
      url,
    };
    if (
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare(data))
    ) {
      try {
        await navigator.share(data);
        this.setShareStatus(null);
        return;
      } catch (error) {
        if ((error as Error | undefined)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      this.setShareStatus('copied');
    } catch {
      this.setShareStatus('error');
    }
  }

  protected print(): void {
    window.print();
  }

  protected canEdit(): boolean {
    return this.admin.unlocked();
  }

  protected canDelete(): boolean {
    const dinosaur = this.dinosaur();
    if (!dinosaur) return false;
    if (this.admin.role() === 'admin') return true;
    return this.admin.role() === 'tester' && dinosaur.status === 'pending';
  }

  protected statusLabel(): string | null {
    const status = this.dinosaur()?.status;
    if (status === 'pending') return 'Pending';
    if (status === 'rejected') return 'Rejected';
    if (status === 'approved') return 'Approved';
    return null;
  }

  protected onDelete(): void {
    this.deleteError.set('');
    this.confirmOpen.set(true);
  }

  protected cancelDelete(): void {
    if (!this.deleting()) this.confirmOpen.set(false);
  }

  protected confirmDelete(): void {
    const dinosaur = this.dinosaur();
    if (!dinosaur || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    this.dinosaursApi.delete(dinosaur.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.router.navigate(['/']);
      },
      error: (error: unknown) => {
        this.deleting.set(false);
        this.deleteError.set(apiErrorMessage(error, 'Could not delete this extinct animal.'));
      },
    });
  }

  protected onClose(): void {
    this.router.navigate(['/']);
  }

  private load(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      this.loading.set(false);
      this.missing.set(true);
      this.dinosaur.set(null);
      return;
    }
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.missing.set(false);
    this.images.set([]);
    this.galleryIndex.set(0);
    this.failedImageIds.set(new Set());
    this.setShareStatus(null);
    this.dinosaursApi.getById(id).subscribe({
      next: (dinosaur) => {
        if (requestId !== this.requestId) return;
        this.dinosaur.set(dinosaur);
        this.loading.set(false);
        this.loadImages(id, requestId);
      },
      error: () => {
        if (requestId !== this.requestId) return;
        this.dinosaur.set(null);
        this.loading.set(false);
        this.missing.set(true);
      },
    });
  }

  private loadImages(id: number, requestId: number): void {
    this.imagesLoading.set(true);
    this.dinosaursApi.getImages(id).subscribe({
      next: (images) => {
        if (requestId !== this.requestId) return;
        this.images.set([...images].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id));
        this.imagesLoading.set(false);
      },
      error: () => {
        if (requestId !== this.requestId) return;
        this.images.set([]);
        this.imagesLoading.set(false);
      },
    });
  }

  private setShareStatus(status: 'copied' | 'error' | null): void {
    if (this.shareStatusTimer !== null) clearTimeout(this.shareStatusTimer);
    this.shareStatus.set(status);
    if (status) {
      this.shareStatusTimer = setTimeout(() => this.shareStatus.set(null), 3000);
    } else {
      this.shareStatusTimer = null;
    }
  }
}
