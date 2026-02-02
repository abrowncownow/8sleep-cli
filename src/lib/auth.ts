import { AUTH_URL, APP_CLIENT_ID, APP_CLIENT_SECRET } from './constants.js';
import { loadToken, saveToken, type TokenCache } from './tokenCache.js';
import { httpJson } from './http.js';
import { resolveCredentials } from './credentials.js';

type TokenResponse = {
  access_token: string;
  expires_in?: number;
  userId?: string;
};

export async function getBearerToken(opts?: { email?: string; password?: string }): Promise<TokenCache> {
  const cached = await loadToken();
  if (cached) return cached;

  const creds = await resolveCredentials({ email: opts?.email, password: opts?.password });

  const res = await httpJson<TokenResponse>({
    method: 'POST',
    url: AUTH_URL,
    form: {
      grant_type: 'password',
      username: creds.email,
      password: creds.password,
      client_id: APP_CLIENT_ID,
      client_secret: APP_CLIENT_SECRET
    }
  });

  if (!res.ok) {
    throw new Error(`Auth failed: HTTP ${res.error.status} ${res.error.bodySnippet}`);
  }

  const expiresIn = Math.max(60, (res.data.expires_in ?? 3600) - 60);
  const token: TokenCache = {
    access_token: res.data.access_token,
    expires_at: Math.floor(Date.now() / 1000 + expiresIn),
    userId: res.data.userId
  };

  await saveToken(token);
  return token;
}
