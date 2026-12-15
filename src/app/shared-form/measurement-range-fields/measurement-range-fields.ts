import { Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

export interface MeasurementRangeUnitOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-measurement-range-fields',
  imports: [ReactiveFormsModule],
  templateUrl: './measurement-range-fields.html',
  styleUrl: './measurement-range-fields.css',
})
export class MeasurementRangeFields {
  readonly minControl = input.required<FormControl>();
  readonly maxControl = input.required<FormControl>();
  readonly unitControl = input<FormControl | null>(null);
  readonly unitOptions = input<readonly MeasurementRangeUnitOption[]>([]);
  readonly minLabel = input.required<string>();
  readonly maxLabel = input.required<string>();
  readonly unitLabel = input('');
  readonly minInvalid = input(false);
  readonly maxInvalid = input(false);
  readonly minControlName = input<string | null>(null);
  readonly maxControlName = input<string | null>(null);
  readonly unitControlName = input<string | null>(null);

  readonly minimumInput = output<Event>();
  readonly maximumInput = output<Event>();
  readonly minimumBlur = output<void>();
  readonly maximumBlur = output<void>();
  readonly unitChanged = output<void>();
}