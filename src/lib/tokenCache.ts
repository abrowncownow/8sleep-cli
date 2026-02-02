import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export type TokenCache = {
  access_token: string;
  expires_at: number; // unix seconds
  userId?: string;
};

export const CACHE_DIR = path.join(os.homedir(), '.config', '8sleep');
export const TOKEN_PATH = path.join(CACHE_DIR, 'token.json');

export async function loadToken(): Promise<TokenCache | null> {
  try {
    const raw = await fs.readFile(TOKEN_PATH, 'utf8');
    const t = JSON.parse(raw) as TokenCache;
    if (!t.access_token) return null;
    // expire 60s early
    if (Date.now() / 1000 >= (t.expires_at ?? 0) - 60) return null;
    return t;
  } catch {
    return null;
  }
}

export async function saveToken(token: TokenCache): Promise<void> {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  try {
    await fs.chmod(CACHE_DIR, 0o700);
  } catch {
    // ignore
  }

  const tmp = TOKEN_PATH + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(token, null, 2), { encoding: 'utf8' });
  try {
    await fs.chmod(tmp, 0o600);
  } catch {
    // ignore
  }
  await fs.rename(tmp, TOKEN_PATH);
  try {
    await fs.chmod(TOKEN_PATH, 0o600);
  } catch {
    // ignore
  }
}

export async function clearToken(): Promise<void> {
  try {
    await fs.unlink(TOKEN_PATH);
  } catch {
    // ignore
  }
}
