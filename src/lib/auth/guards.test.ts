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

import { requireAdmin, requireSignedIn, requireUser } from "./guards";

const client = { id: "u1", email: "alice@example.com", role: "client", mustChangePassword: false };
const admin = { id: "u2", email: "boss", role: "admin", mustChangePassword: false };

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

describe("forced password change", () => {
  const pending = { ...client, mustChangePassword: true };

  it("sends users with a temporary password to /change-password", async () => {
    getCurrentUser.mockResolvedValue(pending);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/change-password");
  });

  it("blocks admins with a temporary password from admin pages too", async () => {
    getCurrentUser.mockResolvedValue({ ...admin, mustChangePassword: true });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/change-password");
  });

  it("lets requireSignedIn through so the change page can load", async () => {
    getCurrentUser.mockResolvedValue(pending);
    expect(await requireSignedIn()).toEqual(pending);
  });

  it("still sends anonymous visitors to /login", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(requireSignedIn()).rejects.toThrow("REDIRECT:/login");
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
