import { describe, expect, it } from "vitest";

import { generatePassword } from "./generate-password";
import { PASSWORD_RULES } from "./validation";

describe("generatePassword", () => {
  it("always satisfies the password rules", () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword();
      expect(PASSWORD_RULES.every((r) => r.test(p))).toBe(true);
    }
  });

  it("is different each time", () => {
    expect(generatePassword()).not.toBe(generatePassword());
  });
});
