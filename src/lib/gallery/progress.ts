/** The step (an index into the dictionaries' `galleries.steps`) of a shoot. */
export function progressStep({
  picksCompleted,
  edited,
}: {
  picksCompleted: boolean;
  /** Edited photos the client can see. */
  edited: number;
}) {
  if (edited > 0) return 2;
  return picksCompleted ? 1 : 0;
}
