import { cookies } from "next/headers";
import { cache } from "react";

import { getDictionary, LOCALE_COOKIE, toLocale } from ".";

// Reads a cookie, so it is request-time work: use it behind <Suspense>, in
// Server Actions and in metadata. Static page shells use the client `useT`.
export const getLocale = cache(async () =>
  toLocale((await cookies()).get(LOCALE_COOKIE)?.value),
);

export async function getT() {
  return getDictionary(await getLocale());
}
