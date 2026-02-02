import { readEightctlConfig } from './config.js';
import type { Credentials } from './env.js';

export async function resolveCredentials(opts: {
  email?: string;
  password?: string;
}): Promise<Credentials> {
  // 1) CLI flags win
  if (opts.email && opts.password) {
    return { email: opts.email, password: opts.password, source: 'cli' };
  }

  // 2) Environment
  const envEmail = process.env.EIGHT_SLEEP_EMAIL || process.env.EIGHTCTL_EMAIL;
  const envPass = process.env.EIGHT_SLEEP_PASSWORD || process.env.EIGHTCTL_PASSWORD;
  if (envEmail && envPass) {
    return { email: envEmail, password: envPass, source: 'env' };
  }

  // 3) Fallback: eightctl config
  const cfg = await readEightctlConfig();
  if (cfg.email && cfg.password) {
    return { email: cfg.email, password: cfg.password, source: 'eightctl' };
  }

  throw new Error('No credentials found. Provide --email/--password, set EIGHT_SLEEP_EMAIL/EIGHT_SLEEP_PASSWORD, or configure ~/.config/eightctl/config.yaml');
}
