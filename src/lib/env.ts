import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Load .env from project root if present
export function loadDotEnv() {
  const p = path.join(process.cwd(), '.env');
  if (fs.existsSync(p)) dotenv.config({ path: p });
}

export type CredentialSource = 'cli' | 'env' | 'eightctl';

export type Credentials = {
  email: string;
  password: string;
  source: CredentialSource;
};
