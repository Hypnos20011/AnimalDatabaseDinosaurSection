import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { restoreCardRowWheelSnap, scrollCardRowWithWheel } from './card-row-scroll';

@Directive({
  selector: '[appHorizontalWheel]',
  standalone: true,
})
export class HorizontalWheelScroll {
  private readonly element = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const onWheel = (event: WheelEvent) => scrollCardRowWithWheel(this.element, event);
    this.element.addEventListener('wheel', onWheel, { passive: false });
    this.destroyRef.onDestroy(() => {
      this.element.removeEventListener('wheel', onWheel);
      restoreCardRowWheelSnap(this.element);
    });
  }
}
