<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Version gotchas hit in this codebase

- **Fabric.js v7**: no `fabric` namespace import — use named exports
  (`Canvas`, `FabricObject`, `FabricText`, `FabricImage`, `Point`, ...).
  `Image.fromURL`/`clone()`/`loadFromJSON()` are Promise-based now.
  `toJSON()` takes no args (use `toObject(props)`). `setWidth/setHeight` →
  `setDimensions()`. `getCenter()` → `getCenterPoint()`.
- **Tailwind v4**: use `@tailwindcss/postcss`, and in `globals.css` use
  `@import "tailwindcss"; @config "../../tailwind.config.ts";` — the old
  `@tailwind base/components/utilities;` + `@config` combo silently drops
  the default spacing/font-size/shadow scale (looks like "no styling").
- **Zod v4**: `z.record(z.string(), z.any())` — key schema is required now.
- **React 19 types**: no global `JSX.Element` (use `ReactElement`).
  `useRef<T>()` needs an explicit initial value.
- **Stripe**: `current_period_end` lives on `subscription.items.data[0]`,
  not on `Subscription` itself, in current API versions.

## Next.js best practices for this repo

- Default to Server Components; add `"use client"` only where interactivity
  (hooks, event handlers, Fabric canvas) actually requires it.
- New backend endpoints go through the Hono app under
  `src/app/api/[[...route]]/`, not standalone `route.ts` handlers — keeps
  one typed RPC client (`@/lib/hono`) for the frontend.
- Never import `@/auth` (the DB-backed config) from `middleware.ts` or
  anything edge-reachable — use `@/auth.edge`. A Node-only import there
  breaks the whole middleware bundle, not just auth.
- Any third-party client whose API key might be absent in dev (Stripe,
  etc.) must be lazily constructed. The catch-all router statically
  imports every route file, so one eager `throw` at module scope takes
  down *all* `/api/*` routes, not just its own.
- Validate all route input with `zValidator` + Zod; never trust `c.req.json()` raw.
- Keep secrets out of committed `.md`/`.ts` files — use `.env.local`, never hardcode.

## Node.js / data-layer best practices

- Treat `src/db/schema.ts` as the single source of truth; run
  `drizzle-kit generate` + `migrate`, never hand-edit generated SQL.
- Any credit mutation writes a `creditTransactions` row in the same
  transaction as the balance update — never update the balance alone.
- Wrap multi-step writes (assign designer + update order status, etc.) in
  a Drizzle transaction so partial failures can't corrupt state.
- Errors from route handlers go through `handleApiError` for consistent
  shape — don't hand-roll `try/catch` → raw `c.json({error})` per route.
- Prefer `async/await` with narrow `try/catch` around the fallible call,
  not around whole handler bodies — makes the actual failure point clear.
