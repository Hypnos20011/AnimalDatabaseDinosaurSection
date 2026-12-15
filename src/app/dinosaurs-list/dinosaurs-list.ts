import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catalogValue,
  DIETS,
  GROUPS,
  PERIODS,
  titleLabel,
} from '../dinosaur-model/dinosaur-catalog';
import { Dinosaur } from '../dinosaur-model/dinosaur.model';
import { formatCount } from '../shared/plural';
import { DinosaurCard } from '../shared/dinosaur-card/dinosaur-card';
import { DinosaurService } from '../shared/dinosaur.service';
import { DinosaurFiltersDialog } from './dinosaur-filters-dialog';
import { DinosaurListState, DinosaurSort } from './dinosaur-list-state';

@Component({
  selector: 'app-dinosaurs-list',
  imports: [DinosaurCard, DinosaurFiltersDialog],
  templateUrl: './dinosaurs-list.html',
  styleUrl: './dinosaurs-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaursList {
  private readonly dinosaursApi = inject(DinosaurService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly state = inject(DinosaurListState);
  protected readonly titleLabel = titleLabel;
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly filtersOpen = signal(false);
  protected readonly dinosaurs = signal<Dinosaur[]>([]);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  private requestId = 0;

  protected readonly filteredDinosaurs = computed(() => {
    const query = normalize(this.state.query());
    return this.dinosaurs().filter((dinosaur) => !query || haystack(dinosaur).includes(query));
  });

  protected readonly activeFilterCount = computed(
    () =>
      (this.state.period() ? 1 : 0) + (this.state.diet() ? 1 : 0) + (this.state.group() ? 1 : 0),
  );

  protected readonly sortedDinosaurs = computed(() =>
    sortDinosaurs(this.filteredDinosaurs(), this.state.sortBy(), this.state.query()),
  );
  protected readonly sortOptions: { value: DinosaurSort; label: string }[] = [
    { value: 'relevance', label: 'Best match' },
    { value: 'name-asc', label: 'Name (A to Z)' },
    { value: 'name-desc', label: 'Name (Z to A)' },
    { value: 'length-desc', label: 'Longest first' },
    { value: 'length-asc', label: 'Shortest first' },
    { value: 'weight-desc', label: 'Heaviest first' },
    { value: 'weight-asc', label: 'Lightest first' },
    { value: 'newest', label: 'Newest first' },
  ];
  protected readonly countText = computed(() =>
    formatCount(this.filteredDinosaurs().length, {
      one: 'extinct animal',
      other: 'extinct animals',
    }),
  );

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    const period = catalogValue(PERIODS, params.get('period'));
    const diet = catalogValue(DIETS, params.get('diet'));
    const group = catalogValue(GROUPS, params.get('group'));
    if (period) this.state.period.set(period);
    if (diet) this.state.diet.set(diet);
    if (group) this.state.group.set(group);
    const query = params.get('q');
    if (query) this.state.query.set(query);

    effect(() => {
      const period = this.state.period();
      const diet = this.state.diet();
      const group = this.state.group();
      const query = this.state.query().trim();
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { period, diet, group, q: query || null },
        replaceUrl: true,
      });
    });

    effect(() => {
      this.load(this.state.period(), this.state.diet(), this.state.group());
    });
  }

  protected openFilters(): void {
    this.filtersOpen.set(true);
  }

  protected closeFilters(): void {
    this.filtersOpen.set(false);
  }

  protected clearAll(): void {
    this.state.clearFilters();
  }

  protected removePeriod(): void {
    this.state.period.set(null);
  }

  protected removeDiet(): void {
    this.state.diet.set(null);
  }

  protected removeGroup(): void {
    this.state.group.set(null);
  }

  protected onQuery(value: string): void {
    this.state.query.set(value);
  }

  protected onSortChange(value: string): void {
    this.state.sortBy.set(value as DinosaurSort);
  }

  protected retry(): void {
    this.load(this.state.period(), this.state.diet(), this.state.group());
  }

  protected cardLine(dinosaur: Dinosaur): string {
    return [titleLabel(dinosaur.group), titleLabel(dinosaur.diet)].filter(Boolean).join(' · ');
  }

  protected reviewLabel(dinosaur: Dinosaur): string | null {
    if (dinosaur.status === 'pending') return 'Pending';
    if (dinosaur.status === 'rejected') return 'Rejected';
    return null;
  }

  private load(period: string | null, diet: string | null, group: string | null): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(false);
    this.dinosaursApi.getAll({ period, diet, group }).subscribe({
      next: (dinosaurs) => {
        if (requestId !== this.requestId) return;
        this.dinosaurs.set(dinosaurs);
        this.loading.set(false);
      },
      error: () => {
        if (requestId !== this.requestId) return;
        this.dinosaurs.set([]);
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }
}

function sortDinosaurs(dinosaurs: Dinosaur[], sort: DinosaurSort, query: string): Dinosaur[] {
  const rows = [...dinosaurs];
  const byName = (a: Dinosaur, b: Dinosaur) => a.commonName.localeCompare(b.commonName, 'en');
  const measurement = (dinosaur: Dinosaur, kind: 'length' | 'weight'): number | null => {
    const max = kind === 'length' ? dinosaur.lengthMmMax : dinosaur.weightGramsMax;
    const min = kind === 'length' ? dinosaur.lengthMmMin : dinosaur.weightGramsMin;
    return max ?? min;
  };
  const byMeasure =
    (kind: 'length' | 'weight', descending: boolean) => (a: Dinosaur, b: Dinosaur) => {
      const av = measurement(a, kind);
      const bv = measurement(b, kind);
      if (av === null && bv === null) return byName(a, b);
      if (av === null) return 1;
      if (bv === null) return -1;
      const diff = descending ? bv - av : av - bv;
      return diff || byName(a, b);
    };
  if (sort === 'name-desc') rows.sort((a, b) => byName(b, a));
  else if (sort === 'length-desc') rows.sort(byMeasure('length', true));
  else if (sort === 'length-asc') rows.sort(byMeasure('length', false));
  else if (sort === 'weight-desc') rows.sort(byMeasure('weight', true));
  else if (sort === 'weight-asc') rows.sort(byMeasure('weight', false));
  else if (sort === 'newest') rows.sort((a, b) => b.id - a.id || byName(a, b));
  else if (sort === 'relevance' && normalize(query)) {
    const needle = normalize(query);
    const rank = (dinosaur: Dinosaur) => {
      const name = normalize(`${dinosaur.commonName} ${dinosaur.scientificName ?? ''}`);
      return name.includes(needle) ? 0 : 1;
    };
    rows.sort((a, b) => rank(a) - rank(b) || byName(a, b));
  } else rows.sort(byName);
  return rows;
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase('en').replace(/\s+/g, ' ');
}

function haystack(dinosaur: Dinosaur): string {
  return [
    dinosaur.commonName,
    dinosaur.scientificName,
    dinosaur.period,
    dinosaur.diet,
    dinosaur.fossilRegion,
  ]
    .filter((part): part is string => !!part?.trim())
    .join(' ')
    .toLocaleLowerCase('en')
    .replace(/\s+/g, ' ');
}
