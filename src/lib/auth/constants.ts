// Dependency-free so the proxy can import it without pulling in Redis or env
// validation.

export const SESSION_COOKIE = "session";

// 32 random bytes, base64url => 43 chars. Check the shape before touching Redis.
export const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/;
