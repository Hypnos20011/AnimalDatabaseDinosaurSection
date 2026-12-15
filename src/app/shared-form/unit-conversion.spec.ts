import { describe, expect, it } from 'vitest';
import {
  chooseDisplayUnit,
  convertUnit,
  formatMeasurementRange,
  fromCanonical,
  maxInUnit,
  toCanonical,
} from './unit-conversion';

const units = {
  month: { one: 'month', other: 'months' },
  year: { one: 'year', other: 'years' },
};

describe('unit conversion', () => {
  it('converts and rounds canonical values without losing tiny weights', () => {
    expect(toCanonical(0.002, 'weight', 'kg')).toBe(2);
    expect(toCanonical(2, 'weight', 'g')).toBe(2);
    expect(fromCanonical(2, 'weight', 'kg')).toBe(0.002);
    expect(convertUnit(2, 'weight', 'g', 'kg')).toBe(0.002);
    expect(convertUnit(0.002, 'weight', 'kg', 'g')).toBe(2);
    expect(convertUnit(1.001, 'weight', 'kg', 'g')).toBe(1001);
    expect(toCanonical(225.005, 'wingspan', 'cm')).toBe(2250.05);
    expect(toCanonical(2.5, 'wingspan', 'm')).toBe(2500);
    expect(toCanonical(30, 'legSpan', 'cm')).toBe(300);
    expect(convertUnit(30, 'legSpan', 'cm', 'mm')).toBe(300);
    expect(convertUnit(300, 'legSpan', 'mm', 'cm')).toBe(30);
    expect(fromCanonical(2870, 'wingspan', 'cm')).toBe(287);
    expect(toCanonical(9999999.99, 'wingspan', 'mm')).toBe(9999999.99);
    expect(maxInUnit('wingspan', 'mm')).toBe(9999999.99);
    expect(maxInUnit('wingspan', 'cm')).toBe(999999.999);
    expect(maxInUnit('legSpan', 'mm')).toBe(9999999.99);
    expect(maxInUnit('legSpan', 'cm')).toBe(999999.999);
  });

  it('rounds each canonical measurement away from zero at the required precision', () => {
    expect(toCanonical(1.005, 'length', 'mm')).toBe(1.01);
    expect(toCanonical(0.0005, 'weight', 'g')).toBe(0.001);
    expect(toCanonical(0.05, 'lifespan', 'month')).toBe(0.1);
    expect(toCanonical(-1.005, 'length', 'mm')).toBe(-1.01);
    expect(toCanonical(1.5, 'lifespan', 'year')).toBe(18);
    expect(toCanonical(2.5, 'length', 'm')).toBe(2500);
    expect(toCanonical(2, 'height', 'cm')).toBe(20);
  });

  it('chooses a unit from the largest present canonical value', () => {
    expect(chooseDisplayUnit('length', 4, 2500)).toBe('m');
    expect(chooseDisplayUnit('wingspan', 4, 2500)).toBe('m');
    expect(chooseDisplayUnit('wingspan', 4, 500)).toBe('cm');
    expect(chooseDisplayUnit('wingspan', 4, 9.99)).toBe('mm');
    expect(chooseDisplayUnit('legSpan', 8, 8)).toBe('mm');
    expect(chooseDisplayUnit('legSpan', 1200, 1200)).toBe('m');
    expect(chooseDisplayUnit('weight', 2, 1000)).toBe('kg');
    expect(chooseDisplayUnit('lifespan', 18, null)).toBe('month');
    expect(chooseDisplayUnit('lifespan', 24, null)).toBe('year');
    expect(chooseDisplayUnit('lifespan', null, 50.4)).toBe('year');
    expect(chooseDisplayUnit('lifespan', null, 32.4)).toBe('year');
    expect(chooseDisplayUnit('lifespan', null, 201.6)).toBe('year');
    expect(chooseDisplayUnit('lifespan', null, 429.6)).toBe('year');
    expect(chooseDisplayUnit('lifespan', 25, null)).toBe('month');
    expect(chooseDisplayUnit('lifespan', 24, 25)).toBe('month');
    expect(chooseDisplayUnit('lifespan', 24, 30)).toBe('year');
    expect(chooseDisplayUnit('lifespan', 25, 30)).toBe('month');
    expect(chooseDisplayUnit('lifespan', 25, 50.4)).toBe('month');
    expect(chooseDisplayUnit('lifespan', 24, 50.4)).toBe('year');
    expect(chooseDisplayUnit('lifespan', 1.7, null)).toBe('month');
  });

  it('formats canonical ranges in readable selected units', () => {
    expect(formatMeasurementRange(2, 2, 'weight', units)).toBe('2 g');
    expect(formatMeasurementRange(136000000, 136000000, 'weight', units)).toBe('136,000 kg');
    expect(formatMeasurementRange(4, 4, 'length', units)).toBe('4 mm');
    expect(formatMeasurementRange(2250, 2870, 'wingspan', units)).toBe('2.25–2.87 m');
    expect(formatMeasurementRange(300, 300, 'legSpan', units)).toBe('30 cm');
    expect(formatMeasurementRange(8, 8, 'legSpan', units)).toBe('8 mm');
    expect(formatMeasurementRange(1200, 1200, 'legSpan', units)).toBe('1.2 m');
    expect(formatMeasurementRange(2500, 2500, 'length', units)).toBe('2.5 m');
    expect(formatMeasurementRange(18, 18, 'lifespan', units)).toBe('18 months');
    expect(formatMeasurementRange(25, 25, 'lifespan', units)).toBe('25 months');
    expect(formatMeasurementRange(30, 30, 'lifespan', units)).toBe('2.5 years');
    expect(formatMeasurementRange(24, 24, 'lifespan', units)).toBe('2 years');
    expect(formatMeasurementRange(1560, 1560, 'lifespan', units)).toBe('130 years');
    expect(formatMeasurementRange(null, 50.4, 'lifespan', units)).toBe('up to 4.2 years');
    expect(formatMeasurementRange(32.4, 32.4, 'lifespan', units)).toBe('2.7 years');
    expect(formatMeasurementRange(201.6, 201.6, 'lifespan', units)).toBe('16.8 years');
  });

  it('limits displayed measurements to two decimals without rounding non-zero values to zero', () => {
    expect(formatMeasurementRange(1794, 2107, 'weight', units)).toBe('1.79–2.11 kg');
    expect(formatMeasurementRange(1234.5, 1234.5, 'length', units)).toBe('1.23 m');
    expect(formatMeasurementRange(0.002, 0.002, 'weight', units)).toBe('0.002 g');
  });

  it('formats English singular, plural and open ranges without losing canonical precision', () => {
    expect(formatMeasurementRange(1, 1, 'lifespan', units)).toBe('1 month');
    expect(formatMeasurementRange(18, 18, 'lifespan', units)).toBe('18 months');
    expect(formatMeasurementRange(null, 50.4, 'lifespan', units)).toBe('up to 4.2 years');
    expect(formatMeasurementRange(25, null, 'lifespan', units)).toBe('at least 25 months');
    expect(formatMeasurementRange(null, 2500, 'length', units)).toBe('up to 2.5 m');
    expect(formatMeasurementRange(1000.001, 1000.001, 'weight', units)).toBe('1 kg');
    expect(formatMeasurementRange(null, null, 'length', units)).toBe('');
  });
});
