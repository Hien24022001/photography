import { describe, expect, it } from "vitest";

import { getDictionary, toLocale } from ".";

describe("toLocale", () => {
  it("keeps a supported language", () => {
    expect(toLocale("en")).toBe("en");
    expect(toLocale("vi")).toBe("vi");
  });

  it.each([undefined, "", "fr", "EN"])("uses Vietnamese for %s", (value) => {
    expect(toLocale(value)).toBe("vi");
  });
});

describe("tooManyAttempts", () => {
  it("is worded in each language", () => {
    expect(getDictionary("vi").tooManyAttempts(61)).toContain("2 phút");
    expect(getDictionary("en").tooManyAttempts(61)).toContain("2 minutes");
  });
});
