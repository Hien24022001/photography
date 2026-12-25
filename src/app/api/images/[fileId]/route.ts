import type { NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth/dal";
import { canViewImage } from "@/lib/drive/access";
import { ImageNotFoundError, openImage } from "@/lib/drive/image";

// GET /api/images/:fileId?size=thumb|full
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
  if (sizeParam !== "thumb" && sizeParam !== "full") {
    return plain(400, "Invalid size");
  }

  // Same 404 as a missing file, so ids can't be probed for existence.
  if (!(await canViewImage(user, fileId))) return plain(404, "Not found");

  try {
    const image = await openImage(fileId, sizeParam);
    const headers = new Headers({
      "Content-Type": image.contentType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      // Per-user content: never store in shared caches. A short private cache
      // keeps scrolling and re-opening snappy without re-hitting Drive.
      "Cache-Control": "private, max-age=300",
    });
    if (image.contentLength) headers.set("Content-Length", image.contentLength);
    return new Response(image.body, { headers });
  } catch (e) {
    if (e instanceof ImageNotFoundError) return plain(404, "Not found");
    // Never leak Drive error details to the client.
    return plain(502, "Image unavailable");
  }
}

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
