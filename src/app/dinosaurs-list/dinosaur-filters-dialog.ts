import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  viewChild,
} from '@angular/core';
import { DIETS, GROUPS, PERIODS, titleLabel } from '../dinosaur-model/dinosaur-catalog';
import { formatCount } from '../shared/plural';
import { DinosaurListState } from './dinosaur-list-state';

@Component({
  selector: 'app-dinosaur-filters-dialog',
  templateUrl: './dinosaur-filters-dialog.html',
  styleUrl: './dinosaur-filters-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DinosaurFiltersDialog {
  readonly resultCount = input.required<number>();
  readonly close = output<void>();
  protected readonly state = inject(DinosaurListState);
  protected readonly periods = PERIODS;
  protected readonly diets = DIETS;
  protected readonly groups = GROUPS;
  protected readonly titleLabel = titleLabel;
  protected readonly showLabel = computed(
    () =>
      `Show ${formatCount(this.resultCount(), { one: 'extinct animal', other: 'extinct animals' })}`,
  );
  private readonly injector = inject(Injector);
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');

  constructor() {
    afterNextRender(() => this.closeButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected isPeriodActive(value: string): boolean {
    return this.state.period() === value;
  }

  protected togglePeriod(value: string): void {
    this.state.period.set(this.state.period() === value ? null : value);
  }

  protected isDietActive(value: string): boolean {
    return this.state.diet() === value;
  }

  protected toggleDiet(value: string): void {
    this.state.diet.set(this.state.diet() === value ? null : value);
  }

  protected isGroupActive(value: string): boolean {
    return this.state.group() === value;
  }

  protected toggleGroup(value: string): void {
    this.state.group.set(this.state.group() === value ? null : value);
  }

  protected clearAll(): void {
    this.state.clearFilters();
    this.close.emit();
  }

  protected onDialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close.emit();
      return;
    }
    if (event.key !== 'Tab') return;
    const dialog = event.currentTarget as HTMLElement;
    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ),
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
