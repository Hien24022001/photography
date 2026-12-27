import { getCurrentUser } from "@/lib/auth/dal";
import { canViewImage } from "@/lib/drive/access";
import { assertDriveId } from "@/lib/drive/list";
import { picksAreLocked } from "@/lib/favorites/lock";
import { addFavorite, removeFavorite } from "@/lib/favorites/store";

type Context = RouteContext<"/api/favorites/[imageId]">;

// POST /api/favorites/:imageId hearts a photo for the signed-in client.
export async function POST(_request: Request, ctx: Context) {
  return change(ctx, addFavorite);
}

// DELETE /api/favorites/:imageId removes the heart.
export async function DELETE(_request: Request, ctx: Context) {
  return change(ctx, removeFavorite);
}

// Both directions pass the same checks.
async function change(
  ctx: Context,
  save: (userId: string, fileId: string) => Promise<void>,
) {
  const user = await getCurrentUser();
  if (!user) return reply(401, "Unauthorized");
  if (user.mustChangePassword) return reply(403, "Password change required");
  // Favorites are a client's selection; the photographer has none.
  if (user.role !== "client") return reply(403, "Clients only");

  const { imageId } = await ctx.params;
  try {
    assertDriveId(imageId);
  } catch {
    return reply(404, "Not found");
  }

  try {
    // Same 404 for a missing photo and someone else's.
    if (!(await canViewImage(user, imageId))) return reply(404, "Not found");
    if (await picksAreLocked(user.id, imageId)) {
      return reply(409, "Your picks are complete");
    }
    await save(user.id, imageId);
  } catch (e) {
    console.error("Saving a favorite failed:", e);
    return reply(502, "Couldn't save");
  }
  return reply(204);
}

function reply(status: number, message?: string) {
  return new Response(message ?? null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
