import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockEnv = vi.hoisted(() => ({
  RESEND_API_KEY: "key" as string | undefined,
  EMAIL_FROM: "Studio <hi@example.com>" as string | undefined,
}));
vi.mock("@/lib/env", () => ({ env: mockEnv }));

import { isEmailConfigured, sendEmail, welcomeEmail } from "./email";

const msg = { to: "a@b.com", subject: "S", text: "T" };
const fetchMock = vi.fn();

beforeEach(() => {
  mockEnv.RESEND_API_KEY = "key";
  mockEnv.EMAIL_FROM = "Studio <hi@example.com>";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("sendEmail", () => {
  it("posts to Resend with the key and sender", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await sendEmail(msg)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer key");
    expect(JSON.parse(init.body)).toMatchObject({
      from: "Studio <hi@example.com>",
      to: ["a@b.com"],
    });
  });

  it("does nothing when not configured", async () => {
    mockEnv.RESEND_API_KEY = undefined;
    expect(isEmailConfigured()).toBe(false);
    expect((await sendEmail(msg)).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports provider errors without throwing", async () => {
    fetchMock.mockResolvedValue(new Response("nope", { status: 403 }));
    expect(await sendEmail(msg)).toEqual({
      ok: false,
      reason: "The email provider returned 403.",
    });
  });

  it("reports network failures without throwing", async () => {
    fetchMock.mockRejectedValue(new Error("boom"));
    expect((await sendEmail(msg)).ok).toBe(false);
  });
});

describe("welcomeEmail", () => {
  it("includes the sign-in link, email and temporary password", () => {
    const m = welcomeEmail("https://x.test", "a@b.com", "Pw1!");
    expect(m.to).toBe("a@b.com");
    expect(m.text).toContain("https://x.test/login");
    expect(m.text).toContain("Temporary password: Pw1!");
    expect(m.text).toContain("Mật khẩu tạm: Pw1!");
  });
});
