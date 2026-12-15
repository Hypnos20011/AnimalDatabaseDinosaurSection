import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-photo-placeholder',
  templateUrl: './photo-placeholder.html',
  styleUrl: './photo-placeholder.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhotoPlaceholder {}
