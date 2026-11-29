const OVERLAP_CONSTRAINT = 'reservations_no_overlap';

/** Prisma has no typed error for exclusion constraints, so they are recognised by name. */
export const isOverlapError = (error: unknown): boolean =>
  error instanceof Error &&
  (error.message.includes(OVERLAP_CONSTRAINT) ||
    JSON.stringify(error).includes(OVERLAP_CONSTRAINT));
