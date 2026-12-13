/** Browser-side client for the /api routes. Never holds secrets. */
import type { ApiErrorBody } from "../../shared/schemas";

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 5 * 60 * 1000;

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new ApiError(
      timedOut ? "The request took too long. Please try again." : "Could not reach the server. Check your connection and retry.",
      timedOut ? "timeout" : "network",
    );
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // e.g. a platform error page
  }
  if (!res.ok) {
    const e = (body as ApiErrorBody | null)?.error;
    throw new ApiError(e?.message ?? `Server error (${res.status}). Please try again.`, e?.code ?? `http_${res.status}`);
  }
  return body as T;
}

export const apiGet = <T>(path: string) => request<T>(path, { method: "GET" });

export const apiPost = <T>(path: string, body: unknown) =>
  request<T>(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const apiUpload = <T>(path: string, file: File) => {
  const form = new FormData();
  form.append("file", file);
  return request<T>(path, { method: "POST", body: form });
};

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
