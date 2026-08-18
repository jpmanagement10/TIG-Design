@AGENTS.md

# TIG-Design: Product & Architecture Guide

## What this platform is

A **credit-based, AI-assisted design request marketplace**. Customers buy
credits, submit design requests through a guided wizard (logo, banner,
poster, social post, UI/UX, etc.), an AI pipeline produces a first draft,
and a human designer (routed by specialization) refines, revises, and
delivers the final asset. Admins run the operation — payments, credit
ledger, designer assignment, QA, reporting — from `/admin`.

Not a marketing site, not a from-scratch MVP: the credit/order/designer/
revision model, the AI generation pipeline, and a Fabric.js canvas editor
are already built. Check `src/db/schema.ts` and
`src/app/api/[[...route]]/` before assuming something needs creating.

## Actual tech stack

Planning docs may recommend Supabase/Cloudinary — **that is not what's
implemented**, and migrating would rewrite a working system. Real stack:

| Concern         | Choice                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | Next.js 16 (Turbopack), App Router                                                                                                                                   |
| API layer       | Hono, single catch-all at `src/app/api/[[...route]]/route.ts`, typed RPC client at `@/lib/hono`                                                                      |
| Database        | Neon Postgres (`@neondatabase/serverless`)                                                                                                                           |
| ORM             | Drizzle — `src/db/schema.ts` is the domain source of truth                                                                                                           |
| Auth            | NextAuth v5, split config: `auth.config.ts`+`auth.edge.ts` (edge-safe, no DB, used by `middleware.ts`) vs `auth.ts` (full, DB-backed, used by API/server components) |
| Payments        | Stripe                                                                                                                                                               |
| Canvas editor   | Fabric.js v7                                                                                                                                                         |
| Styling         | Tailwind v4 (`@tailwindcss/postcss`), legacy `tailwind.config.ts` loaded via `@config`                                                                               |
| AI generation   | Multi-agent pipeline in `src/features/ai/orchestrator`, exposed at `/api/ai-orchestration`                                                                           |
| Platform kernel | `src/core/` — DSL/ECS "Creative Platform" runtime (see `src/core/platform.manifest.ts`); read `src/core/kernel/` before adding a competing abstraction               |

## Domain model (source of truth: `src/db/schema.ts`)

- Roles: `CUSTOMER | DESIGNER | ADMIN | WORKSPACE_OWNER | WORKSPACE_EDITOR | WORKSPACE_VIEWER`
- Order lifecycle: `SUBMITTED → ASSIGNED → IN_REVISION → DELIVERED` (or `CANCELLED`)
- Assignment: `CLAIMED → WORKING → DELIVERED`. Revision: `OPEN → RESOLVED`
- Credits are a ledger, not just a balance: every change to `users.creditBalance`
  must also write a `creditTransactions` row (`PURCHASE | BONUS | AI_GEN | AI_REGEN | DESIGNER_ORDER | REFUND`)
  or the ledger and balance drift.
- Intake is a wizard: `designCategories → wizardSteps → wizardQuestions →
questionOptions`, answered into a `design_brief`/`aiGeneration`, which becomes an `order`.
- `comments` support canvas-pinned feedback (`canvasTarget: {x, y, objectId?}`).
- `workspaces`/`roles`/`permissions` add multi-tenant RBAC on top of the
  simple customer/admin/designer model — extend it, don't parallel it.

## Gaps vs. the original proposal (roadmap, not yet built)

- Only Stripe is wired up — no Cash App / alternate payment methods.
- No confirmed auto-routing of orders to designers by specialty; assignment
  looks manual/claim-based today (`CLAIMED` status). Verify before assuming.
- No formal QA gate distinct from `IN_REVISION`/`DELIVERED`.

Don't implement these as if requested — they're proposed, not confirmed.
