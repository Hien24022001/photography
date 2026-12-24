import { describe, expect, it } from "vitest";

import { canViewImage } from "./access";

describe("canViewImage (interim, before folder mappings exist)", () => {
  it("allows admins", async () => {
    expect(await canViewImage({ id: "1", role: "admin" }, "file")).toBe(true);
  });

  it.each(["client", "", "ADMIN", "anything-else"])(
    "denies role %j by default",
    async (role) => {
      expect(await canViewImage({ id: "1", role }, "file")).toBe(false);
    },
  );
});
