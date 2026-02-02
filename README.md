# 8sleep (unofficial)

A small TypeScript CLI for Eight Sleep data (read-only for now).

## Install / run (dev)
```bash
cd /home/dankturtle/projects/8sleep
npm install
npm run dev -- status
npm run dev -- temp
```

## Build
```bash
npm run build
node dist/cli.js status
```

## Auth
Reads your Eight Sleep credentials from:
- `~/.config/eightctl/config.yaml` (email/password)

Caches bearer token to:
- `~/.config/8sleep/token.json`

## Commands
- `8sleep login`
- `8sleep status`
- `8sleep temp`
- `8sleep logout`
- `8sleep doctor --interactive`

## Notes
This uses the same public mobile app client_id/client_secret that `eightctl` embeds.
Eight Sleep’s API is unofficial and may change.
