import { describe, expect, it, vi } from "vitest";

import { createFavoriteToggle } from "./toggle";

/** A save whose requests finish only when the test says so. */
function setup(saved: string[] = []) {
  const requests: { on: boolean; ok: () => void; fail: () => void }[] = [];
  const save = vi.fn(
    (_id: string, on: boolean) =>
      new Promise<void>((resolve, reject) => {
        requests.push({ on, ok: resolve, fail: () => reject(new Error()) });
      }),
  );
  const show = vi.fn();
  return { requests, save, show, toggle: createFavoriteToggle({ saved, save, show }) };
}

describe("createFavoriteToggle", () => {
  it("shows the heart at once and saves it", async () => {
    const { toggle, show, save, requests } = setup();
    const done = toggle("a");
    expect(show).toHaveBeenLastCalledWith("a", true, false);
    requests[0].ok();
    await done;
    expect(save).toHaveBeenCalledExactlyOnceWith("a", true);
  });

  it("removes a heart that was already saved", async () => {
    const { toggle, save, requests } = setup(["a"]);
    const done = toggle("a");
    requests[0].ok();
    await done;
    expect(save).toHaveBeenCalledExactlyOnceWith("a", false);
  });

  it("sends quick taps one at a time, ending on the last one", async () => {
    const { toggle, save, requests } = setup();
    const done = toggle("a");
    void toggle("a");
    expect(save).toHaveBeenCalledTimes(1);
    requests[0].ok();
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].on).toBe(false);
    requests[1].ok();
    await done;
  });

  it("goes back to the saved state when saving fails", async () => {
    const { toggle, show, requests } = setup(["a"]);
    const done = toggle("a");
    requests[0].fail();
    await done;
    expect(show).toHaveBeenLastCalledWith("a", true, true);
  });

  it("can be tried again after a failure", async () => {
    const { toggle, save, requests } = setup();
    const first = toggle("a");
    requests[0].fail();
    await first;
    const second = toggle("a");
    requests[1].ok();
    await second;
    expect(save).toHaveBeenLastCalledWith("a", true);
  });
});
