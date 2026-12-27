import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { MAX_COMMENT_LENGTH } from "@/lib/comments/constants";
import { addComment, listOwnComments } from "@/lib/comments/store";
import { isClientsEdit } from "@/lib/drive/access";
import { assertDriveId } from "@/lib/drive/list";

const newComment = z.object({
  imageId: z.string(),
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
});

const noStore = { "Cache-Control": "no-store" };

// GET /api/comments?imageId= lists what the client wrote on an edited photo.
export async function GET(request: Request) {
  const imageId = new URL(request.url).searchParams.get("imageId") ?? "";
  return forOwnEdit(imageId, async (userId) =>
    Response.json(await listOwnComments(userId, imageId), { headers: noStore }),
  );
}

// POST /api/comments {imageId, body} adds a comment to an edited photo.
export async function POST(request: Request) {
  const input = newComment.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, "Invalid comment");
  const { imageId, body } = input.data;
  return forOwnEdit(imageId, async (userId) =>
    Response.json(await addComment(userId, imageId, body), {
      status: 201,
      headers: noStore,
    }),
  );
}

// Reading and writing pass the same checks.
async function forOwnEdit(
  imageId: string,
  run: (userId: string) => Promise<Response>,
) {
  const user = await getCurrentUser();
  if (!user) return reply(401, "Unauthorized");
  if (user.mustChangePassword) return reply(403, "Password change required");
  if (user.role !== "client") return reply(403, "Clients only");

  try {
    assertDriveId(imageId);
  } catch {
    return reply(404, "Not found");
  }

  try {
    // Same 404 for a missing photo, an original and someone else's edit.
    if (!(await isClientsEdit(user.id, imageId))) {
      return reply(404, "Not found");
    }
    return await run(user.id);
  } catch (e) {
    console.error("Comments failed:", e);
    return reply(502, "Something went wrong");
  }
}

function reply(status: number, message: string) {
  return new Response(message, { status, headers: noStore });
}
