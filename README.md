# NSPC Marketplace

Internal grey-market webapp for the [NSPC](https://robertsspaceindustries.com/en/orgs/NSPC) Star Citizen org. Members sign in with Discord (must be in the org server with the member role) and post listings — ships, ore, commodities, anything. Pricing is flexible: an aUEC price, barter terms, or both. Trades happen in-game / over Discord; the app tracks listings only.

## Stack

- **Next.js 15** (App Router, TypeScript) — front and back in one codebase
- **Postgres** + [Drizzle ORM](https://orm.drizzle.team)
- **Auth.js (next-auth v5)** — Discord OAuth for identity, org bot token for the role check. Sessions are signed JWT cookies, so no session store is needed.

## Setup

### 1. Discord application

1. Create an app at https://discord.com/developers/applications
2. **OAuth2** tab → copy Client ID + Client Secret → add redirect URL: `http://localhost:3000/api/auth/callback/discord`
3. **Bot** tab → Reset Token → copy the bot token
4. Invite the bot to the org server (OAuth2 URL generator → scope `bot`, no permissions needed)
5. With Discord developer mode on: right-click the server → Copy Server ID; right-click the member and admin roles → Copy Role ID

### 2. Environment

```sh
cp .env.example .env
# fill in the Discord values + a random AUTH_SECRET (`openssl rand -hex 32`)
```

### 3. Run

```sh
docker compose up -d   # Postgres
npm install
npm run db:push        # apply schema
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What |
|---|---|
| `npm run dev` | dev server with hot reload |
| `npm run db:push` | push Drizzle schema to Postgres |
| `npm run build` / `npm start` | production build / serve |
| `npm run typecheck` | TypeScript check |

## How auth works

1. "Sign in with Discord" → Auth.js Discord OAuth (scope: `identify` only)
2. In the `signIn` callback the server asks the Discord API (as the bot) whether that user is in `DISCORD_GUILD_ID` and has `DISCORD_MEMBER_ROLE_ID` — rejected otherwise
3. `DISCORD_ADMIN_ROLE_ID` grants admin (edit/delete any listing)
4. User row upserted in Postgres; roles re-checked on every login

## Code map

- `src/db/schema.ts` — DB schema (run `npm run db:push` after changes)
- `src/auth.ts` — Auth.js config + Discord role gate
- `src/app/actions.ts` — server actions (create/update/delete listings, zod-validated)
- `src/lib/listings.ts` — listing queries
- `src/app/*/page.tsx` — screens (server components)
- `src/components/` — UI pieces (client components where interactive)

## Deploying (VPS)

Any small VPS works (Hetzner CX22 / DigitalOcean basic droplet). One-time setup:

1. **DNS**: point a domain/subdomain (e.g. `market.example.com`) at the VPS IP (A record)
2. **VPS**: install Docker (`curl -fsSL https://get.docker.com | sh`), clone this repo
3. **Discord app**: add a second OAuth2 redirect: `https://market.example.com/api/auth/callback/discord`
4. **Env**: `cp .env.example .env`, fill in Discord values, a fresh `AUTH_SECRET`, plus `DOMAIN` and `POSTGRES_PASSWORD` (prod section). Do **not** set `DEV_FAKE_USER`.
5. Start:

```sh
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec app npm run db:push
```

Caddy fetches HTTPS certificates automatically. To update later: `git pull && docker compose -f docker-compose.prod.yml up -d --build` (rerun `db:push` after schema changes).

**Backups** (recommended cron, daily):

```sh
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U nspc nspc | gzip > backup-$(date +%F).sql.gz
```

## Future ideas

- Bot posts new listings to a Discord channel
- Image uploads (currently URL field)
- Offer/accept flow
