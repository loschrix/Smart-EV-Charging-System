import type { EnergySource } from '@clearcharge/shared';

export const sourceColor = (source: EnergySource) => `var(--fuel-${source})`;

/** Fixed steps, so the same colour means the same share on every day. */
const CLEAN_STEPS = [
  { from: 0, label: '< 40%', color: 'var(--clean-1)' },
  { from: 40, label: '40–55%', color: 'var(--clean-2)' },
  { from: 55, label: '55–70%', color: 'var(--clean-3)' },
  { from: 70, label: '70–85%', color: 'var(--clean-4)' },
  { from: 85, label: '≥ 85%', color: 'var(--clean-5)' },
] as const;

export const cleanColor = (percentage: number) =>
  CLEAN_STEPS.findLast(({ from }) => percentage >= from)?.color ?? CLEAN_STEPS[0].color;

export const cleanScale = CLEAN_STEPS;
