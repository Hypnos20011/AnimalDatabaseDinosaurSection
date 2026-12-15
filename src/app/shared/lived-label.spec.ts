import { formatLived } from './lived-label';

describe('formatLived', () => {
  it('writes the range the way the detail page says it', () => {
    expect(formatLived(68, 66)).toBe('lived 68 to 66 million years ago');
    expect(formatLived(66, 66)).toBe('lived 66 million years ago');
    expect(formatLived(201.3, null)).toBe('lived from 201.3 million years ago');
    expect(formatLived(null, 66)).toBe('lived until 66 million years ago');
  });

  it('says the age is unknown when that fact is marked unknown', () => {
    expect(formatLived(null, null, true)).toBe('Lived unknown');
    expect(formatLived(null, null)).toBe('');
  });
});
