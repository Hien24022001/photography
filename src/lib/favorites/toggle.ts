/**
 * Saves heart taps. A tap shows at once; requests for the same photo go one at
 * a time, so quick taps can't reach the server out of order. If saving fails,
 * the photo goes back to what was last saved.
 */
export function createFavoriteToggle({
  saved,
  save,
  show,
}: {
  /** Ids hearted when the page loaded. */
  saved: Iterable<string>;
  save: (id: string, on: boolean) => Promise<void>;
  show: (id: string, on: boolean, failed: boolean) => void;
}) {
  // What the server has, and what was tapped last.
  const confirmed = new Set(saved);
  const wanted = new Set(confirmed);
  const saving = new Set<string>();

  const set = (ids: Set<string>, id: string, on: boolean) => {
    if (on) ids.add(id);
    else ids.delete(id);
  };

  return async function toggle(id: string) {
    const on = !wanted.has(id);
    set(wanted, id, on);
    show(id, on, false);
    if (saving.has(id)) return;

    saving.add(id);
    while (wanted.has(id) !== confirmed.has(id)) {
      const next = wanted.has(id);
      try {
        await save(id, next);
        set(confirmed, id, next);
      } catch {
        set(wanted, id, confirmed.has(id));
        show(id, confirmed.has(id), true);
      }
    }
    saving.delete(id);
  };
}
