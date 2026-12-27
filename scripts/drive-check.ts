// Smoke test: confirms the service account can reach Drive.
// Usage: npm run drive:check [-- <folderId>]
import { config } from "dotenv";

config({ path: ".env.local" });

async function main() {
  const { getDriveClient } = await import("../src/lib/drive/client");
  const drive = getDriveClient();
  const folderId = process.argv[2];
  const res = await drive.files.list({
    q: folderId ? `'${folderId}' in parents and trashed = false` : "trashed = false",
    pageSize: 5,
    fields: "files(id,name,mimeType)",
  });
  const files = res.data.files ?? [];
  if (folderId) {
    const { listEditedImages, listFolderImages } = await import(
      "../src/lib/drive/list"
    );
    const images = await listFolderImages(folderId);
    console.log(`${images.length} image(s) via listFolderImages:`);
    for (const i of images) console.log(`  - ${i.name} ${i.width}x${i.height} ${i.orientation} (${i.id})`);
    const edited = await listEditedImages(folderId);
    console.log(`${edited.length} edited image(s) via listEditedImages:`);
    for (const i of edited) console.log(`  - ${i.name} (${i.id})`);
    return;
  }
  console.log(`Drive OK. ${files.length} item(s) visible${folderId ? " in folder" : " to the service account"}:`);
  for (const f of files) console.log(`  - ${f.name} (${f.mimeType}) ${f.id}`);
}

main().catch((e: Error) => {
  console.error("Drive check failed:", e.message);
  process.exit(1);
});
