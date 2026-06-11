// Share-state codec: the whole "shareable verdict" feature needs NO database — the
// verdict is fully reproducible from the wizard inputs, so we encode those inputs into
// the URL and re-run the deterministic engine on load (client) and at render time (the
// OG image + page metadata). Legible query params on purpose: a researcher pasting a
// ModelMap link can read what it asks, which is part of the trust model.

export type ShareState = {
  have: string[];
  want: string[];
  organism: string;
  commercial: boolean;
  tools: string[];
};

const splitList = (s: string | null | undefined): string[] =>
  (s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

// Read share state out of a URLSearchParams (or a plain record, for the OG/metadata side).
export function decodeShare(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): ShareState {
  const get = (k: string): string => {
    if (params instanceof URLSearchParams) return params.get(k) || "";
    const v = params[k];
    return Array.isArray(v) ? v[0] || "" : v || "";
  };
  return {
    have: splitList(get("have")),
    want: splitList(get("want")),
    organism: get("org").trim(),
    commercial: get("c") === "1",
    tools: splitList(get("tools")),
  };
}

// Is there enough in the URL to reproduce a verdict? (Empty links fall through to the
// default app + default metadata; we only switch into "shared verdict" mode when real.)
export function hasShare(s: ShareState): boolean {
  return s.have.length > 0 || s.want.length > 0 || s.tools.length > 0;
}

// Build the query string for a verdict. Order is stable so the same verdict always
// produces the same link (clean OG cache keys, no churn).
export function encodeShare(s: ShareState): string {
  const p = new URLSearchParams();
  if (s.have.length) p.set("have", s.have.join(","));
  if (s.want.length) p.set("want", s.want.join(","));
  if (s.organism.trim()) p.set("org", s.organism.trim());
  if (s.commercial) p.set("c", "1");
  if (s.tools.length) p.set("tools", s.tools.join(","));
  return p.toString();
}
