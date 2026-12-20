const pendingProgress = (elapsed) => Math.min(94, Math.floor(94 * (1 - Math.exp(-Math.max(0, elapsed) / 1200))));

// Startup stages, not a byte-download estimate; 100 is reserved for ready or fallback.
export function getLoadingProgress(elapsed, readyAt = null) {
  if (readyAt === null || elapsed < readyAt) return pendingProgress(elapsed);
  const start = pendingProgress(readyAt);
  return Math.min(100, Math.floor(start + (100 - start) * Math.min(1, (elapsed - readyAt) / 400)));
}
