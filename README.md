# NSPC Marketplace

Internal marketplace webapp for the [NSPC](https://robertsspaceindustries.com/en/orgs/NSPC) Star Citizen org. Members sign in with Discord (must be in the org server with the member role) and post listings — ore, commodities, gear, services, anything tradable in-game (no ships: ship sales aren't possible in-verse). Pricing is flexible: an aUEC price, barter terms, or both. Trades settle in-game / over Discord; the app tracks the deal.

## Features

- **Listings** — WTS and WTB, ten loot-based categories (Ore, Gems, Commodities, Weapons, Armor, Components, Consumables, Rare finds, Services, Other), up to 6 images, quantity/barter fields, 30-day expiry with renew
- **Subtypes** — Weapons (pistol → sniper, plus attachment types: optic/barrel/underbarrel/magazine), Armor (helmet, core, undersuit, full set…), Components (quantum drive, shield generator, ship gun, mining head…), Consumables, and Gems (hadanite → glacosite) each have a subtype select on the posting form and a matching filter dropdown on their browse tab
- **Ore depth** — ore listings carry structured data: ore type (Quantanium → Tin, incl. Pyro's Stileron/Riccite), raw vs refined, and an exact amount stored in cSCU (100 cSCU = 1 SCU) so sub-SCU refinery lots list cleanly. Unit price (aUEC/SCU) is computed everywhere, ore type + state filters appear on the Ore tab, listings can sort by aUEC/SCU, and Trends shows a realized aUEC/SCU ore index from completed sales
- **Offers** — members send an offer (price and/or message) on a listing; the owner accepts or declines. Accepting marks the listing sold to that member and records the price. `/offers` is the inbox (received + sent), with a pending count in the topbar
- **Auctions** — a sell listing can enable bidding: public bids, each must beat the top bid. The owner can remove any bid (bidders can retract their own) and accept one to close the sale
- **Reverse auctions** — a WTB listing can enable bidding too: members publicly offer to supply and each ask must undercut the lowest; the buyer removes/accepts asks the same way
- **Ratings** — after a completed trade, buyer and seller rate each other (1–5 stars + comment); averages show on seller cards and profiles
- **Watchlist** — heart a listing to track it under `/favorites`
- **Trends** — `/trends`: open/sold counts, 30-day aUEC volume, per-category stats, recent sales, top traders, most-watched
- **Profiles** — `/users/[id]`: ratings received, trade counts, open listings
- **Browse** — search, category tabs, price range, sorting (newest / price / ending soon)

## Stack

- **Next.js 15** (App Router, TypeScript) — front and back in one codebase
- **SQLite** (better-sqlite3) + [Drizzle ORM](https://orm.drizzle.team) — single file DB, no database server to run
- **Hand-rolled Discord OAuth** — sign in with Discord; membership in the org server is checked through the user-consented `guilds.members.read` scope, so **no bot and no server permissions are needed**. Sessions are HMAC-signed cookies from `node:crypto`; no auth library.

## Setup

### 1. Discord application (no server ownership needed)

1. https://discord.com/developers/applications → **New Application** (on your own account)
2. **OAuth2** tab → copy **Client ID**; **Reset Secret** → copy **Client Secret**
3. Same tab → **Redirects** → add `http://localhost:3000/auth/discord/callback`
4. In the Discord client: Settings → Advanced → **Developer Mode** on
5. Right-click the org server icon → **Copy Server ID** → `DISCORD_GUILD_ID`
6. Optional role gate: open your profile in the server → right-click a role → **Copy Role ID**

### 2. Environment

```sh
cp .env.example .env
# set AUTH_SECRET (`openssl rand -hex 32`) + the DISCORD_* values
```

### 3. Run

```sh
npm install
npm run db:push        # creates ./data/nspc.db and applies the schema
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What |
|---|---|
| `npm run dev` | dev server with hot reload |
| `npm run db:push` | push Drizzle schema to the SQLite file |
| `npm run build` / `npm start` | production build / serve |
| `npm run typecheck` | TypeScript check |

## How auth works

1. "Sign in with Discord" → OAuth (`identify guilds.members.read`), hand-rolled in `src/lib/discord.ts` + `src/app/auth/discord/*` — ~150 lines, no library
2. The callback asks Discord for *the signing-in user's own* membership in `DISCORD_GUILD_ID` (`/users/@me/guilds/{id}/member`). Not a member → rejected. This is user-consented, so it works without a bot or any server permission
3. Optional: `DISCORD_MEMBER_ROLE_ID` restricts sign-in to holders of that role; `DISCORD_ADMIN_ROLE_ID` maps admins from a role. With no admin role set, the **first** person to sign in becomes admin; promote others with:
   `sqlite3 data/nspc.db "update users set is_admin=1 where username='Name';"`
4. Sessions are `<userId>.<expiry>.<hmac>` cookies signed with `AUTH_SECRET` — no session store

## Code map

- `src/db/schema.ts` — DB schema: users, listings, offers, bids, favorites, ratings (run `npm run db:push` after changes)
- `src/lib/auth.ts` — session token signing; `src/lib/discord.ts` — OAuth helpers; `src/app/auth/discord/*` — sign-in routes
- `src/app/actions.ts` — server actions (listings, offers, bids, favorites, ratings; zod-validated)
- `src/lib/` — queries: `listings`, `offers`, `bids`, `ratings`, `stats` (trends), `users`
- `src/app/*/page.tsx` — screens (server components)
- `src/components/` — UI pieces (client components where interactive)

## Deploying (VPS)

Any small VPS works (Hetzner CX22 / DigitalOcean basic droplet). One-time setup:

1. **DNS**: point a domain/subdomain (e.g. `market.example.com`) at the VPS IP (A record)
2. **VPS**: install Docker (`curl -fsSL https://get.docker.com | sh`), clone this repo
3. **Discord app**: add a second OAuth2 redirect: `https://market.example.com/auth/discord/callback`
4. **Env**: `cp .env.example .env`, set a fresh `AUTH_SECRET`, the `DISCORD_*` values, and `DOMAIN` (prod section). The SQLite file lives on the `appdata` volume (`/data/nspc.db`).
5. Start:

```sh
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec app npm run db:push
```

Caddy fetches HTTPS certificates automatically. To update later: `git pull && docker compose -f docker-compose.prod.yml up -d --build` (rerun `db:push` after schema changes).

**Backups** (recommended cron, daily — uses SQLite's online backup, safe while the app runs):

```sh
docker compose -f docker-compose.prod.yml exec -T app node -e "require('better-sqlite3')('/data/nspc.db').backup('/data/backup-$(date +%F).db')"
docker cp $(docker compose -f docker-compose.prod.yml ps -q app):/data/backup-$(date +%F).db .
```

## Future ideas

- Bot posts new listings / accepted offers to a Discord channel
- Image uploads (currently URL fields)
- Auction end times with auto-accept of the top bid
