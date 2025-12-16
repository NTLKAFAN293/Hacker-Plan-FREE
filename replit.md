# Discord Bot Dashboard

## Overview
A Discord bot with a web dashboard similar to ProBot.io. Users can control the bot through the dashboard after authenticating via Discord DM verification.

## Project Structure
```
├── src/
│   ├── app/                    # Next.js pages
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── guild/         # Guild management endpoints
│   │   │   └── user/          # User endpoints
│   │   ├── dashboard/         # Dashboard pages
│   │   └── page.tsx           # Login page
│   ├── bot/                   # Discord bot
│   │   ├── commands/          # Bot commands
│   │   ├── events/            # Event handlers
│   │   └── index.ts           # Bot entry point
│   └── db/                    # Database schema and connection
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.js
└── drizzle.config.ts
```

## Features
1. **Authentication**: DM-based verification (user enters Discord username, receives code via DM)
2. **Dashboard**: Shows servers where user has Administrator permission
3. **Admin Commands**: timeout, ban, kick, warn, mute, unmute with customizable aliases
4. **Protection**: Anti-link (via AutoMod), Anti-bot (kick bots on join)

## Tech Stack
- Discord.js v14
- Next.js 14 (React)
- PostgreSQL with Drizzle ORM
- TypeScript
- TailwindCSS

## Environment Variables
- DATABASE_URL: PostgreSQL connection string
- DISCORD_BOT_TOKEN: Discord bot token
- DISCORD_CLIENT_ID: Discord application client ID
- DISCORD_CLIENT_SECRET: Discord OAuth2 client secret

## Running the Project
- Development: `npm run dev` (runs both bot and web dashboard)
- Bot only: `npm run bot`
- Web only: `npm run web`

## Database
Uses Drizzle ORM with PostgreSQL. Run `npm run db:push` to sync schema.

## User Preferences
- Language: Arabic (RTL interface)
- Style: Discord-like dark theme

## Recent Changes
- Initial project setup (Dec 16, 2025)
