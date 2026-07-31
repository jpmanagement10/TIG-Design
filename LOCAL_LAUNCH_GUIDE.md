# 🚀 TigDesign — Local Launch Guide

> **Quick Summary**: Complete step-by-step instructions to setup, configure, and launch TigDesign locally on Windows/macOS/Linux.

---

## 📋 Prerequisites

Before starting, ensure you have installed:
- **Node.js**: `v18.17.0` or higher ([Download Node.js](https://nodejs.org/))
- **npm** (comes with Node) or **bun** / **pnpm**
- **PostgreSQL Database**: Either a local PostgreSQL instance or a free cloud database on [Neon.tech](https://neon.tech)

---

## 🛠️ Step-by-Step Local Launch

### Step 1: Open Terminal & Navigate to Project
Open PowerShell, Command Prompt, or Git Bash and navigate to the project directory:

```bash
cd "c:\Users\developer\OneDrive\Desktop\vibe code projets\TigDesign\Tig-Design-nextjs-canva\nextjs-canva-clone-master"
```

---

### Step 2: Install Dependencies
Run the package manager install command:

```bash
npm install
```

---

### Step 3: Environment Setup (`.env.local`)
Create your local `.env.local` configuration file from the provided template:

```powershell
# PowerShell
Copy-Item .env.example .env.local
```

```bash
# Git Bash / Linux / macOS
cp .env.example .env.local
```

#### Minimum Required Environment Variables in `.env.local`:
```env
# Database Connection (Neon or local Postgres)
DATABASE_URL="postgresql://neondb_owner:npg_ofF8A2tHZEOB@ep-little-term-atarb8ob-pooler.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

# NextAuth Authentication Secrets
AUTH_SECRET="your-super-secret-auth-key-change-this"
NEXTAUTH_SECRET="your-super-secret-auth-key-change-this"

# Local Server URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

### Step 4: Database Migration & Seeding
To sync the PostgreSQL database schema and seed initial design taxonomies:

```bash
# Push database migrations
npx drizzle-kit migrate

# Seed AI models & categories (optional)
npx tsx scripts/seed-nvidia-models.ts
```

---

### Step 5: Launch Development Server

Run the development server command:

```bash
npm run dev
```

Once started, open your browser and navigate to:
👉 **[http://localhost:3000](http://localhost:3000)** (or `http://localhost:3001` if port 3000 is occupied).

---

## 📜 Complete Terminal Command Cheatsheet

| Task | Command | Description |
|---|---|---|
| **Start App** | `npm run dev` | Launches Next.js dev server on `http://localhost:3000` |
| **Production Build** | `npm run build` | Compiles & typechecks app for production |
| **Start Production** | `npm start` | Runs production build locally |
| **Inspect DB UI** | `npm run db:studio` | Opens visual database inspector at `http://local.drizzle.studio` |
| **Generate Migrations** | `npx drizzle-kit generate` | Generates SQL migrations from `schema.ts` |
| **Apply Migrations** | `npx drizzle-kit migrate` | Applies SQL migrations to database |
| **Run Kernel Test** | `npm run test:kernel` | Verifies server kernel & dependency injection container |

---

## 🔍 Visual Database Inspector (Drizzle Studio)

To inspect database records (Users, Projects, Design Briefs, AI Generations, Orders) in a visual Web UI:

```bash
npm run db:studio
```
👉 Opens **[http://local.drizzle.studio](http://local.drizzle.studio)**

---

## ⚡ Troubleshooting & Common Gotchas

1. **Port 3000 in use**:
   Next.js will automatically pick port `3001`. Ensure your `.env.local` sets `NEXT_PUBLIC_APP_URL="http://localhost:3001"`.

2. **Database Connection Errors**:
   Verify `DATABASE_URL` in `.env.local` is correct and accessible from your network.

3. **Authentication Redirect Loops**:
   Ensure `AUTH_SECRET` and `NEXT_PUBLIC_APP_URL` are defined in `.env.local`.

---

> **Document Status**: Active & Updated for TigDesign Next.js Stack.
