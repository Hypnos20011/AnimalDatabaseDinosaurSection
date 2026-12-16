import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  Injector,
  input,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, defer, map, of, Subject, switchMap } from 'rxjs';
import { Dinosaur } from '../dinosaur-model/dinosaur.model';
import { DinosaurCard } from '../shared/dinosaur-card/dinosaur-card';
import { HorizontalWheelScroll } from '../shared/horizontal-wheel-scroll.directive';
import { profileCardLine } from '../shared/profile';
import { DinosaurService } from '../shared/dinosaur.service';
import { scrollCardRow } from '../shared/card-row-scroll';
import { similarExtinctAnimals } from './similar-extinct-animals-ranking';

@Component({
  selector: 'app-similar-extinct-animals',
  imports: [DinosaurCard, HorizontalWheelScroll],
  templateUrl: './similar-extinct-animals.html',
  styleUrl: './similar-extinct-animals.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimilarExtinctAnimals implements OnDestroy {
  readonly dinosaur = input.required<Dinosaur>();
  private readonly dinosaursApi = inject(DinosaurService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly row = viewChild<ElementRef<HTMLElement>>('row');
  protected readonly profileCardLine = profileCardLine;
  protected readonly dinosaurs = signal<Dinosaur[]>([]);
  protected readonly hasOverflow = signal(false);
  protected readonly canScrollPrevious = signal(false);
  protected readonly canScrollNext = signal(false);
  private readonly requests = new Subject<Dinosaur>();
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    this.requests
      .pipe(
        switchMap((dinosaur) =>
          defer(() => this.dinosaursApi.getAll()).pipe(
            catchError(() => of([])),
            map((catalog) => similarExtinctAnimals(dinosaur, catalog)),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((dinosaurs) => this.dinosaurs.set(dinosaurs));

    effect(() => {
      const dinosaur = this.dinosaur();
      this.dinosaurs.set([]);
      this.requests.next(dinosaur);
    });

    effect(() => {
      this.dinosaurs();
      afterNextRender(() => this.observeRow(), { injector: this.injector });
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  protected updateScrollState(): void {
    const row = this.row()?.nativeElement;
    if (!row) return;
    const lastPosition = Math.max(0, row.scrollWidth - row.clientWidth);
    this.hasOverflow.set(lastPosition > 1);
    this.canScrollPrevious.set(row.scrollLeft > 1);
    this.canScrollNext.set(row.scrollLeft < lastPosition - 1);
  }

  protected onRowKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const row = this.row()?.nativeElement;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    event.preventDefault();
    scrollCardRow(row, event.key === 'ArrowRight' ? 1 : -1);
  }

  protected scroll(direction: -1 | 1): void {
    const row = this.row()?.nativeElement;
    if (row) scrollCardRow(row, direction);
  }

  private observeRow(): void {
    const row = this.row()?.nativeElement;
    if (!row) return;
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver ??= new ResizeObserver(() => this.updateScrollState());
      this.resizeObserver.disconnect();
      this.resizeObserver.observe(row);
      for (const card of Array.from(row.children)) this.resizeObserver.observe(card);
    }
    this.updateScrollState();
  }
}
