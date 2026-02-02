import { AUTH_URL, APP_CLIENT_ID, APP_CLIENT_SECRET } from './constants.js';
import { readEightctlConfig } from './config.js';
import { loadToken, saveToken, type TokenCache } from './tokenCache.js';
import { httpJson } from './http.js';

type TokenResponse = {
  access_token: string;
  expires_in?: number;
  userId?: string;
};

export async function getBearerToken(): Promise<TokenCache> {
  const cached = await loadToken();
  if (cached) return cached;

  const cfg = await readEightctlConfig();
  if (!cfg.email || !cfg.password) {
    throw new Error('Missing email/password in ~/.config/eightctl/config.yaml');
  }

  const res = await httpJson<TokenResponse>({
    method: 'POST',
    url: AUTH_URL,
    form: {
      grant_type: 'password',
      username: cfg.email,
      password: cfg.password,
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
