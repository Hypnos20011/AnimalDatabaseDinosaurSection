import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PhotoMedia, photoSource } from '../photo-source';
import { photoObjectPosition } from '../photo-focus';
import { shouldShowScientificName } from '../scientific-name';
import { PhotoPlaceholder } from '../photo-placeholder/photo-placeholder';

export interface DinosaurCardModel {
  id: number;
  commonName: string;
  scientificName?: string | null;
  thumbnailUrl: string | null;
  thumbnail?: PhotoMedia | null;
  thumbnailFocusX?: number | null;
  thumbnailFocusY?: number | null;
}

@Component({
  selector: 'app-dinosaur-card',
  imports: [RouterLink, PhotoPlaceholder],
  templateUrl: './dinosaur-card.html',
  styleUrl: './dinosaur-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurCard {
  readonly dinosaur = input.required<DinosaurCardModel>();
  readonly line = input('');
  readonly badge = input<string | null>(null);
  readonly priority = input(false);

  protected readonly failedUrl = signal<string | null>(null);
  protected readonly imageSource = computed(() => {
    const dinosaur = this.dinosaur();
    return photoSource(dinosaur.thumbnailUrl, dinosaur.thumbnail);
  });
  protected readonly showImage = computed(() => {
    const source = this.imageSource();
    const url = this.dinosaur().thumbnailUrl?.trim() ?? '';
    return !!source && this.failedUrl() !== url;
  });
  protected readonly displaySubtitle = computed(() => {
    const scientificName = this.dinosaur().scientificName;
    return shouldShowScientificName(this.dinosaur().commonName, scientificName)
      ? scientificName
      : null;
  });

  protected imageObjectPosition(): string {
    const dinosaur = this.dinosaur();
    return photoObjectPosition(dinosaur.thumbnailFocusX, dinosaur.thumbnailFocusY, '50% 30%');
  }

  protected cardNameClass(): string {
    const scientificName = this.dinosaur().scientificName?.trim();
    const scientificTitle =
      !!scientificName && !shouldShowScientificName(this.dinosaur().commonName, scientificName);
    return scientificTitle ? 'card-name is-scientific-title' : 'card-name';
  }

  protected onImageError(): void {
    const url = this.dinosaur().thumbnailUrl?.trim() ?? '';
    if (url) this.failedUrl.set(url);
  }
}
