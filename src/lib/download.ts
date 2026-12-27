/**
 * Content-Disposition for a file the browser should save under this name. The
 * name is given twice: a plain ASCII stand-in, then the exact one (RFC 6266)
 * for names with accents or other scripts.
 */
export function attachment(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const exact = encodeURIComponent(name.toWellFormed()).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${exact}`;
}
