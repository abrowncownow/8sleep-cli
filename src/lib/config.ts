import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export type EightctlConfig = {
  email?: string;
  password?: string;
  user_id?: string;
  timezone?: string;
};

export const EIGHTCTL_CONFIG_PATH = path.join(os.homedir(), '.config', 'eightctl', 'config.yaml');

// Minimal YAML parser for the eightctl config format: `key: "value"`.
export async function readEightctlConfig(): Promise<EightctlConfig> {
  const txt = await fs.readFile(EIGHTCTL_CONFIG_PATH, 'utf8');
  const out: EightctlConfig = {};

  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .trim()
      .replace(/^"|"$/g, '')
      .replace(/^'|'$/g, '');

    if (key === 'email') out.email = val;
    else if (key === 'password') out.password = val;
    else if (key === 'user_id') out.user_id = val;
    else if (key === 'timezone') out.timezone = val;
  }

  return out;
}
