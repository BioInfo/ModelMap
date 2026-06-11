// Bring-your-own-key OpenRouter integration. PKCE OAuth (public client, no secret).
//
// The user connects their own OpenRouter account and picks their own model. Their
// user-scoped key lives ONLY in their browser (localStorage) and calls OpenRouter
// directly. ModelMap never sees the key, never proxies it, and runs no shared key:
// so the public app has zero cost/abuse surface.
//
// Flow: https://openrouter.ai/docs/guides/overview/auth/oauth

const AUTH_URL = "https://openrouter.ai/auth";
const KEY_EXCHANGE_URL = "https://openrouter.ai/api/v1/auth/keys";
const CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS_URL = "https://openrouter.ai/api/v1/models";

const LS_KEY = "modelmap.or_key";
const LS_MODEL = "modelmap.or_model";
const SS_VERIFIER = "modelmap.pkce_verifier";

// A capable, low-cost default; the user can change it to any OpenRouter model.
export const DEFAULT_MODEL = "minimax/minimax-m1";

/* ---------------- key + model storage (client-only) ---------------- */
export function getKey(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(LS_KEY);
}
export function setKey(k: string): void {
  window.localStorage.setItem(LS_KEY, k);
}
export function clearKey(): void {
  window.localStorage.removeItem(LS_KEY);
}
export function getModel(): string {
  if (typeof window === "undefined") return DEFAULT_MODEL;
  return window.localStorage.getItem(LS_MODEL) || DEFAULT_MODEL;
}
export function setModel(m: string): void {
  window.localStorage.setItem(LS_MODEL, m);
}

/* ---------------- PKCE ---------------- */
function b64url(bytes: ArrayBuffer): string {
  let s = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function randomVerifier(): string {
  const a = new Uint8Array(48);
  crypto.getRandomValues(a);
  return b64url(a.buffer);
}
async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(digest);
}

// Host-agnostic callback: wherever the app is served, OpenRouter returns the user here.
function callbackUrl(): string {
  return window.location.origin + window.location.pathname;
}

// Redirect the user to OpenRouter to authorize. Stores the PKCE verifier for the return leg.
export async function startConnect(): Promise<void> {
  const verifier = randomVerifier();
  window.sessionStorage.setItem(SS_VERIFIER, verifier);
  const challenge = await challengeOf(verifier);
  const url =
    `${AUTH_URL}?callback_url=${encodeURIComponent(callbackUrl())}` +
    `&code_challenge=${challenge}&code_challenge_method=S256`;
  window.location.href = url;
}

// Call once on mount. If OpenRouter redirected back with ?code=, exchange it for the
// user's key and store it. Always strips ?code= so a reload can't re-fire the exchange.
// Returns true only when a key was just obtained.
export async function completeConnect(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const code = new URLSearchParams(window.location.search).get("code");
  if (!code) return false;

  const verifier = window.sessionStorage.getItem(SS_VERIFIER) || "";
  // Strip the code from the URL regardless of outcome.
  window.history.replaceState({}, "", window.location.origin + window.location.pathname);

  try {
    const r = await fetch(KEY_EXCHANGE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        code_verifier: verifier,
        code_challenge_method: "S256",
      }),
    });
    if (!r.ok) throw new Error(`key exchange HTTP ${r.status}`);
    const d = await r.json();
    if (d?.key) {
      setKey(d.key);
      window.sessionStorage.removeItem(SS_VERIFIER);
      return true;
    }
  } catch {
    /* leave unconnected; the UI shows the Connect CTA */
  }
  return false;
}

/* ---------------- models ---------------- */
export type ORModel = { id: string; name?: string };

// The model list is public (no auth needed). Returns [] on any failure; the UI then
// lets the user type a model id by hand.
export async function listModels(): Promise<ORModel[]> {
  try {
    const r = await fetch(MODELS_URL);
    if (!r.ok) return [];
    const d = await r.json();
    const rows: ORModel[] = (d?.data || []).map((m: { id: string; name?: string }) => ({
      id: m.id,
      name: m.name,
    }));
    rows.sort((a, b) => a.id.localeCompare(b.id));
    return rows;
  } catch {
    return [];
  }
}

/* ---------------- chat ---------------- */
export type Msg = { role: string; content: string };

export async function chat(
  messages: Msg[],
  opts: { key: string; model: string; maxTokens?: number; temperature?: number }
): Promise<string> {
  const r = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.key}`,
      "Content-Type": "application/json",
      // OpenRouter attribution headers (optional, recommended).
      "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://modelmap.app",
      "X-Title": "ModelMap",
    },
    // max_tokens floored at 4000: reasoning models spend the budget on hidden reasoning
    // and return empty content below ~2000 (see homelab reasoning-floor note).
    body: JSON.stringify({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 4000,
      temperature: opts.temperature ?? 0,
      messages,
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) {
    const body = (await r.text()).slice(0, 240);
    throw new Error(`OpenRouter HTTP ${r.status}: ${body}`);
  }
  const d = await r.json();
  return (d?.choices?.[0]?.message?.content || "").trim();
}
