# you-are-your-own-mechanic

DIY auto repair assistant. Enter your `{year, make, model, part}` and get the tools you need (with sizes), a difficulty rating, an estimated time, and a YouTube tutorial — before you start wrenching.

## Stack

- **Mobile:** Expo + React Native + TypeScript (`apps/mobile`)
- **API:** Cloudflare Worker + TypeScript (`apps/api`)
- **Shared types:** Zod schemas (`packages/shared`)
- **Cache:** Cloudflare KV, keyed by normalized `{year}-{make}-{model}-{part}`
- **LLM:** Claude Sonnet 4.6 (structured output + prompt caching)
- **Video:** YouTube Data API v3

## Setup

```bash
pnpm install
cp .env.example .env
# fill in ANTHROPIC_API_KEY and YOUTUBE_API_KEY
```

Copy secrets into `apps/api/.dev.vars` for local Worker dev:

```bash
cp .env apps/api/.dev.vars
```

## Dev

```bash
pnpm dev:api       # Cloudflare Worker on http://localhost:8787
pnpm dev:mobile    # Expo dev server — scan the QR with Expo Go
```

## Layout

```
.
├── apps/
│   ├── api/         # Cloudflare Worker — the /api/guide endpoint
│   └── mobile/      # Expo app
├── packages/
│   └── shared/      # Zod schemas used by both client and server
├── package.json     # pnpm workspace root
└── pnpm-workspace.yaml
```
