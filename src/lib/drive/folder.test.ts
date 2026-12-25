import type { drive_v3 } from "@googleapis/drive";
import { describe, expect, it, vi } from "vitest";

// client.ts validates env at load time; these tests pass their own fake Drive.
vi.mock("./client", () => ({ getDriveClient: vi.fn() }));

import { FolderUnavailableError, getFolderInfo, parseFolderInput } from "./folder";

const ID = "1AbCdEfGhIjKlMnOpQrStUv";

describe("parseFolderInput", () => {
  it.each([
    [ID, ID],
    [`  ${ID}  `, ID],
    [`https://drive.google.com/drive/folders/${ID}`, ID],
    [`https://drive.google.com/drive/folders/${ID}?usp=sharing`, ID],
    [`https://drive.google.com/drive/u/0/folders/${ID}`, ID],
    [`https://drive.google.com/open?id=${ID}`, ID],
  ])("extracts the id from %s", (input, id) => {
    expect(parseFolderInput(input)).toBe(id);
  });

  it.each([
    "",
    "short",
    "has spaces in it 123456",
    `https://evil.example/drive/folders/${ID}`,
    "https://drive.google.com/drive/my-drive",
    `https://drive.google.com/file/d/${ID}/view`,
    "not a url / id'; drop",
  ])("rejects %j", (input) => {
    expect(parseFolderInput(input)).toBeNull();
  });
});

function fakeDrive(get: () => Promise<unknown>) {
  return { files: { get } } as unknown as drive_v3.Drive;
}

describe("getFolderInfo", () => {
  it("returns the folder's name", async () => {
    const drive = fakeDrive(async () => ({
      data: { id: ID, name: "Smith wedding", mimeType: "application/vnd.google-apps.folder" },
    }));
    expect(await getFolderInfo(ID, drive)).toEqual({ id: ID, name: "Smith wedding" });
  });

  it("rejects a file that is not a folder", async () => {
    const drive = fakeDrive(async () => ({
      data: { id: ID, name: "a.jpg", mimeType: "image/jpeg" },
    }));
    await expect(getFolderInfo(ID, drive)).rejects.toThrow("not a folder");
  });

  it("rejects a trashed folder", async () => {
    const drive = fakeDrive(async () => ({
      data: { id: ID, name: "x", mimeType: "application/vnd.google-apps.folder", trashed: true },
    }));
    await expect(getFolderInfo(ID, drive)).rejects.toBeInstanceOf(FolderUnavailableError);
  });

  it("explains a 404 as not found / not shared", async () => {
    const drive = fakeDrive(() => Promise.reject({ code: 404 }));
    await expect(getFolderInfo(ID, drive)).rejects.toThrow("shared with");
  });

  it("explains a permission 403 the same way", async () => {
    const drive = fakeDrive(() => Promise.reject({ code: 403 }));
    await expect(getFolderInfo(ID, drive)).rejects.toThrow("shared with");
  });
});
