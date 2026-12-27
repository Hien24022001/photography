export const STEPS = [
  "Pick favorites",
  "Editing",
  "Ready to download",
] as const;

/** The step (an index into `STEPS`) a client's shoot is at. */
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
