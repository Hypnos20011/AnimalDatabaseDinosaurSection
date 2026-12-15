import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { MeasurementRangeFields } from './measurement-range-fields';

afterEach(() => TestBed.resetTestingModule());

describe('MeasurementRangeFields', () => {
  it('connects min, max and unit inputs to their controls and emits control events', () => {
    TestBed.configureTestingModule({ imports: [MeasurementRangeFields] });
    const minControl = new FormControl('1');
    const maxControl = new FormControl('4');
    const unitControl = new FormControl('m');
    const fixture = TestBed.createComponent(MeasurementRangeFields);
    fixture.componentRef.setInput('minControl', minControl);
    fixture.componentRef.setInput('maxControl', maxControl);
    fixture.componentRef.setInput('unitControl', unitControl);
    fixture.componentRef.setInput('unitOptions', [
      { value: 'm', label: 'm' },
      { value: 'cm', label: 'cm' },
    ]);
    fixture.componentRef.setInput('minLabel', 'Length minimum');
    fixture.componentRef.setInput('maxLabel', 'Length maximum');
    fixture.componentRef.setInput('unitLabel', 'Length unit');
    fixture.componentRef.setInput('minControlName', 'lengthMin');
    fixture.componentRef.setInput('maxControlName', 'lengthMax');
    fixture.componentRef.setInput('unitControlName', 'lengthUnit');
    let inputEvents = 0;
    let blurEvents = 0;
    let unitEvents = 0;
    fixture.componentInstance.minimumInput.subscribe(() => inputEvents++);
    fixture.componentInstance.minimumBlur.subscribe(() => blurEvents++);
    fixture.componentInstance.unitChanged.subscribe(() => unitEvents++);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const inputs = element.querySelectorAll('input');
    expect(inputs[0].getAttribute('aria-label')).toBe('Length minimum');
    expect(inputs[0].getAttribute('data-control-name')).toBe('lengthMin');
    expect(inputs[0].value).toBe('1');
    expect(inputs[1].value).toBe('4');
    expect(element.querySelector('select')?.getAttribute('aria-label')).toBe('Length unit');

    inputs[0].value = '2';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[0].dispatchEvent(new Event('blur'));
    const select = element.querySelector('select') as HTMLSelectElement;
    select.value = 'cm';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(minControl.value).toBe('2');
    expect(unitControl.value).toBe('cm');
    expect(inputEvents).toBe(1);
    expect(blurEvents).toBe(1);
    expect(unitEvents).toBe(1);
  });

  it('supports controls without units and exposes invalid state accessibly', () => {
    TestBed.configureTestingModule({ imports: [MeasurementRangeFields] });
    const fixture = TestBed.createComponent(MeasurementRangeFields);
    fixture.componentRef.setInput('minControl', new FormControl('66'));
    fixture.componentRef.setInput('maxControl', new FormControl('83'));
    fixture.componentRef.setInput('minLabel', 'Lived minimum');
    fixture.componentRef.setInput('maxLabel', 'Lived maximum');
    fixture.componentRef.setInput('minInvalid', true);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('input')).toHaveLength(2);
    expect(element.querySelector('select')).toBeNull();
    expect(element.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });
});