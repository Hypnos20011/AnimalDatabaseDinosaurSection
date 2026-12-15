import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-image-credit',
  templateUrl: './image-credit.html',
  styleUrl: './image-credit.css',
})
export class ImageCredit {
  attribution = input<string | null>(null);
  sourcePageUrl = input<string | null>(null);
  licenseName = input<string | null>(null);
  licenseUrl = input<string | null>(null);

  protected artist = computed(() => this.attribution()?.trim() ?? '');
  protected sourcePage = computed(() => this.sourcePageUrl()?.trim() ?? '');
  protected license = computed(() => this.licenseName()?.trim() ?? '');
  protected licenseLink = computed(() => this.licenseUrl()?.trim() ?? '');
  protected hasCredit = computed(() => !!this.artist() || !!this.license());
}
