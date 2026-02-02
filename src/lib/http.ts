import { USER_AGENT } from './constants.js';

export type HttpError = {
  status: number;
  bodySnippet: string;
};

export async function httpJson<T>(opts: {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  bearer?: string;
  headers?: Record<string, string>;
  json?: unknown;
  form?: Record<string, string>;
}): Promise<{ ok: true; data: T } | { ok: false; error: HttpError }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': USER_AGENT,
    ...(opts.headers ?? {})
  };

  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json; charset=UTF-8';
    body = JSON.stringify(opts.json);
  }
  if (opts.form !== undefined) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(opts.form).toString();
  }
  if (opts.bearer) headers.Authorization = `Bearer ${opts.bearer}`;

  const res = await fetch(opts.url, { method: opts.method, headers, body });
  const text = await res.text();

  if (!res.ok) {
    return {
      ok: false,
      error: {
        status: res.status,
        bodySnippet: text.replace(/\s+/g, ' ').slice(0, 200)
      }
    };
  }

  const data = text ? (JSON.parse(text) as T) : ({} as T);
  return { ok: true, data };
}
