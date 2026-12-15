export function imageDragAutoScrollDelta(
  clientY: number,
  viewportHeight: number,
  edgePx = 88,
  maxSpeed = 16,
): number {
  if (viewportHeight <= 0 || edgePx <= 0 || maxSpeed <= 0) return 0;

  const edge = Math.min(edgePx, viewportHeight / 3);
  if (clientY < edge) {
    return -maxSpeed * Math.max(0, Math.min(1, (edge - clientY) / edge));
  }

  const bottomEdge = viewportHeight - edge;
  if (clientY > bottomEdge) {
    return maxSpeed * Math.max(0, Math.min(1, (clientY - bottomEdge) / edge));
  }

  return 0;
}
