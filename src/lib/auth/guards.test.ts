import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUser } = vi.hoisted(() => ({ getCurrentUser: vi.fn() }));

vi.mock("./dal", () => ({ getCurrentUser }));
// Like Next's real ones, these never return: they throw to stop rendering.
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import { requireAdmin, requireUser } from "./guards";

const client = { id: "u1", username: "alice", role: "client" };
const admin = { id: "u2", username: "boss", role: "admin" };

beforeEach(() => vi.clearAllMocks());

describe("requireUser", () => {
  it("returns the signed-in user", async () => {
    getCurrentUser.mockResolvedValue(client);
    expect(await requireUser()).toEqual(client);
  });

  it("sends anonymous visitors (or expired sessions) to /login", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });
});

describe("requireAdmin", () => {
  it("returns admins", async () => {
    getCurrentUser.mockResolvedValue(admin);
    expect(await requireAdmin()).toEqual(admin);
  });

  it("shows a 404 to signed-in non-admins", async () => {
    getCurrentUser.mockResolvedValue(client);
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
  });

  it("sends anonymous visitors to /login", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
  });
});
