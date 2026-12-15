import { Injectable, signal } from '@angular/core';

export type DinosaurSort =
  | 'relevance'
  | 'name-asc'
  | 'name-desc'
  | 'length-desc'
  | 'length-asc'
  | 'weight-desc'
  | 'weight-asc'
  | 'newest';

@Injectable({ providedIn: 'root' })
export class DinosaurListState {
  readonly period = signal<string | null>(null);
  readonly diet = signal<string | null>(null);
  readonly group = signal<string | null>(null);
  readonly query = signal('');
  readonly sortBy = signal<DinosaurSort>('relevance');

  clearFilters(): void {
    this.period.set(null);
    this.diet.set(null);
    this.group.set(null);
    this.query.set('');
  }
}
