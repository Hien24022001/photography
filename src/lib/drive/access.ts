type Viewer = { id: string; role: string };

/**
 * May this user view this Drive file?
 *
 * INTERIM (F0003): the folder-mapping tables arrive in F0004 (US12367), so
 * until then only admins (the photographer) are allowed. Deny by default
 * means a client can never see an image before real permission checks exist.
 *
 * US12367 replaces the body with: the file's parent folder must be one of the
 * viewer's mapped folders (or its `edited` subfolder).
 */
export async function canViewImage(
  viewer: Viewer,
  fileId: string,
): Promise<boolean> {
  void fileId;
  return viewer.role === "admin";
}
