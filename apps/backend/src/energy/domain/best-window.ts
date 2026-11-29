import {
  cleanPercentageOf,
  type GenerationInterval,
  INTERVALS_PER_HOUR,
} from './generation-interval';

export interface WindowResult {
  start: Date;
  end: Date;
  cleanPercentage: number;
  windowsEvaluated: number;
}

/** Ignores floating-point noise of the running sum, so equal windows resolve to the earliest. */
const EPSILON = 1e-9;

/**
 * Sliding window over intervals sorted by time, O(n). A gap in the data restarts the window,
 * so a result never spans a period without a forecast. Returns null when no window fits.
 */
export function findBestWindow(
  intervals: GenerationInterval[],
  durationHours: number,
): WindowResult | null {
  const size = durationHours * INTERVALS_PER_HOUR;
  let runStart = 0;
  let sum = 0;
  let windowsEvaluated = 0;
  let best: { start: Date; end: Date; sum: number } | null = null;

  for (const [index, interval] of intervals.entries()) {
    const previous = intervals[index - 1];
    if (previous && previous.to.getTime() !== interval.from.getTime()) {
      runStart = index;
      sum = 0;
    }

    sum += cleanPercentageOf(interval.shares);
    const leaving = intervals[index - size];
    if (leaving && index - size >= runStart) sum -= cleanPercentageOf(leaving.shares);

    const first = intervals[index - size + 1];
    if (!first || index - size + 1 < runStart) continue;

    windowsEvaluated += 1;
    if (best === null || sum > best.sum + EPSILON) {
      best = { start: first.from, end: interval.to, sum };
    }
  }

  if (best === null) return null;
  return {
    start: best.start,
    end: best.end,
    cleanPercentage: best.sum / size,
    windowsEvaluated,
  };
}
