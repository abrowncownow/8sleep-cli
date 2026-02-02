# 8sleep-cli (unofficial)

A small TypeScript CLI for Eight Sleep data (**read-only for now**).

Repo: https://github.com/abrowncownow/8sleep-cli

## Quickstart
```bash
git clone https://github.com/abrowncownow/8sleep-cli.git
cd 8sleep-cli
npm install

# interactive menu (recommended)
npm run menu

# or direct CLI (dev)
npm run dev -- status
npm run dev -- temp
npm run dev -- sleep-day

# build + run
npm run build
node dist/cli.js status
```

## Auth
Credential precedence:
1) CLI flags: `--email` / `--password`
2) Environment: `EIGHT_SLEEP_EMAIL` / `EIGHT_SLEEP_PASSWORD` (or `EIGHTCTL_EMAIL` / `EIGHTCTL_PASSWORD`)
3) Fallback: `~/.config/eightctl/config.yaml` (email/password)

You can store credentials in a local `.env` file (recommended for convenience; **never commit it**).

Caches bearer token to:
- `~/.config/8sleep/token.json`

## Commands
Automated (non-interactive):
- `8sleep login --email you@example.com --password '...'`
- `8sleep status`
- `8sleep temp`
- `8sleep sleep-day [YYYY-MM-DD]` (default: yesterday / “last night”)
- `8sleep sleep-range <from YYYY-MM-DD> <to YYYY-MM-DD>`
- `8sleep device info|online|peripherals`
- `8sleep logout`

Interactive menu:
- `8sleep interactive` (alias: `8sleep menu`)

Diagnostics:
- `8sleep doctor --interactive`

## Notes
This uses the same public mobile app client_id/client_secret that `eightctl` embeds.
Eight Sleep’s API is unofficial and may change.
