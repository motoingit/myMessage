# MyMessage 💬

This repository contains **MyMessage** — a decoupled, production-ready real-time messaging application.

This document tracks the
- implementation history
- current repository structure
- upcoming roadmap
- planning documentation links

---

## 1. Previous State
Before this work began, the repository structure consisted of:
- `backend-nestjs/` containing only empty `.env` and `.gitignore` files.
- `frontend-nextjs/` containing only empty `.env` and `.gitignore` files.
- Configuration credentials collected in `.myNotes/` (Hidden).
- Database and vendor services were instantiated inline within checks and roots, lacking proper decoupling or standard module encapsulation.

---

## 2. Completed Changes

### Backend (NestJS REST API)
The NestJS backend application has been refactored into a scalable, decoupled, production-ready architecture:
* **Clean Architecture Layers**: Organized into `src/config/`, `src/infrastructure/` (Prisma PostgreSQL, MongoDB Mongoose, Upstash Redis, Pusher, Clerk, ImageKit), `src/health/`, and boilerplate features (`users`, `auth`, `conversations`, `messages`, `friendships`, `uploads`).
* **Settings & Validation**: Configured environment mapping validated at startup via Joi schemas.
* **Health Check Probes**: Parallelized health checks with 4-second timeout constraints to prevent degradations in individual services from hanging the API.
* **Standardized CommonJS**: Fixed TypeScript compilation rules for CommonJS libraries, resolving constructors and default imports.
* **Prisma Relocation**: Relocated the auto-generated Prisma Client out of `src/` to `generated/prisma/` at the project root.

### Frontend (Next.js Application)
The Next.js 15+ frontend application has been initialized and structured:
* **Boilerplate Scaffolding**: Initialized using Next.js 16/React 19, TypeScript, and Tailwind CSS v4 in the `frontend-nextjs/` folder.
* **Decoupled Folder Structure**: Organized under a `src/` directory layout containing `src/app/`, `src/features/`, `src/services/`, `src/store/`, `src/hooks/`, `src/providers/`, `src/types/`, and `src/lib/`.
* **API Client & Services**: Configured Axios client with dynamic, fresh Clerk token retrieval interceptors. Abstracted API calls into dedicated adapter modules under `src/services/`.
* **Visual Presets & Themes**: Integrated Tailwind CSS v4 with HeroUI v3 styling directives in `globals.css`. Built custom theme and wallpaper layout providers.
* **Client Routing Security**: Wired up Clerk auth proxy routing inside `src/proxy.ts` to protect workspace screens.
* **Build Verification**: Compiled and verified the production bundle using `npm run build` (succeeded with exit code 0).

---

## 3. Current Directory Structure

The refactored directory structure of the workspace is outlined below:

```text
myMessage/
├── backend-nestjs/                    # NestJS Backend Application
│   ├── generated/                     # Relocated machine-generated client files
│   │   └── prisma/
│   ├── prisma/                        # PostgreSQL User model and seeds
│   └── src/
│       ├── config/                    # Global Configuration & Validation
│       ├── health/                    # Parallelized Health Checks
│       ├── infrastructure/            # Decoupled Databases & Services Adapters
│       ├── auth/                      # Authentication logic boilerplate
│       ├── conversations/             # Conversations feature boilerplate
│       ├── friendships/               # Friendships feature boilerplate
│       ├── messages/                  # Messaging feature boilerplate
│       ├── uploads/                   # Media Uploads feature boilerplate
│       └── users/                     # Users database query services
│
├── frontend-nextjs/                   # Next.js Frontend Application
│   ├── src/
│   │   ├── app/                       # Page routing (loader, auth page, chat grid)
│   │   ├── features/                  # Domain specific components (chat feeds, settings)
│   │   ├── services/                  # Decoupled API requests (chat, users, uploads)
│   │   ├── store/                     # Zustand stores (settings, profile state)
│   │   ├── hooks/                     # Custom react logic (pusher, heartbeats, scrolling)
│   │   ├── components/                # Reusable visual widgets
│   │   ├── providers/                 # CSS custom property theme & wallpaper binders
│   │   ├── types/                     # TypeScript type models
│   │   └── lib/                       # Axios client and utilities config
│   ├── package.json                   # NPM configuration
│   ├── tsconfig.json                  # TypeScript config
│   └── proxy.ts                       # Clerk auth middleware config
│
├── .myNotes/                          # Credentials & database keys
├── Plan.md                            # Master project plan (v2.0)
└── README.md                          # Root repository documentation (This file)
```

---

## 4. Documentation & Artifacts

Refer to these details for past executions and task checklists:
* [walkthrough.md](file:///C:/Users/mohit/.gemini/antigravity-ide/brain/6e8f1597-185c-4055-8d4d-69276ca28df5/walkthrough.md) — Reconstructed frontend files created, libraries installed, and Turbopack compiler results.
* [task.md](file:///C:/Users/mohit/.gemini/antigravity-ide/brain/6e8f1597-185c-4055-8d4d-69276ca28df5/task.md) — Completed tasks tracking checklist.
* [implementation_plan.md](file:///C:/Users/mohit/.gemini/antigravity-ide/brain/6e8f1597-185c-4055-8d4d-69276ca28df5/implementation_plan.md) — Approved design patterns for the frontend layers.
* [CMD.md](file:///c:/code/MERN_Tutorial_iMessage/MyMessage/CMD.md) — Chronological history of terminal executions.

---

## 5. Upcoming Steps

1. **Backend Auth Hooks**: Setup the `/webhooks/clerk` endpoint on the NestJS backend to automatically sync user accounts to the PostgreSQL database when users register.
2. **MongoDB Schemas**: Implement Mongoose document schemas for storing messages and DMs.
3. **Pusher Gateway**: Configure socket event triggers in NestJS to push events to client channels when DMs are sent/read, typing indicators toggled, or online statuses updated.
4. **Zustand stores integration**: Wire up state handlers inside Next.js components to fetch active sidebar lists, start chats, and load scrolling message history feeds.
