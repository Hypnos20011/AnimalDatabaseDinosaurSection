import { computed, Injectable, signal } from '@angular/core';

export const EXTINCT_FAVORITES_STORAGE = 'animaldb.extinct.favorites';

export interface ExtinctFavoriteItem {
  id: number;
  commonName: string;
  starredAt: string;
}

@Injectable({ providedIn: 'root' })
export class ExtinctFavoritesService {
  private readonly items = signal<ExtinctFavoriteItem[]>(readStored());
  private readonly ids = computed(() => new Set(this.items().map((item) => item.id)));

  isFavorite(id: number): boolean {
    return this.ids().has(id);
  }

  toggle(id: number, commonName: string): void {
    if (this.isFavorite(id)) {
      this.update(this.items().filter((item) => item.id !== id));
      return;
    }
    this.update([{ id, commonName, starredAt: new Date().toISOString() }, ...this.items()]);
  }

  private update(items: ExtinctFavoriteItem[]): void {
    this.items.set(items);
    try {
      localStorage.setItem(EXTINCT_FAVORITES_STORAGE, JSON.stringify(items));
    } catch {}
  }
}

function readStored(): ExtinctFavoriteItem[] {
  try {
    const raw = localStorage.getItem(EXTINCT_FAVORITES_STORAGE);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ExtinctFavoriteItem =>
        !!item &&
        typeof item === 'object' &&
        typeof item.id === 'number' &&
        typeof item.commonName === 'string' &&
        typeof item.starredAt === 'string',
    );
  } catch {
    return [];
  }
}
