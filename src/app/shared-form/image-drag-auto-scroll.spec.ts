import { imageDragAutoScrollDelta } from './image-drag-auto-scroll';

describe('imageDragAutoScrollDelta', () => {
  it('returns zero away from the viewport edges', () => {
    expect(imageDragAutoScrollDelta(300, 600)).toBe(0);
    expect(imageDragAutoScrollDelta(88, 600)).toBe(0);
    expect(imageDragAutoScrollDelta(512, 600)).toBe(0);
  });

  it('increases upward speed as the pointer approaches the top edge', () => {
    expect(imageDragAutoScrollDelta(66, 600)).toBe(-4);
    expect(imageDragAutoScrollDelta(44, 600)).toBe(-8);
    expect(imageDragAutoScrollDelta(0, 600)).toBe(-16);
  });

  it('increases downward speed as the pointer approaches the bottom edge', () => {
    expect(imageDragAutoScrollDelta(534, 600)).toBe(4);
    expect(imageDragAutoScrollDelta(556, 600)).toBe(8);
    expect(imageDragAutoScrollDelta(600, 600)).toBe(16);
  });

  it('clamps the edge zone for short viewports and has stable defaults', () => {
    expect(imageDragAutoScrollDelta(0, 120)).toBe(-16);
    expect(imageDragAutoScrollDelta(20, 120)).toBe(-8);
    expect(imageDragAutoScrollDelta(40, 120)).toBe(0);
    expect(imageDragAutoScrollDelta(0, 0)).toBe(0);
  });
});
