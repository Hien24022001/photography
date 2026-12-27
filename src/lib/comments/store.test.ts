import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

// Only the query condition is under test, so no database is needed.
vi.mock("@/db", () => ({ db: {} }));

import { isEarlier, visibleTo } from "./store";

describe("visibleTo", () => {
  it("limits a client to their own notes and the photographer's", () => {
    const where = visibleTo({ readerId: "u1", everyone: false })!;
    const { sql, params } = new PgDialect().sqlToQuery(where);
    expect(sql).toBe('("comments"."user_id" = $1 or "users"."role" = $2)');
    expect(params).toEqual(["u1", "admin"]);
  });

  it("doesn't limit the photographer", () => {
    expect(visibleTo({ readerId: "a1", everyone: true })).toBeUndefined();
  });
});

describe("isEarlier", () => {
  it("marks a note about contents the file no longer has", () => {
    expect(isEarlier("v1", "v2")).toBe(true);
    expect(isEarlier("v2", "v2")).toBe(false);
  });

  it("claims nothing when a version is unknown", () => {
    expect(isEarlier(null, "v2")).toBe(false);
    expect(isEarlier("v1", null)).toBe(false);
  });
});
