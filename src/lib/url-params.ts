/**
 * Which day or entry a page is showing goes after the # in the address. The
 * browser never sends that part to the host, unlike a ?query. Old links with a
 * query still work: it is read once, then moved after the #.
 */
const PRIVATE = ["day", "id", "like", "allDay"];

export function readUrlParams(pathname: string, search: string, hash: string): { params: URLSearchParams; cleaned: string | null } {
  const query = new URLSearchParams(search);
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  let moved = false;
  for (const key of PRIVATE) {
    const value = query.get(key);
    if (value === null) continue;
    params.set(key, value);
    query.delete(key);
    moved = true;
  }
  const rest = query.toString();
  return { params, cleaned: moved ? `${pathname}${rest ? `?${rest}` : ""}#${params}` : null };
}
