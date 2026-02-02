#!/usr/bin/env node
import chalk from 'chalk';
import { Command } from 'commander';
import inquirer from 'inquirer';
import ora from 'ora';
import figlet from 'figlet';
import gradient from 'gradient-string';
import Table from 'cli-table3';

import { getBearerToken } from './lib/auth.js';
import { clearToken } from './lib/tokenCache.js';
import {
  usersMe,
  temperature,
  trends as trendsApi,
  deviceInfo,
  deviceOnline,
  devicePeripherals
} from './lib/api.js';
import { loadDotEnv, writeDotEnv } from './lib/env.js';

loadDotEnv();

function header() {
  const title = figlet.textSync('8sleep', { horizontalLayout: 'default' });
  console.log(gradient.pastel.multiline(title));
  console.log(chalk.dim('Unofficial Eight Sleep CLI — read-only for now.'));
}

function ok(msg: string) {
  console.log(chalk.green('✔') + ' ' + msg);
}

function warn(msg: string) {
  console.log(chalk.yellow('!') + ' ' + msg);
}

function err(msg: string) {
  console.log(chalk.red('✖') + ' ' + msg);
}

const program = new Command();
program.name('8sleep').description('Unofficial Eight Sleep CLI (read-only)').version('0.1.0');

program
  .command('login')
  .description('Fetch and cache a bearer token (read-only)')
  .option('--email <email>', 'Eight Sleep account email (overrides env/config)')
  .option('--password <password>', 'Eight Sleep account password (overrides env/config)')
  .action(async (opts: { email?: string; password?: string }) => {
    header();
    const t = await getBearerToken({ email: opts.email, password: opts.password });
    ok(`Authenticated. Token cached. Expires in ~${Math.round((t.expires_at - Date.now() / 1000) / 60)} min.`);
    if (t.userId) ok(`UserID: ${t.userId}`);
  });

program
  .command('logout')
  .description('Clear cached token')
  .action(async () => {
    header();
    await clearToken();
    ok('Token cache cleared.');
  });

program
  .command('status')
  .description('Show basic account/device status')
  .option('--email <email>', 'Eight Sleep account email (overrides env/config)')
  .option('--password <password>', 'Eight Sleep account password (overrides env/config)')
  .action(async (opts: { email?: string; password?: string }) => {
    header();
    const t = await getBearerToken({ email: opts.email, password: opts.password });
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const uid = me.data.user?.userId ?? t.userId;
    const dev = me.data.user?.currentDevice?.id;
    ok(`UserID: ${uid ?? '(unknown)'}`);
    ok(`Current device id: ${dev ?? '(none)'}`);
  });

program
  .command('temp')
  .description('Show current temperature level/state (read-only)')
  .option('--email <email>', 'Eight Sleep account email (overrides env/config)')
  .option('--password <password>', 'Eight Sleep account password (overrides env/config)')
  .action(async (opts: { email?: string; password?: string }) => {
    header();
    // ignore creds for now; token cache is shared. status/temp use the cached token.
    await getBearerToken({ email: opts.email, password: opts.password });
    await runTemp();
  });

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function defaultSleepDate() {
  // prefer yesterday as "last night" default
  return isoDate(new Date(Date.now() - 86400_000));
}

program
  .command('sleep-day')
  .description('Fetch sleep summary for a date (YYYY-MM-DD). Defaults to yesterday (last night).')
  .argument('[date]', 'Date in YYYY-MM-DD (default: yesterday)')
  .option('--email <email>', 'Eight Sleep account email (overrides env/config)')
  .option('--password <password>', 'Eight Sleep account password (overrides env/config)')
  .action(async (date: string | undefined, opts: { email?: string; password?: string }) => {
    header();
    await getBearerToken({ email: opts.email, password: opts.password });
    await runSleepDay(date ?? defaultSleepDate());
  });

program
  .command('sleep-range')
  .description('Fetch sleep summary for a date range (YYYY-MM-DD YYYY-MM-DD)')
  .argument('<from>', 'From date (YYYY-MM-DD)')
  .argument('<to>', 'To date (YYYY-MM-DD)')
  .option('--email <email>', 'Eight Sleep account email (overrides env/config)')
  .option('--password <password>', 'Eight Sleep account password (overrides env/config)')
  .action(async (from: string, to: string, opts: { email?: string; password?: string }) => {
    header();
    await getBearerToken({ email: opts.email, password: opts.password });
    await runSleepRange(from, to);
  });







