import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';

export function dotEnvPath() {
  return path.join(process.cwd(), '.env');
}

// Load .env from project root if present
export function loadDotEnv() {
  const p = dotEnvPath();
  if (fs.existsSync(p)) dotenv.config({ path: p });
}

export async function writeDotEnv(opts: {
  email: string;
  password: string;
}): Promise<void> {
  const p = dotEnvPath();
  const content =
    `# 8sleep CLI credentials\n` +
    `# NOTE: This file is ignored by git via .gitignore\n` +
    `# NOTE: Keep permissions tight (chmod 600 .env)\n\n` +
    `EIGHT_SLEEP_EMAIL=${opts.email}\n` +
    `EIGHT_SLEEP_PASSWORD=${opts.password}\n`;

  await fsp.writeFile(p, content, { encoding: 'utf8' });
  try {
    await fsp.chmod(p, 0o600);
  } catch {
    // ignore
  }
}

export type CredentialSource = 'cli' | 'env' | 'eightctl';

export type Credentials = {
  email: string;
  password: string;
  source: CredentialSource;
};
