/**
 * Thin HTTP client for the SUPPLIQ Python AI service.
 *
 * All requests go through this module so that:
 *  - The AI_SERVICE_URL is a single env var
 *  - Timeouts are enforced uniformly (25 s, and 5 s for health checks)
 *  - Network / connection errors are surfaced as `unavailable: true`
 *    so callers can degrade gracefully instead of throwing
 */

const BASE_URL = process.env.AI_SERVICE_URL ?? "http://localhost:8000";

// Endpoints that call Claude need real headroom: the reorder endpoint asks
// Claude once per recommendation, and even run concurrently that is seconds,
// not milliseconds. The old flat 10s aborted those before they could answer.
const DEFAULT_TIMEOUT_MS = 25_000;

// The health probe decides whether a page renders its offline state, so it
// must fail fast. Inheriting the default would stall every insight page for
// 25 seconds whenever the service is down.
export const HEALTH_TIMEOUT_MS = 5_000;

export type AiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; unavailable: boolean };

async function request<T>(
  method: "GET" | "POST",
  path: string,
  options?: { params?: Record<string, string>; body?: unknown; timeoutMs?: number }
): Promise<AiResult<T>> {
  try {
    const url = new URL(path, BASE_URL);
    if (options?.params) {
      for (const [k, v] of Object.entries(options.params)) {
        url.searchParams.set(k, v);
      }
    }

    // The AI service has no user session to check, so it trusts this shared
    // secret to establish that the caller is this app. Sent on every request;
    // the service rejects anything without it. See ai/utils/auth.py.
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = process.env.AI_SERVICE_TOKEN;
    if (token) headers["x-suppliq-token"] = token;

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(options?.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });

    if (!res.ok) {
      const msg = await res.text().catch(() => `HTTP ${res.status}`);
      return { ok: false, error: msg, unavailable: false };
    }

    const data: T = await res.json();
    return { ok: true, data };
  } catch (err) {
    const isNetwork =
      err instanceof TypeError ||
      (err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError" || err.name === "FetchError"));
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown error",
      unavailable: isNetwork,
    };
  }
}

export const ai = {
  get: <T>(path: string, params?: Record<string, string>, timeoutMs?: number) =>
    request<T>("GET", path, { params, timeoutMs }),
  post: <T>(path: string, body: unknown, timeoutMs?: number) =>
    request<T>("POST", path, { body, timeoutMs }),
};
