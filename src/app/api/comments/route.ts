import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { MAX_COMMENT_LENGTH } from "@/lib/comments/constants";
import { addComment, listComments } from "@/lib/comments/store";
import { canDiscuss } from "@/lib/drive/access";
import { assertDriveId } from "@/lib/drive/list";
import { getFileVersion } from "@/lib/drive/version";

const newComment = z.object({
  imageId: z.string(),
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
});

const noStore = { "Cache-Control": "no-store" };

// GET /api/comments?imageId= lists the thread on an edited photo: every note for
// the photographer; for a client, their own and the photographer's replies.
export async function GET(request: Request) {
  const imageId = new URL(request.url).searchParams.get("imageId") ?? "";
  return forEdit(imageId, async (user) =>
    Response.json(
      await listComments(
        imageId,
        { readerId: user.id, everyone: user.role === "admin" },
        await getFileVersion(imageId),
      ),
      { headers: noStore },
    ),
  );
}

// POST /api/comments {imageId, body} adds a comment to an edited photo.
export async function POST(request: Request) {
  const input = newComment.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, "Invalid comment");
  const { imageId, body } = input.data;
  return forEdit(imageId, async (user) =>
    Response.json(
      await addComment(user.id, imageId, body, await getFileVersion(imageId)),
      { status: 201, headers: noStore },
    ),
  );
}

// Reading and writing pass the same checks.
async function forEdit(
  imageId: string,
  run: (user: { id: string; role: string }) => Promise<Response>,
) {
  const user = await getCurrentUser();
  if (!user) return reply(401, "Unauthorized");
  if (user.mustChangePassword) return reply(403, "Password change required");
  try {
    assertDriveId(imageId);
  } catch {
    return reply(404, "Not found");
  }

  try {
    // Same 404 for a missing photo, an original and someone else's edit.
    if (!(await canDiscuss(user, imageId))) return reply(404, "Not found");
    return await run(user);
  } catch (e) {
    console.error("Comments failed:", e);
    return reply(502, "Something went wrong");
  }
}

function reply(status: number, message: string) {
  return new Response(message, { status, headers: noStore });
}
