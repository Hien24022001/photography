import { drive, type drive_v3 } from "@googleapis/drive";
import { JWT } from "google-auth-library";
import { z } from "zod";

import { env } from "@/lib/env";

// Read-only: the app never writes to the photographer's Drive.
export const DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.readonly"];

const keySchema = z.object({
  client_email: z.string().email(),
  private_key: z.string().min(1),
});

export class DriveConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DriveConfigError";
  }
}

/**
 * Parse the service account key. Error messages name the problem only and
 * never include any part of the key.
 */
export function parseServiceAccountKey(raw: string | undefined) {
  if (!raw) {
    throw new DriveConfigError(
      "GOOGLE_SERVICE_ACCOUNT_JSON is not set. See .env.example.",
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new DriveConfigError(
      "GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the whole key file on one line.",
    );
  }
  const parsed = keySchema.safeParse(json);
  if (!parsed.success) {
    throw new DriveConfigError(
      "GOOGLE_SERVICE_ACCOUNT_JSON must contain client_email and private_key.",
    );
  }
  return parsed.data;
}

let cached: drive_v3.Drive | undefined;

/** Server-side Drive client (lazy singleton). Never import from client components. */
export function getDriveClient(): drive_v3.Drive {
  if (!cached) {
    const key = parseServiceAccountKey(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    // JWT (not GoogleAuth `credentials`) so only a service-account key is ever
    // accepted; the key is validated by parseServiceAccountKey above.
    const auth = new JWT({
      email: key.client_email,
      // Keys pasted into env vars often carry literal "\n" instead of newlines.
      key: key.private_key.replace(/\\n/g, "\n"),
      scopes: DRIVE_SCOPES,
    });
    cached = drive({ version: "v3", auth });
  }
  return cached;
}
