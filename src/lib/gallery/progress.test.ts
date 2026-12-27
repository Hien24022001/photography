import { describe, expect, it } from "vitest";

import { progressStep } from "./progress";

describe("progressStep", () => {
  it("is picking until the client completes their picks", () => {
    expect(progressStep({ picksCompleted: false, edited: 0 })).toBe(0);
  });

  it("is editing once the picks are complete", () => {
    expect(progressStep({ picksCompleted: true, edited: 0 })).toBe(1);
  });

  it("is ready once edits have arrived", () => {
    expect(progressStep({ picksCompleted: true, edited: 2 })).toBe(2);
    expect(progressStep({ picksCompleted: false, edited: 2 })).toBe(2);
  });
});
