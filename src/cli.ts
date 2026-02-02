#!/usr/bin/env node
import chalk from 'chalk';
import { Command } from 'commander';
import inquirer from 'inquirer';

import { getBearerToken } from './lib/auth.js';
import { clearToken } from './lib/tokenCache.js';
import { usersMe, temperature } from './lib/api.js';

function header() {
  console.log(chalk.cyan.bold('8sleep') + chalk.dim(' — unofficial Eight Sleep CLI'));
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
  .action(async () => {
    header();
    const t = await getBearerToken();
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
  .action(async () => {
    header();
    const t = await getBearerToken();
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
  .action(async () => {
    header();
    const t = await getBearerToken();
    const me = await usersMe(t.access_token);
    if (!me.ok) {
      err(`users/me failed: HTTP ${me.error.status} ${me.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    const uid = me.data.user?.userId ?? t.userId;
    if (!uid) {
      err('Could not resolve userId.');
      process.exitCode = 1;
      return;
    }
    const temp = await temperature(t.access_token, uid);
    if (!temp.ok) {
      err(`temperature failed: HTTP ${temp.error.status} ${temp.error.bodySnippet}`);
      process.exitCode = 1;
      return;
    }
    ok(`Temp level: ${temp.data.currentLevel ?? '(unknown)'}`);
    ok(`Temp state: ${(temp.data.currentState?.type ?? '(unknown)')}`);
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