program
  .command('device')
  .description('Device info (read-only)')
  .argument('<kind>', 'info|online|peripherals')
  .action(async (kind: 'info' | 'online' | 'peripherals') => {
    header();
    await getBearerToken();
    await runDevice(kind);
  });


async function runStatus() {
  const spin = ora('Fetching status…').start();
  try {
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      spin.fail('Status failed');
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    spin.succeed('Status');
    const uid = me.data.user?.userId ?? t.userId;
    const dev = me.data.user?.currentDevice?.id;
    ok(`UserID: ${uid ?? '(unknown)'}`);
    ok(`Current device id: ${dev ?? '(none)'}`);
  } catch (e) {
    spin.fail('Status failed');
    err(String(e));
    process.exitCode = 1;
  }
}

async function runTemp() {
  const spin = ora('Fetching temperature…').start();
  try {
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      spin.fail('Temperature failed');
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const uid = me.data.user?.userId ?? t.userId;
    if (!uid) {
      spin.fail('Temperature failed');
      err('Could not resolve userId.');
      process.exitCode = 1;
      return;
    }
    const temp = await temperature(t.access_token, uid);
    if (!temp.ok) {
      spin.fail('Temperature failed');
      err(`temperature failed: HTTP ${temp.error.status} ${temp.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    spin.succeed('Temperature');
    ok(`Temp level: ${temp.data.currentLevel ?? '(unknown)'}`);
    ok(`Temp state: ${(temp.data.currentState?.type ?? '(unknown)')}`);
  } catch (e) {
    spin.fail('Temperature failed');
    err(String(e));
    process.exitCode = 1;
  }
}


async function runSleepDay(date: string) {
  const spin = ora(`Fetching sleep day ${date}…`).start();
  try {
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      spin.fail('Sleep day failed');
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const uid = me.data.user?.userId ?? t.userId;
    if (!uid) {
      spin.fail('Sleep day failed');
      err('Could not resolve userId.');
      process.exitCode = 1;
      return;
    }

    const tr = await trendsApi(t.access_token, uid, { from: date, to: date });
    if (!tr.ok) {
      spin.fail('Sleep day failed');
      err(`trends failed: HTTP ${tr.error.status} ${tr.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }

    const day = (tr.data.days ?? [])[0];
    if (!day) {
      spin.succeed('Sleep day');
      warn(`No sleep data for ${date}`);
      return;
    }

    spin.succeed('Sleep day');

    const d: any = day;

    const table = new Table({
      head: [chalk.cyan('Metric'), chalk.cyan('Value')],
      style: { head: [], border: [] }
    });

    const hours = (sec: any) => {
      const n = Number(sec);
      if (!Number.isFinite(n)) return undefined;
      return Math.round((n / 3600) * 100) / 100;
    };

    table.push(
      ['Date', String(d.day ?? date)],
      ['Score', d.score ?? '(n/a)'],
      ['Sleep duration (h)', hours(d.sleepDurationSeconds) ?? '(n/a)'],
      ['TNT', d.tnt ?? '(n/a)'],
      ['Heart rate', d.heartRate ?? '(n/a)'],
      ['Respiratory rate', d.respiratoryRate ?? '(n/a)'],
      ['Latency asleep (min)', d.latencyAsleepSeconds != null ? Math.round(Number(d.latencyAsleepSeconds) / 60) : '(n/a)'],
      ['Latency out of bed (min)', d.latencyOutSeconds != null ? Math.round(Number(d.latencyOutSeconds) / 60) : '(n/a)']
    );

    console.log(table.toString());

    // Stages (best-effort)
    if (Array.isArray(d.stages) && d.stages.length) {
      const stageTable = new Table({
        head: [chalk.magenta('Stage'), chalk.magenta('Hours')],
        style: { head: [], border: [] }
      });
      for (const st of d.stages) {
        stageTable.push([String(st?.stage ?? '?'), hours(st?.duration) ?? '(n/a)']);
      }
      console.log(stageTable.toString());
    }
  } catch (e) {
    spin.fail('Sleep day failed');
    err(String(e));
    process.exitCode = 1;
  }
}

async function runSleepRange(from: string, to: string) {
  const spin = ora(`Fetching sleep range ${from} → ${to}…`).start();
  try {
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      spin.fail('Sleep range failed');
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const uid = me.data.user?.userId ?? t.userId;
    if (!uid) {
      spin.fail('Sleep range failed');
      err('Could not resolve userId.');
      process.exitCode = 1;
      return;
    }

    const tr = await trendsApi(t.access_token, uid, { from, to, tz: 'local' });
    if (!tr.ok) {
      spin.fail('Sleep range failed');
      err(`trends failed: HTTP ${tr.error.status} ${tr.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }

    const days = tr.data.days ?? [];
    spin.succeed('Sleep range');
    ok(`Days returned: ${days.length}`);

    // Best-effort stats
    const scores = days
      .map((d: any) => d?.score)
      .filter((x: any) => typeof x === 'number') as number[];
    if (scores.length) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      ok(`Avg score: ${Math.round(avg * 10) / 10}`);
    }
  } catch (e) {
    spin.fail('Sleep range failed');
    err(String(e));
    process.exitCode = 1;
  }
}







async function runDevice(kind: 'info' | 'online' | 'peripherals') {
  const label = kind === 'info' ? 'Device info' : kind === 'online' ? 'Device online' : 'Device peripherals';
  const spin = ora(`Fetching ${label}…`).start();
  try {
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      spin.fail(`${label} failed`);
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const dev = me.data.user?.currentDevice?.id;
    if (!dev) {
      spin.fail(`${label} failed`);
      err('Could not resolve device id.');
      process.exitCode = 1;
      return;
    }

    const res = kind === 'info' ? await deviceInfo(t.access_token, dev) : kind === 'online' ? await deviceOnline(t.access_token, dev) : await devicePeripherals(t.access_token, dev);

    if (!res.ok) {
      spin.fail(`${label} failed`);
      err(`${kind} failed: HTTP ${res.error.status} ${res.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }

    spin.succeed(label);
    console.log(chalk.dim(JSON.stringify(res.data, null, 2)));
  } catch (e) {
    spin.fail(`${label} failed`);
    err(String(e));
    process.exitCode = 1;
  }
}


async function ensureCredentialsOrPromptAndSaveEnv(): Promise<void> {
  // "Has credentials" means: getBearerToken can succeed.
  // If it fails due to missing creds, prompt and write .env.
  try {
    await getBearerToken();
    return;
  } catch (e) {
    const msg = String(e);
    const looksLikeMissingCreds = msg.includes('No credentials found') || msg.includes('Missing email/password');
    if (!looksLikeMissingCreds) throw e;
  }

  warn('No credentials found. Let\'s set them up.');
  const creds = await inquirer.prompt<{ email: string; password: string }>([
    { type: 'input', name: 'email', message: 'Eight Sleep email', default: process.env.EIGHT_SLEEP_EMAIL || process.env.EIGHTCTL_EMAIL || '' },
    { type: 'password', name: 'password', message: 'Eight Sleep password', mask: '*' }
  ]);

  await writeDotEnv({ email: creds.email, password: creds.password });
  // reload env into process
  loadDotEnv();

  // validate once
  await getBearerToken({ email: creds.email, password: creds.password });
  ok('Saved credentials to .env');
}

program
  .command('interactive')
  .alias('menu')
  .description('Interactive menu (prompts)')
  .action(async () => {
    header();

    // First thing: ensure creds exist; if they do, show status.
    try {
      await ensureCredentialsOrPromptAndSaveEnv();
      await runStatus();
    } catch (e) {
      err(String(e));
      process.exitCode = 1;
      return;
    }

    // Then: menu loop
    while (true) {
      const hasEnvCreds = Boolean(process.env.EIGHT_SLEEP_EMAIL && process.env.EIGHT_SLEEP_PASSWORD);
      const ans = await inquirer.prompt<{ action: string }>([
        {
          type: 'list',
          name: 'action',
          message: 'What do you want to do?',
          choices: [
            { name: 'Status (users/me)', value: 'status' },
            { name: 'Temperature (read-only)', value: 'temp' },
            { name: 'Sleep day (pick date)', value: 'sleepday' },
            { name: 'Sleep range (pick from/to)', value: 'sleeprange' },
            { name: 'Device (info/online/peripherals)', value: 'device' },
            { name: hasEnvCreds ? 'Update credentials (writes .env)' : 'Set credentials (writes .env)', value: 'login' },
            { name: 'Logout (clear cached token)', value: 'logout' },
            { name: 'Exit', value: 'exit' }
          ]
        }
      ]);

      if (ans.action === 'exit') return;

      if (ans.action === 'logout') {
        await clearToken();
        ok('Token cache cleared.');
        continue;
      }

      if (ans.action === 'login') {
        const creds = await inquirer.prompt<{ email: string; password: string }>([
          { type: 'input', name: 'email', message: 'Email', default: process.env.EIGHT_SLEEP_EMAIL || process.env.EIGHTCTL_EMAIL || '' },
          { type: 'password', name: 'password', message: 'Password', mask: '*' }
        ]);
        // Save to .env for convenience
        await writeDotEnv({ email: creds.email, password: creds.password });
        loadDotEnv();

        const spin = ora('Logging in…').start();
        try {
          await getBearerToken({ email: creds.email, password: creds.password });
          spin.succeed('Login OK. Token cached.');
        } catch (e) {
          spin.fail('Login failed');
          err(String(e));
          process.exitCode = 1;
        }
        continue;
      }

      if (ans.action === 'status') {
        await runStatus();
        continue;
      }

      if (ans.action === 'temp') {
        await runTemp();
        continue;
      }

      if (ans.action === 'sleepday') {
        // Fetch last 7 days list so you can scroll-select, but still allow manual entry.
        const t = await getBearerToken();
        const me = await usersMe(t.access_token);
        const uid = me.ok ? (me.data.user?.userId ?? t.userId) : t.userId;

        let choices: { name: string; value: string }[] = [];
        if (uid) {
          const to = isoDate(new Date());
          const from = isoDate(new Date(Date.now() - 6 * 86400_000));
          const tr = await trendsApi(t.access_token, uid, { from, to });
          if (tr.ok) {
            const days = tr.data.days ?? [];
            // Prefer returned days; fall back to computed date list.
            choices = (days as any[])
              .map((d) => ({ name: String(d?.day ?? ''), value: String(d?.day ?? '') }))
              .filter((x) => x.value && x.value.length === 10);
          }
        }
        if (!choices.length) {
          choices = Array.from({ length: 7 }, (_, i) => {
            const dt = new Date(Date.now() - i * 86400_000);
            const s = isoDate(dt);
            return { name: s, value: s };
          });
        }

        const q = await inquirer.prompt<{ mode: 'pick' | 'type'; date: string }>([
          {
            type: 'list',
            name: 'mode',
            message: 'How do you want to choose the date?',
            choices: [
              { name: 'Pick from recent days', value: 'pick' },
              { name: 'Type a date', value: 'type' }
            ]
          },
          {
            type: 'list',
            name: 'date',
            message: 'Pick a day',
            choices,
            when: (a) => a.mode === 'pick'
          },
          {
            type: 'input',
            name: 'date',
            message: 'Date (YYYY-MM-DD)',
            default: defaultSleepDate(),
            when: (a) => a.mode === 'type'
          }
        ]);

        await runSleepDay(q.date);
        continue;
      }

      if (ans.action === 'sleeprange') {
        const q = await inquirer.prompt<{ from: string; to: string }>([
          { type: 'input', name: 'from', message: 'From (YYYY-MM-DD)', default: new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10) },
          { type: 'input', name: 'to', message: 'To (YYYY-MM-DD)', default: new Date().toISOString().slice(0, 10) }
        ]);
        await runSleepRange(q.from, q.to);
        continue;
      }

      if (ans.action === 'device') {
        const q = await inquirer.prompt<{ kind: 'info' | 'online' }>([
          {
            type: 'list',
            name: 'kind',
            message: 'Which device endpoint?',
            choices: [
              { name: 'Info', value: 'info' },
              { name: 'Online', value: 'online' },
              { name: 'Peripherals', value: 'peripherals' }
            ]
          }
        ]);
        await runDevice(q.kind);
        continue;
      }
    }
  });

program
  .command('doctor')
  .description('Quick checks for config + auth, with optional interactive guidance')
  .option('-i, --interactive', 'prompt to run login')
  .action(async (opts: { interactive?: boolean }) => {
    header();
    if (!opts.interactive) {
      warn('Tip: run with --interactive for a quick guided auth test.');
      return;
    }
    const ans = await inquirer.prompt<{ go: boolean }>([
      {
        type: 'confirm',
        name: 'go',
        message: 'Attempt a login now (will call Eight Sleep auth endpoint once)?',
        default: false
      }
    ]);
    if (!ans.go) return;
    try {
      await getBearerToken();
      ok('Login OK.');
    } catch (e) {
      err(String(e));
      process.exitCode = 1;
    }
  });

await program.parseAsync(process.argv);
