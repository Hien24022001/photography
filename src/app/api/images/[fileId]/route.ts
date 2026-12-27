import type { NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth/dal";
import { canViewImage } from "@/lib/drive/access";
import { ImageNotFoundError, openImage } from "@/lib/drive/image";
import { verifyImageSignature } from "@/lib/drive/signed-url";

const THUMB_BROWSER_CACHE_SECONDS = 5 * 60;

// GET /api/images/:fileId?size=thumb|cover|full&exp=<unix seconds>&sig=<signature>
//
// With size=full, adding &download=1 saves the original under its Drive name
// instead of showing it. It opens nothing a full-size link doesn't already.
//
// Links come from signedImagePath(): time-limited and bound to one user.
//
// Streams an image from Drive through our own server, so Drive URLs and
// credentials never reach the browser.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/images/[fileId]">,
) {
  const user = await getCurrentUser();
  if (!user) return plain(401, "Unauthorized");
  if (user.mustChangePassword) return plain(403, "Password change required");

  const { fileId } = await ctx.params;
  const sizeParam = request.nextUrl.searchParams.get("size") ?? "thumb";
  if (sizeParam !== "thumb" && sizeParam !== "cover" && sizeParam !== "full") {
    return plain(400, "Invalid size");
  }

  const download = request.nextUrl.searchParams.get("download") === "1";
  if (download && sizeParam !== "full") return plain(400, "Invalid size");

  // The link itself must be fresh and made for this user, file and size: a
  // copied or guessed URL is rejected before anything else happens.
  const { searchParams } = request.nextUrl;
  if (
    !verifyImageSignature(
      user.id,
      fileId,
      sizeParam,
      searchParams.get("exp"),
      searchParams.get("sig"),
    )
  ) {
    return plain(403, "Link invalid or expired");
  }

  // Re-checked on every request against the current mappings. Same 404 as a
  // missing file, so ids can't be probed for existence.
  let allowed: boolean;
  try {
    allowed = await canViewImage(user, fileId);
  } catch (e) {
    // Couldn't verify (e.g. Drive is down): fail closed, and say nothing more.
    console.error("Image access check failed:", e);
    return plain(502, "Image unavailable");
  }
  if (!allowed) return plain(404, "Not found");

  try {
    const image = await openImage(fileId, sizeParam);
    const headers = new Headers({
      "Content-Type": image.contentType,
      "Content-Disposition": download
        ? attachment(image.name ?? "photo")
        : "inline",
      "X-Content-Type-Options": "nosniff",
      // Resized copies may be reused by this browser for a few minutes, so
      // scrolling and reloading stay fast. That is safe because the URL is
      // signed for one user, and `Vary: Cookie` keys the saved copy to the
      // session cookie: after logout or switching accounts it is not reused
      // and the request reaches the access check. The cost: a mapping removed
      // while someone has the page open can show already-saved thumbnails for
      // up to this long. Full-size images are never saved.
      "Cache-Control":
        sizeParam !== "full"
          ? `private, max-age=${THUMB_BROWSER_CACHE_SECONDS}`
          : "private, no-store",
      Vary: "Cookie",
    });
    if (image.contentLength) headers.set("Content-Length", image.contentLength);
    return new Response(image.body, { headers });
  } catch (e) {
    if (e instanceof ImageNotFoundError) return plain(404, "Not found");
    // Never leak Drive error details to the client.
    return plain(502, "Image unavailable");
  }
}

// The name is given twice: a plain ASCII stand-in, then the exact one (RFC
// 6266) for names with accents or other scripts.
function attachment(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const exact = encodeURIComponent(name.toWellFormed()).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${exact}`;
}

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
