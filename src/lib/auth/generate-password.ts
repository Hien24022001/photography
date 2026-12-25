import { randomBytes } from "node:crypto";

/** Random password meeting every rule in PASSWORD_RULES (for admin-created accounts). */
export function generatePassword(): string {
  const body = randomBytes(12).toString("base64url"); // 16 chars of [A-Za-z0-9_-]
  // Guarantee one of each class regardless of what the random body contains.
  return `${body}aZ7!`;
}
