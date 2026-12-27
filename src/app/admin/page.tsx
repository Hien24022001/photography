import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";

import { db } from "@/db";
import { folderMappings, users } from "@/db/schema";
import { AuthShell, footerLinkClass, submitClass } from "@/components/auth/ui";
import { requireAdmin } from "@/lib/auth/guards";

import { logout } from "../login/actions";
import { ClientTools } from "./client-tools";
import { FolderForm } from "./folder-form";
import { FolderRow } from "./folder-row";

export const metadata = { title: "Admin" };

async function ClientList() {
  const [clients, mappings] = await Promise.all([
    db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.role, "client"))
      .orderBy(asc(users.email)),
    db
      .select({
        userId: folderMappings.userId,
        id: folderMappings.id,
        name: folderMappings.folderName,
        driveFolderId: folderMappings.driveFolderId,
        picksCompletedAt: folderMappings.picksCompletedAt,
      })
      .from(folderMappings)
      .orderBy(asc(folderMappings.createdAt)),
  ]);

  if (clients.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        No clients yet.
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      {clients.map((c) => {
        const folders = mappings.filter((m) => m.userId === c.id);
        return (
          <li
            key={c.id}
            className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
          >
            <p className="break-all text-sm font-semibold text-slate-900 dark:text-white">
              {c.email}
            </p>
            {folders.length === 0 ? (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                No folders yet. This client sees nothing.
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                {folders.map((f) => (
                  <FolderRow
                    key={f.id}
                    mappingId={f.id}
                    folderId={f.driveFolderId}
                    name={f.name}
                    clientEmail={c.email}
                    picksCompletedOn={f.picksCompletedAt?.toLocaleDateString(
                      "en-US",
                      { dateStyle: "medium", timeZone: "UTC" },
                    )}
                  />
                ))}
              </ul>
            )}
            <FolderForm userId={c.id} />
          </li>
        );
      })}
    </ul>
  );
}

async function AdminContent() {
  const user = await requireAdmin();
  return (
    <AuthShell
      title="Admin"
      subtitle={`Signed in as ${user.email}. Onboard a client below.`}
      footer={
        <Link href="/" className={footerLinkClass}>
          Back to home
        </Link>
      }
    >
      <ClientTools />
      <h2 className="mt-8 mb-3 text-sm font-semibold text-slate-900 dark:text-white">
        Clients and folders
      </h2>
      <ClientList />
      <form action={logout} className="mt-8">
        <button type="submit" className={submitClass}>
          Sign out
        </button>
      </form>
    </AuthShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminContent />
    </Suspense>
  );
}
