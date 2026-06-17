# MyMessage — Master Project Plan v2.0

> **Document Purpose:** This is the single source of truth and Master AI Prompt document for building **MyMessage** — a scalable, decoupled, production-ready real-time messaging web application. Provide this document (or the relevant Part) to your AI code-generation agent (Antigravity, Cursor, or similar) as the foundational blueprint.
>
> **Architecture Philosophy:** Frontend and Backend are fully decoupled repositories. Nothing is hardcoded — every credential, URL, and feature flag lives in environment variables. Services behind abstraction interfaces are swappable with a single env change.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Mindmap](#2-tech-stack--mindmap)
3. [System Architecture Diagram](#3-system-architecture-diagram)
4. [Data Architecture](#4-data-architecture)
5. [Storage Abstraction Layer](#5-storage-abstraction-layer)
6. [Real-time Architecture (Pusher + Redis)](#6-real-time-architecture-pusher--redis)
7. [API Contract Reference](#7-api-contract-reference)
8. [Backend — NestJS Master Prompt](#8-backend--nestjs-master-prompt)
9. [Frontend — Next.js Master Prompt](#9-frontend--nextjs-master-prompt)
10. [Environment Variables](#10-environment-variables)
11. [Deployment Guide](#11-deployment-guide)
12. [README Templates](#12-readme-templates)

---

## 1. Project Overview

**MyMessage** is a premium real-time messaging web application with an Apple iMessage-inspired aesthetic. It is built from scratch as a fully decoupled system — a Next.js frontend and a NestJS backend, communicating only via REST API and Pusher Channels.

### Core Design Goals

| Goal | Implementation |
|---|---|
| Zero Hardcoding | All keys, URLs, and flags live in `.env` |
| Swappable Storage | `IStorageProvider` interface — switch Cloudinary → S3 via one env var |
| Scalable Data Design | Conversation-first MongoDB model, indexed for O(1) chat list queries |
| Ephemeral State in Redis | Online status and typing indicators in Redis (TTL-based, not DB) |
| Auth Everywhere | Every NestJS endpoint guarded by Clerk JWT verification |
| Production Ready | Global error filter, validation pipes, logging, CORS, rate limiting |

---

## 2. Tech Stack & Mindmap

```
MyMessage
│
├── FRONTEND (Vercel)
│   ├── Framework     → Next.js 15+ (App Router, TypeScript)
│   ├── Styling       → Tailwind CSS v4
│   ├── State         → Zustand (with localStorage persist middleware)
│   ├── Auth UI       → Clerk Next.js SDK (@clerk/nextjs)
│   ├── Real-time     → Pusher-JS (Client SDK)
│   ├── HTTP          → Axios (with Clerk token interceptor)
│   ├── Toasts        → React Hot Toast
│   └── Icons         → Lucide React
│
├── BACKEND (Railway / Render)
│   ├── Framework     → NestJS (Express adapter, TypeScript)
│   ├── Auth Guard    → Clerk Backend SDK (@clerk/backend) JWT verification
│   ├── ORM           → Prisma → PostgreSQL
│   ├── ODM           → Mongoose → MongoDB
│   ├── Real-time     → Pusher Server SDK
│   ├── Cache         → Redis via ioredis (Upstash)
│   ├── Uploads       → Multer + IStorageProvider (abstracted)
│   └── Validation    → class-validator + class-transformer
│
├── DATABASES
│   ├── PostgreSQL    → Neon (user profiles, synced from Clerk)
│   └── MongoDB       → MongoDB Atlas (conversations, messages)
│
├── EPHEMERAL STORE
│   └── Redis         → Upstash (online presence, typing indicators)
│
├── STORAGE
│   └── Cloudinary    → Default provider (swappable to S3, ImageKit)
│
└── DEPLOYMENT
    ├── Vercel        → Next.js frontend
    ├── Railway       → NestJS backend
    ├── Neon          → PostgreSQL
    ├── MongoDB Atlas → MongoDB
    └── Upstash       → Redis
```

---

## 3. System Architecture Diagram

```mermaid
graph TD
    subgraph FE ["Frontend — Vercel (Next.js 15)"]
        UI[React Components / Tailwind CSS]
        Zustand[Zustand Stores]
        PusherClient[Pusher-JS Client]
        ClerkUI[Clerk UI SDK]
        AxiosClient[Axios + Token Interceptor]
    end

    subgraph BE ["Backend — Railway (NestJS)"]
        ClerkGuard[ClerkAuthGuard - JWT verify]
        WebhookCtrl[/webhooks/clerk]
        UsersCtrl[/users]
        ConvCtrl[/conversations]
        MsgCtrl[/messages]
        PresenceCtrl[/presence]
        MediaCtrl[/media]
        PusherAuth[/pusher/auth]

        PrismaService[Prisma Service]
        MongoService[Mongoose Service]
        RedisService[Redis Service]
        PusherService[Pusher Server Service]
        StorageService[Storage Service - IStorageProvider]
    end

    subgraph External ["External Services"]
        ClerkCloud[Clerk Platform]
        PusherCloud[Pusher Channels]
        CloudinaryCloud[Cloudinary CDN]
        NeonDB[(Neon PostgreSQL)]
        AtlasDB[(MongoDB Atlas)]
        UpstashRedis[(Upstash Redis)]
    end

    %% Clerk Auth Flow
    ClerkUI <-->|Session / JWT| ClerkCloud
    ClerkCloud -->|Webhook: user.created / updated / deleted| WebhookCtrl
    WebhookCtrl -->|upsert / delete user profile| PrismaService --> NeonDB

    %% Secured API Requests
    AxiosClient -->|REST + Bearer JWT| ClerkGuard
    ClerkGuard -->|Verified userId attached to req| UsersCtrl & ConvCtrl & MsgCtrl & PresenceCtrl & MediaCtrl

    %% Conversations & Messages
    ConvCtrl --> MongoService
    MsgCtrl --> MongoService --> AtlasDB
    MsgCtrl -->|Trigger new-message event| PusherService --> PusherCloud
    PusherCloud -->|Push to private-user-{id} channel| PusherClient
    PusherClient -->|Update conversations & messages| Zustand --> UI

    %% Presence (Online / Typing)
    PresenceCtrl --> RedisService --> UpstashRedis
    PresenceCtrl -->|Trigger typing-start / typing-stop| PusherService

    %% Media
    MediaCtrl --> StorageService --> CloudinaryCloud
    CloudinaryCloud -->|Optimized URL| MsgCtrl

    %% Pusher Channel Auth
    PusherClient -->|POST /pusher/auth + Bearer JWT| PusherAuth
    PusherAuth --> PusherService
```

---

## 4. Data Architecture

The data is split across three stores, each chosen for what it does best.

---

### 4.1 PostgreSQL — User Profiles (Prisma on NestJS)

**Purpose:** Structured relational data synced from Clerk. Single source of truth for user identity and preferences.

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id          String   @id @default(cuid())
  clerkId     String   @unique
  email       String   @unique
  fullName    String
  profilePic  String   @default("")

  // All user preferences in a flexible JSON column.
  // Typed via TypeScript interface — no rigid DB column per preference.
  // This means adding new preference fields = zero migrations.
  preferences Json     @default("{}")

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("users")
}
```

**`preferences` JSON shape (enforced by TypeScript interface, not a DB constraint):**

```typescript
// types/user.types.ts
export interface UserPreferences {
  theme: {
    mode: 'dark' | 'light';
    accent: 'blue' | 'green' | 'purple' | 'pink' | string;
  };
  wallpaper: {
    selectedId: string; // 'default' | 'preset-1' | custom uuid
    custom: Array<{
      id: string;
      url: string;
      publicId: string; // for storage provider deletion
      name: string;
    }>;
  };
  sounds: {
    keystroke: string;    // sound id or 'none'
    notification: string; // sound id or 'none'
    background: string;   // ambient track id or 'none'
    custom: Array<{
      id: string;
      url: string;
      publicId: string;
      name: string;
      type: 'keystroke' | 'notification' | 'background';
    }>;
  };
}
```

---

### 4.2 MongoDB — Conversations & Messages (Mongoose on NestJS)

**Purpose:** Flexible document store for all chat data. The conversation-first model is designed exactly how production messaging apps work — no full message table scans to build a chat list.

#### Conversation Schema

```typescript
// mongoose/schemas/conversation.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Conversation extends Document {

  // Always stored as sorted([userId1, userId2]) — prevents duplicate conversations.
  // Index enforces uniqueness.
  @Prop({ type: [String], required: true })
  participants: string[]; // Clerk user IDs

  @Prop({
    type: {
      text: { type: String, default: null },
      mediaType: { type: String, enum: ['image', 'video', null], default: null },
      senderId: { type: String, required: true },
      createdAt: { type: Date, required: true },
    },
    default: null,
  })
  lastMessage: {
    text: string | null;
    mediaType: 'image' | 'video' | null;
    senderId: string;
    createdAt: Date;
  } | null;

  // Map of userId -> unread count. Incremented on new message, reset to 0 on read.
  @Prop({ type: Map, of: Number, default: {} })
  unreadCounts: Map<string, number>;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

// Indexes:
// 1. Fetch all conversations for a user, sorted by latest activity.
ConversationSchema.index({ participants: 1, updatedAt: -1 });
// 2. Prevent duplicate DM conversations between the same two users.
ConversationSchema.index({ participants: 1 }, { unique: true });
```

#### Message Schema

```typescript
// mongoose/schemas/message.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Message extends Document {

  @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true })
  conversationId: Types.ObjectId;

  @Prop({ required: true })
  senderId: string; // Clerk user ID

  @Prop({ type: String, default: null })
  text: string | null;

  @Prop({
    type: {
      url: { type: String, required: true },
      publicId: { type: String, required: true }, // for storage provider deletion
      type: { type: String, enum: ['image', 'video'], required: true },
      width: { type: Number, default: null },
      height: { type: Number, default: null },
      duration: { type: Number, default: null }, // seconds, for video
    },
    default: null,
  })
  media: {
    url: string;
    publicId: string;
    type: 'image' | 'video';
    width: number | null;
    height: number | null;
    duration: number | null;
  } | null;

  // Array of Clerk user IDs who have seen this message.
  @Prop({ type: [String], default: [] })
  readBy: string[];
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Index: Paginated message fetching for a conversation, newest first.
MessageSchema.index({ conversationId: 1, createdAt: -1 });
```

#### Query Flow (how fetching works end-to-end)

```
Step 1 — Load Chat List:
  GET /conversations
  → db.conversations.find({ participants: userId }).sort({ updatedAt: -1 })
  → Returns array with lastMessage + unreadCounts populated
  → Cost: ONE indexed query, regardless of total message count

Step 2 — Open a Conversation:
  GET /conversations/:id
  → Verify userId is in conversation.participants
  → Return conversation metadata (partner info resolved from /users)

Step 3 — Load Messages:
  GET /messages/:conversationId?cursor=<lastMessageId>&limit=30
  → db.messages.find({ conversationId }).sort({ createdAt: -1 }).limit(30)
  → Cursor-based pagination — no offset scans
  → Returns { messages, nextCursor }

Step 4 — Send a Message:
  POST /messages
  → (optional) Upload media via StorageService → get URL + publicId
  → db.messages.create({ conversationId, senderId, text, media })
  → db.conversations.findByIdAndUpdate(id, { lastMessage, $inc: { unreadCounts.receiverId: 1 }, updatedAt: now })
  → Trigger Pusher event on private-user-{receiverId}
  → Return created message
```

---

### 4.3 Redis — Ephemeral State (ioredis + Upstash)

**Purpose:** Real-time, short-lived data that should NEVER pollute the database. TTL-based expiry means no cleanup jobs needed.

#### Key Design

```
# Online Presence
# Refreshed by frontend heartbeat every 20s. Auto-expires at 30s → user goes offline naturally.
KEY:   user:online:{clerkId}
VALUE: "1"
TTL:   30 seconds

# Typing Indicator
# Set when user starts typing, expires automatically after 3s.
# Frontend does NOT need to explicitly send "stop typing" — it just stops re-setting the key.
KEY:   typing:{conversationId}:{clerkId}
VALUE: "1"
TTL:   3 seconds

# Unread Badge Count (optional cache layer — avoids MongoDB aggregate on every load)
KEY:   unread:{clerkId}
VALUE: "{total_unread_count}"
TTL:   60 seconds (invalidated on new message or mark-read action)
```

#### Heartbeat Design

```
Frontend → POST /presence/heartbeat (every 20 seconds, if page is focused)
Backend  → SETEX user:online:{userId} 30 "1"
Result   → If user closes browser, key auto-expires at 30s → offline state propagates
```

---

## 5. Storage Abstraction Layer

All file uploads go through a `StorageService` that delegates to the active `IStorageProvider`. Switching from Cloudinary to S3 requires changing exactly ONE environment variable — no code changes.

### The Interface

```typescript
// storage/storage.interface.ts

export interface UploadResult {
  url: string;          // Public delivery URL
  publicId: string;     // Provider-specific ID (used for deletion and URL transforms)
  width?: number;
  height?: number;
  duration?: number;    // Video duration in seconds
  format?: string;      // e.g. 'webp', 'mp4'
  bytes?: number;
}

export interface TransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'avif' | 'auto';
  crop?: 'fill' | 'fit' | 'thumb';
}

export interface IStorageProvider {
  upload(
    file: Express.Multer.File,
    folder: string,
    options?: Record<string, unknown>,
  ): Promise<UploadResult>;

  delete(publicId: string): Promise<void>;

  // Returns an optimized URL for delivery (with transforms applied at CDN level)
  getOptimizedUrl(publicId: string, transforms?: TransformOptions): string;
}
```

### The Factory Module

```typescript
// storage/storage.module.ts
@Module({
  providers: [
    {
      provide: 'STORAGE_PROVIDER',
      useFactory: (config: ConfigService): IStorageProvider => {
        const provider = config.get<string>('STORAGE_PROVIDER', 'cloudinary');
        switch (provider) {
          case 'cloudinary': return new CloudinaryProvider(config);
          case 's3':         return new S3Provider(config);
          case 'imagekit':   return new ImageKitProvider(config);
          default:
            throw new Error(`[StorageModule] Unknown STORAGE_PROVIDER: "${provider}". Valid: cloudinary | s3 | imagekit`);
        }
      },
      inject: [ConfigService],
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
```

**To migrate from Cloudinary to AWS S3 in the future:**
1. Add the required S3 env vars (see Section 10).
2. Set `STORAGE_PROVIDER=s3`.
3. Implement `S3Provider` (stub already in codebase).
4. Redeploy backend. Done.

---

## 6. Real-time Architecture (Pusher + Redis)

NestJS backend is stateless (serverless-compatible). It triggers Pusher events via HTTP — no persistent WebSocket server needed. Pusher manages the WebSocket connections to clients.

### Channel Strategy

```
# Presence Channel — who is online globally
# Pusher manages member lists automatically on subscribe/unsubscribe
CHANNEL: presence-online-users

# Per-User Private Channel — receives incoming messages
# Each authenticated user subscribes to their own channel on app load
CHANNEL: private-user-{clerkId}

# Per-Conversation Private Channel — typing indicators, read receipts
# Subscribed when a conversation is opened, unsubscribed when closed
CHANNEL: private-conversation-{conversationId}
```

### Event Map

```
FROM BACKEND → TO CLIENT:

Channel: private-user-{clerkId}
  Event: new-message
  Payload: {
    message: MessageDocument,
    conversation: ConversationDocument,
  }

Channel: private-conversation-{conversationId}
  Event: typing-start
  Payload: { senderId: string }

  Event: typing-stop
  Payload: { senderId: string }

  Event: message-read
  Payload: { messageIds: string[], readerId: string }
```

### Pusher Auth Endpoint (NestJS)

Pusher-JS requires a backend endpoint to authenticate private and presence channel subscriptions.

```
POST /pusher/auth
Headers: Authorization: Bearer {clerk_jwt_token}
Body:    { socket_id: string, channel_name: string }

Response (private channel):
  { auth: "app_key:signature" }

Response (presence channel):
  { auth: "...", channel_data: JSON.stringify({ user_id, user_info }) }
```

This endpoint is protected by `ClerkAuthGuard` — only authenticated users can subscribe to private channels.

---

## 7. API Contract Reference

All endpoints except `/webhooks/clerk` and `/pusher/auth` require `Authorization: Bearer {clerk_jwt_token}`.

### Users

| Method | Path | Description |
|---|---|---|
| GET | `/users` | List all users (for new conversation discovery) |
| GET | `/users/me` | Get authenticated user's profile + preferences |
| GET | `/users/:clerkId` | Get a specific user's public profile |
| PATCH | `/users/me/preferences` | Update theme, wallpaper, sound preferences |

### Conversations

| Method | Path | Description |
|---|---|---|
| GET | `/conversations` | Get authenticated user's conversation list (sorted by updatedAt DESC) |
| POST | `/conversations` | Create or get existing DM conversation with a user |
| PATCH | `/conversations/:id/read` | Mark all messages in conversation as read (reset unreadCount) |

### Messages

| Method | Path | Description |
|---|---|---|
| GET | `/messages/:conversationId` | Get paginated messages. Query: `?cursor=<msgId>&limit=30` |
| POST | `/messages` | Send a message (text and/or media upload via multipart/form-data) |
| DELETE | `/messages/:id` | Delete own message (also removes from storage if media) |

### Presence

| Method | Path | Description |
|---|---|---|
| POST | `/presence/heartbeat` | Refresh online status TTL in Redis |
| POST | `/presence/typing` | Set typing indicator. Body: `{ conversationId, isTyping: boolean }` |
| GET | `/presence/online` | Get array of currently online Clerk user IDs |

### Media

| Method | Path | Description |
|---|---|---|
| POST | `/media/upload` | Upload wallpaper or sound file to storage provider |
| DELETE | `/media/:publicId` | Delete a file from storage provider by publicId |

### Webhooks & Auth

| Method | Path | Description |
|---|---|---|
| POST | `/webhooks/clerk` | Clerk webhook receiver (svix-verified, no auth guard) |
| POST | `/pusher/auth` | Pusher channel authentication (ClerkAuthGuard) |

---

## 8. Backend — NestJS Master Prompt

> **Instructions:** Run this prompt in a **fresh, empty directory** in your AI agent for the backend repository. This will generate the complete NestJS backend service.

---

```
You are an expert backend AI engineer. Build a complete, production-ready NestJS REST API
for a real-time messaging application called "MyMessage". This is a backend-only service
running on Railway/Render. It communicates with a separate Next.js frontend.

════════════════════════════════════════
TECH STACK (use exactly these)
════════════════════════════════════════
- NestJS (Express adapter) + TypeScript
- Prisma ORM → PostgreSQL (Neon) — for user profiles
- Mongoose ODM → MongoDB (Atlas) — for conversations and messages
- ioredis → Upstash Redis — for online presence and typing indicators
- Pusher Server SDK — for broadcasting real-time events to frontend
- @clerk/backend — for JWT verification in ClerkAuthGuard
- svix — for Clerk webhook signature verification
- Multer — for file upload handling (memory storage)
- Cloudinary SDK — default storage provider (behind IStorageProvider interface)
- class-validator + class-transformer — for all DTOs
- @nestjs/config + Joi — for env loading and schema validation
- @nestjs/throttler — for rate limiting
- Helmet — for security headers
- Winston or @nestjs/common Logger — for structured logging

════════════════════════════════════════
ABSOLUTE RULES (non-negotiable)
════════════════════════════════════════
1. ZERO hardcoding — every credential, URL, and flag lives in environment variables.
2. Every endpoint (except POST /webhooks/clerk and POST /pusher/auth) is protected by ClerkAuthGuard.
3. All incoming data goes through DTOs with class-validator decorators.
4. A GlobalExceptionFilter returns consistent error shape:
   { statusCode, message, error, timestamp, path }
5. A GlobalValidationPipe with whitelist:true and forbidNonWhitelisted:true.
6. CORS is configured to accept only FRONTEND_URL from env.
7. All storage operations go through IStorageProvider — never call Cloudinary SDK directly in controllers or services.
8. Conversation participant arrays are always sorted before create/query to prevent duplicates.
9. Message pagination is cursor-based (not offset-based).
10. Redis keys follow the schema defined in the architecture plan — never store conversations or messages in Redis.

════════════════════════════════════════
DIRECTORY STRUCTURE — build this exactly
════════════════════════════════════════

src/
├── main.ts                            # Bootstrap: global pipes, filters, helmet, cors, throttler
├── app.module.ts                      # Root module — imports all feature modules
│
├── common/
│   ├── filters/
│   │   └── http-exception.filter.ts   # Global: consistent { statusCode, message, error, timestamp, path }
│   ├── guards/
│   │   └── clerk-auth.guard.ts        # Verifies Clerk JWT via @clerk/backend verifyToken()
│   │                                  # Attaches userId (sub claim) to request object
│   ├── interceptors/
│   │   └── logging.interceptor.ts     # Logs method, path, status, duration for every request
│   ├── decorators/
│   │   └── current-user.decorator.ts  # @CurrentUser() → extracts userId from request
│   └── dto/
│       └── pagination.dto.ts          # cursor?: string, limit?: number (default 30, max 100)
│
├── config/
│   └── config.module.ts               # @nestjs/config forRoot with Joi validation schema
│                                      # Validates all required env vars on startup — fail fast
│
├── prisma/
│   ├── prisma.service.ts              # PrismaClient wrapper — onModuleInit connects, onModuleDestroy disconnects
│   └── prisma.module.ts              # Global module export
│
├── mongoose/
│   ├── mongoose.module.ts             # MongooseModule.forRootAsync using ConfigService
│   └── schemas/
│       ├── conversation.schema.ts     # See Data Architecture section for full schema
│       └── message.schema.ts          # See Data Architecture section for full schema
│
├── redis/
│   ├── redis.service.ts               # ioredis client — get, set, setex, del, exists, keys
│   └── redis.module.ts                # Global module
│
├── pusher/
│   ├── pusher.service.ts              # Pusher SDK wrapper — trigger(channel, event, data)
│   │                                  # authenticate(socketId, channelName, userData?) for /pusher/auth
│   └── pusher.module.ts               # Global module
│
├── storage/
│   ├── storage.interface.ts           # IStorageProvider: upload(), delete(), getOptimizedUrl()
│   ├── storage.service.ts             # Delegates to injected IStorageProvider
│   ├── storage.module.ts              # Factory: reads STORAGE_PROVIDER env, instantiates correct provider
│   └── providers/
│       ├── cloudinary.provider.ts     # Cloudinary SDK implementation
│       └── s3.provider.ts             # AWS S3 stub (throws NotImplemented until filled in)
│
├── webhooks/
│   ├── clerk/
│   │   ├── clerk-webhook.controller.ts  # POST /webhooks/clerk — NO auth guard, svix-verified
│   │   └── clerk-webhook.service.ts     # user.created/updated → Prisma upsert
│   │                                    # user.deleted → Prisma delete
│   └── webhooks.module.ts
│
├── users/
│   ├── users.controller.ts            # GET /users, GET /users/me, GET /users/:clerkId
│   │                                  # PATCH /users/me/preferences
│   ├── users.service.ts               # Prisma queries. mergePreferences() deep-merges preference JSON.
│   ├── dto/
│   │   └── update-preferences.dto.ts  # Partial nested DTO for preferences shape
│   └── users.module.ts
│
├── conversations/
│   ├── conversations.controller.ts    # GET /conversations, POST /conversations
│   │                                  # PATCH /conversations/:id/read
│   ├── conversations.service.ts       # findOrCreate DM (sort participants, upsert)
│   │                                  # markAsRead() resets unreadCounts[userId] to 0
│   ├── dto/
│   │   └── create-conversation.dto.ts # { participantId: string } (the other user's clerkId)
│   └── conversations.module.ts
│
├── messages/
│   ├── messages.controller.ts         # GET /messages/:conversationId, POST /messages
│   │                                  # DELETE /messages/:id
│   ├── messages.service.ts            # createMessage flow:
│   │                                  #   1. Upload media if present (StorageService)
│   │                                  #   2. Save Message to MongoDB
│   │                                  #   3. Update Conversation.lastMessage + unreadCounts
│   │                                  #   4. Trigger Pusher new-message on private-user-{receiverId}
│   │                                  #   5. Return message
│   ├── dto/
│   │   ├── send-message.dto.ts        # { conversationId, text?, file? } — at least one required
│   │   └── get-messages.dto.ts        # Extends PaginationDto
│   └── messages.module.ts
│
├── presence/
│   ├── presence.controller.ts         # POST /presence/heartbeat
│   │                                  # POST /presence/typing
│   │                                  # GET /presence/online
│   ├── presence.service.ts            # heartbeat() → SETEX user:online:{id} 30 "1"
│   │                                  # setTyping() → SETEX typing:{convId}:{id} 3 "1" + Pusher trigger
│   │                                  # getOnlineUsers() → KEYS user:online:* (paginated)
│   └── presence.module.ts
│
├── media/
│   ├── media.controller.ts            # POST /media/upload (multipart/form-data)
│   │                                  # DELETE /media/:publicId
│   ├── media.service.ts               # Delegates to StorageService
│   └── media.module.ts
│
└── pusher-auth/
    ├── pusher-auth.controller.ts      # POST /pusher/auth — ClerkAuthGuard protects this
    └── pusher-auth.module.ts

prisma/
└── schema.prisma                      # User model as defined in Data Architecture

scripts/
└── clean-all.ts                       # CLI: wipes all MongoDB docs, all PostgreSQL rows,
                                       #      purges Cloudinary folder, deletes all Clerk users
                                       # Usage: npx tsx scripts/clean-all.ts --all
                                       # Use @clerk/backend, Prisma, Mongoose, Cloudinary SDK

════════════════════════════════════════
KEY IMPLEMENTATION DETAILS
════════════════════════════════════════

ClerkAuthGuard:
  Import { createClerkClient } from '@clerk/backend'
  Use verifyToken(token, { secretKey: CLERK_SECRET_KEY }) to validate the JWT.
  Extract the `sub` claim as userId. Attach to request.userId.
  Return 401 if token is missing, expired, or invalid.

Clerk Webhook Verification:
  Use the `svix` package: new Webhook(CLERK_WEBHOOK_SECRET).verify(rawBody, headers)
  Read rawBody as Buffer (use express.raw({ type: 'application/json' }) for this route).
  Only process event after verification. Return 400 on signature failure.
  Events to handle: user.created, user.updated, user.deleted

Conversation Uniqueness:
  const sorted = [userId1, userId2].sort();
  await ConversationModel.findOneAndUpdate(
    { participants: { $all: sorted, $size: 2 } },
    { $setOnInsert: { participants: sorted, unreadCounts: {}, lastMessage: null } },
    { upsert: true, new: true }
  );

Typing Indicator Flow:
  POST /presence/typing { conversationId, isTyping: boolean }
  If isTyping === true:
    await redis.setex(`typing:${conversationId}:${userId}`, 3, '1')
    pusher.trigger(`private-conversation-${conversationId}`, 'typing-start', { senderId: userId })
  If isTyping === false:
    await redis.del(`typing:${conversationId}:${userId}`)
    pusher.trigger(`private-conversation-${conversationId}`, 'typing-stop', { senderId: userId })

Config Validation (Joi schema in config.module.ts):
  Validate on startup: NODE_ENV, PORT, DATABASE_URL, MONGODB_URI, REDIS_URL,
  CLERK_SECRET_KEY, CLERK_WEBHOOK_SECRET, PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET,
  PUSHER_CLUSTER, STORAGE_PROVIDER, FRONTEND_URL, and all relevant storage provider keys.
  App refuses to start if any required variable is missing.

Build the complete, production-ready codebase. Every file should be clean, modular, and
well-commented TypeScript. Include a .env.example with every required variable documented.
```

---

## 9. Frontend — Next.js Master Prompt

> **Instructions:** Run this prompt in a **second fresh empty directory** in your AI agent for the frontend repository. The backend should be running and its base URL available as an env variable.

---

```
You are an expert frontend AI engineer. Build a complete, production-ready Next.js 15
web application for a real-time messaging app called "MyMessage". This is a frontend-only
application — it communicates exclusively with a separate NestJS backend REST API and
Pusher Channels. There is no database access, no Prisma, and no server-side business logic here.

════════════════════════════════════════
TECH STACK (use exactly these)
════════════════════════════════════════
- Next.js 15 (App Router, TypeScript)
- Tailwind CSS v4
- Zustand (with persist middleware for localStorage)
- @clerk/nextjs — handles all auth UI (SignIn, SignUp, UserButton)
- pusher-js — Pusher client for real-time subscriptions
- Axios — configured instance with Clerk token interceptor
- React Hot Toast — toast notifications
- Lucide React — icons
- Outfit + Inter — fonts via next/font/google

════════════════════════════════════════
ABSOLUTE RULES (non-negotiable)
════════════════════════════════════════
1. ZERO hardcoding — all API URLs, Pusher keys, and Clerk keys from env vars.
2. Every Axios request automatically includes Authorization: Bearer {clerk_jwt_token}.
   Use Axios interceptors — never manually attach the header per-request.
3. No direct database access of any kind.
4. All /chat routes protected by Clerk's middleware (redirect to /auth if unauth).
5. Mobile-first responsive — sidebar on mobile only when no chat is open;
   chat panel only when a conversation is selected.
6. Apple glassmorphism aesthetic — backdrop-blur, transparent panels, smooth transitions.
7. Theme (dark/light + accent color) and sound preferences are applied as CSS custom
   properties on :root by ThemeProvider. Components never hardcode colors.
8. Zustand stores use the persist middleware to survive page refreshes.
9. Never use <form> HTML elements — use onClick / onChange handlers.

════════════════════════════════════════
DIRECTORY STRUCTURE — build this exactly
════════════════════════════════════════

app/
├── layout.tsx                         # ClerkProvider wraps everything.
│                                      # ThemeProvider + WallpaperProvider inside.
│                                      # Toaster from react-hot-toast.
│                                      # Font variables injected via next/font/google.
│
├── page.tsx                           # Simple redirect: if auth → /chat, else → /auth
│
├── auth/
│   └── page.tsx                       # Clerk SignIn + SignUp UI. Single page with tabs.
│                                      # Styled to match the app's glassmorphism aesthetic.
│
└── chat/
    ├── layout.tsx                     # Two-panel layout: ChatSidebar (left) + outlet (right)
    │                                  # On mount: initialize Pusher, subscribe to channels,
    │                                  # start heartbeat interval.
    ├── page.tsx                       # Welcome/empty state when no conversation is selected.
    └── [conversationId]/
        └── page.tsx                   # Renders ChatHeader + MessageList + ChatComposer.
                                       # On mount: fetch messages for this conversation.
                                       # Subscribe to private-conversation-{id} Pusher channel.

components/
├── chat/
│   ├── ChatSidebar.tsx                # Left panel. Shows:
│   │                                  # - Clerk UserButton + user name at top
│   │                                  # - Search bar (filters both tabs client-side)
│   │                                  # - Tabs: "Chats" (conversations) | "Users" (all users)
│   │                                  # - ConversationItem list in Chats tab
│   │                                  # - User list with "Start Chat" button in Users tab
│   │                                  # - Online dot on each avatar based on onlineUsers Set
│   │
│   ├── ConversationItem.tsx           # Single row: avatar + name + lastMessage preview + time + unread badge
│   │
│   ├── ChatHeader.tsx                 # Right panel top bar:
│   │                                  # - Back button (mobile only)
│   │                                  # - Partner avatar + name + "Online"/"Last seen" status
│   │                                  # - Settings gear icon → opens SettingsModal
│   │
│   ├── MessageList.tsx                # Scrollable feed. Groups messages by date.
│   │                                  # Auto-scrolls to bottom on new messages.
│   │                                  # Infinite scroll (load more) at top of list.
│   │                                  # Shows TypingIndicator when partner is typing.
│   │
│   ├── MessageBubble.tsx              # Individual message. Sent (right, accent color) vs
│   │                                  # received (left, neutral). Shows image/video if media.
│   │                                  # Shows timestamp on hover/tap.
│   │
│   ├── ChatComposer.tsx              # Bottom input area:
│   │                                  # - Text input (triggers keystroke sound on keydown)
│   │                                  # - Emoji picker button
│   │                                  # - File attach button (image/video only)
│   │                                  # - Send button (disabled if empty)
│   │                                  # - Media preview before send with remove button
│   │                                  # - Calls useTyping hook on input change
│   │
│   └── TypingIndicator.tsx            # Animated three-dot bounce shown in MessageList
│                                      # when partner is typing (from Pusher event).
│
├── settings/
│   ├── SettingsModal.tsx              # Full-screen overlay modal with three tabs.
│   │                                  # Triggered by gear icon in ChatHeader.
│   │
│   ├── ThemeTab.tsx                   # Dark/Light mode toggle (switch).
│   │                                  # Accent color swatches:
│   │                                  # iMessage Blue, Spotify Green, Slack Purple, Sakura Pink.
│   │                                  # Clicking updates useSettingsStore and CSS vars.
│   │
│   ├── BackdropTab.tsx                # Preset wallpaper thumbnails (3-4 options + None).
│   │                                  # Upload custom wallpaper → POST /media/upload.
│   │                                  # Custom wallpapers shown with hover delete button.
│   │                                  # All selections persist to backend via PATCH /users/me/preferences.
│   │
│   └── SoundsTab.tsx                  # Three sections: Keystrokes | Alerts | Background.
│                                      # Each has a "None (Mute)" option at top of list.
│                                      # Built-in options listed as radio-style rows.
│                                      # Upload custom sound file per category.
│                                      # Play preview on hover/click.
│
├── ui/
│   ├── Avatar.tsx                     # Renders profile pic. Optional green OnlineDot overlay.
│   ├── OnlineDot.tsx                  # Small green animated pulse dot.
│   └── LoadingSpinner.tsx             # Spinner for async states.
│
└── providers/
    ├── ThemeProvider.tsx              # Reads useSettingsStore.theme.
    │                                  # Applies to document.documentElement:
    │                                  # - data-theme="dark"|"light" (Tailwind dark mode)
    │                                  # - --color-accent: {hex} (from accent preset map)
    │                                  # - --color-sent-bubble: var(--color-accent)
    │                                  # - --color-received-bubble: based on theme mode
    │
    └── WallpaperProvider.tsx          # Reads useSettingsStore.wallpaper.selectedId.
                                       # Applies wallpaper as CSS background to .chat-frame element.
                                       # Resolves preset id → image path, or custom → stored URL.

store/
├── useAuthStore.ts                    # Shape:
│                                      #   authUser: UserProfile | null
│                                      #   onlineUsers: Set<string>  (Clerk IDs)
│                                      #   pusherInstance: Pusher | null
│                                      # Actions:
│                                      #   initializeAuth()  → fetch GET /users/me
│                                      #   initializePusher() → create Pusher client,
│                                      #                         subscribe to presence-online-users
│                                      #   addOnlineUser(id), removeOnlineUser(id)
│                                      # NOT persisted (rebuilt on every mount)
│
├── useChatStore.ts                    # Shape:
│                                      #   conversations: Conversation[]
│                                      #   messages: Record<conversationId, Message[]>
│                                      #   selectedConversationId: string | null
│                                      #   isLoadingMessages: boolean
│                                      #   nextCursor: Record<conversationId, string | null>
│                                      # Actions:
│                                      #   fetchConversations()
│                                      #   selectConversation(id) → fetches messages
│                                      #   loadMoreMessages(convId) → cursor pagination
│                                      #   sendMessage({ conversationId, text, file })
│                                      #   handleIncomingMessage(message, conversation)
│                                      #   markConversationAsRead(convId)
│                                      # NOT persisted
│
└── useSettingsStore.ts                # Shape:
                                       #   theme: { mode, accent }
                                       #   wallpaper: { selectedId, custom[] }
                                       #   sounds: { keystroke, notification, background, custom[] }
                                       # All actions: setThemeMode, setAccent, setWallpaper,
                                       #   addCustomWallpaper, removeCustomWallpaper,
                                       #   setSound, addCustomSound, removeCustomSound
                                       # PERSISTED via zustand/middleware persist to localStorage.
                                       # On change: sync to backend PATCH /users/me/preferences.

hooks/
├── usePusher.ts                       # Manages Pusher subscriptions lifecycle.
│                                      # Subscribes on mount, unsubscribes on unmount.
│                                      # Binds event handlers from useChatStore.
│
├── useSound.ts                        # Returns { playKeystroke, playNotification, playAmbient, stopAmbient }
│                                      # Lazily creates Audio elements on first user interaction.
│                                      # Reads active sound IDs from useSettingsStore.
│                                      # Ambient track loops at 0.2 volume.
│                                      # Respects 'none' → silently no-ops.
│
├── useTyping.ts                       # Accepts conversationId.
│                                      # Debounces (500ms) then calls POST /presence/typing.
│                                      # Sends isTyping: false on blur or 2s idle.
│
└── usePresence.ts                     # Sets up setInterval (every 20s) calling POST /presence/heartbeat.
                                       # Clears interval on unmount / user logs out.

lib/
├── axios.ts                           # Creates Axios instance with baseURL = NEXT_PUBLIC_API_URL.
│                                      # Request interceptor: await getToken() from useAuth()
│                                      #   → sets Authorization: Bearer {token} on every request.
│                                      # Response interceptor: handles 401 → redirect to /auth.
│
└── utils.ts                           # formatRelativeTime(date) → "2m ago", "Yesterday", etc.
                                       # formatFileSize(bytes) → "2.4 MB"
                                       # cn(...classes) → clsx/tailwind-merge helper
                                       # ACCENT_COLORS map: { blue: '#2196F3', green: '#1DB954', ... }
                                       # WALLPAPER_PRESETS: array of { id, name, url }
                                       # SOUND_PRESETS: { keystroke[], notification[], background[] }

types/
├── user.types.ts                      # UserProfile, UserPreferences (match backend shape)
├── conversation.types.ts              # Conversation, LastMessage, UnreadCounts
├── message.types.ts                   # Message, MediaAttachment
└── settings.types.ts                  # ThemePreset, WallpaperEntry, SoundEntry, SoundCategory

public/
├── sounds/
│   ├── keystroke-default.mp3          # Subtle mechanical key click
│   ├── keystroke-soft.mp3             # Soft tap
│   ├── notify-default.mp3             # Classic iMessage-style ding
│   ├── notify-subtle.mp3              # Quiet chime
│   └── ambient-lofi.mp3               # Background lo-fi loop
└── wallpapers/
    ├── wallpaper-blue-gradient.jpg
    ├── wallpaper-dark-blur.jpg
    └── wallpaper-nature.jpg

════════════════════════════════════════
KEY IMPLEMENTATION DETAILS
════════════════════════════════════════

Axios Interceptor (lib/axios.ts):
  The interceptor must call Clerk's getToken() inside the request interceptor.
  Since this is called outside React, use the global clerk object:
    import { auth } from '@clerk/nextjs/server' in server components,
    or in client: const { getToken } = useAuth() passed through a context.
  Pattern: Create a setAuthToken(token) setter that the Pusher/auth init calls once,
  and use a token getter in the interceptor. Update on Clerk session changes.

Pusher Initialization (useAuthStore.initializePusher):
  const pusher = new Pusher(NEXT_PUBLIC_PUSHER_KEY, {
    cluster: NEXT_PUBLIC_PUSHER_CLUSTER,
    channelAuthorization: {
      endpoint: `${NEXT_PUBLIC_API_URL}/pusher/auth`,
      transport: 'ajax',
      headers: { Authorization: `Bearer ${clerkToken}` },
    },
  });
  Subscribe to 'presence-online-users' presence channel.
  Bind pusher:member_added → addOnlineUser(member.id)
  Bind pusher:member_removed → removeOnlineUser(member.id)
  Subscribe to `private-user-${authUser.clerkId}` private channel.
  Bind 'new-message' → useChatStore.handleIncomingMessage(data)
  Also play notification sound via useSound.playNotification()
  if data.message.senderId !== authUser.clerkId.

Glassmorphism Tailwind pattern (apply to sidebar and settings panels):
  className="bg-white/10 dark:bg-black/20 backdrop-blur-xl border border-white/20
             dark:border-white/10 rounded-2xl shadow-2xl"

Message Bubble Styling:
  Sent:     bg-[var(--color-sent-bubble)] text-white rounded-[18px_18px_4px_18px]
  Received: bg-white/15 dark:bg-white/10 text-foreground rounded-[18px_18px_18px_4px]

Build the complete, polished frontend. Every component should be clean, well-commented
TypeScript. Include a .env.local.example with every required variable documented.
```

---

## 10. Environment Variables

### Backend — `.env` (NestJS)

```env
# ── App ────────────────────────────────────────────────────────────────────
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# ── PostgreSQL (Neon) ──────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:password@host.neon.tech/mymessage?sslmode=require"

# ── MongoDB (Atlas) ────────────────────────────────────────────────────────
MONGODB_URI="mongodb+srv://user:password@cluster.mongodb.net/mymessage?retryWrites=true&w=majority"

# ── Redis (Upstash) ────────────────────────────────────────────────────────
REDIS_URL="rediss://default:your_password@your-host.upstash.io:6380"

# ── Clerk ──────────────────────────────────────────────────────────────────
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...

# ── Pusher (Server) ────────────────────────────────────────────────────────
PUSHER_APP_ID=your_app_id
PUSHER_KEY=your_key
PUSHER_SECRET=your_secret
PUSHER_CLUSTER=your_cluster

# ── Storage ────────────────────────────────────────────────────────────────
# Set to 'cloudinary', 's3', or 'imagekit'. Determines which provider class is used.
STORAGE_PROVIDER=cloudinary

# Cloudinary (used when STORAGE_PROVIDER=cloudinary)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=mymessage        # Base folder for all uploaded files

# AWS S3 (used when STORAGE_PROVIDER=s3) — leave empty if not using S3
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=
AWS_S3_BASE_URL=                   # e.g. https://your-bucket.s3.amazonaws.com

# ImageKit (used when STORAGE_PROVIDER=imagekit) — leave empty if not using ImageKit
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=
```

### Frontend — `.env.local` (Next.js)

```env
# ── Clerk ──────────────────────────────────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/auth
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/auth
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/chat
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/chat

# ── Pusher (Client) ────────────────────────────────────────────────────────
NEXT_PUBLIC_PUSHER_KEY=your_key
NEXT_PUBLIC_PUSHER_CLUSTER=your_cluster

# ── Backend API ─────────────────────────────────────────────────────────────
# Local development
NEXT_PUBLIC_API_URL=http://localhost:3001
# Production: set to your deployed Railway/Render URL
# NEXT_PUBLIC_API_URL=https://mymessage-backend.railway.app
```

---

## 11. Deployment Guide

### Step 1 — Provision Databases & Services

| Service | Steps |
|---|---|
| **Neon (PostgreSQL)** | Create project → Create database `mymessage` → Copy `DATABASE_URL` |
| **MongoDB Atlas** | Create cluster → Create database `mymessage` → Whitelist `0.0.0.0/0` (or Railway IPs) → Copy `MONGODB_URI` |
| **Upstash (Redis)** | Create database → Select TLS/SSL → Copy `REDIS_URL` (starts with `rediss://`) |
| **Clerk** | Create application → Enable Email + Google login → Copy `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` |
| **Pusher** | Create Channels app → Enable "Private Channels" + "Presence Channels" → Copy all 4 credentials |
| **Cloudinary** | Create free account → Copy Cloud Name, API Key, API Secret |

### Step 2 — Deploy Backend to Railway

1. Push the NestJS backend repo to GitHub.
2. In Railway: **New Project** → **Deploy from GitHub** → select the backend repo.
3. Add all backend env vars in Railway's Variables tab.
4. Set the start command: `npx prisma migrate deploy && node dist/main.js`
5. Note the generated domain, e.g. `https://mymessage-backend.up.railway.app`.

### Step 3 — Configure Clerk Webhook

1. In Clerk Dashboard → **Webhooks** → **Add Endpoint**.
2. URL: `https://mymessage-backend.up.railway.app/webhooks/clerk`
3. Subscribe to: `user.created`, `user.updated`, `user.deleted`
4. Copy the **Signing Secret** → set as `CLERK_WEBHOOK_SECRET` in Railway.

### Step 4 — Deploy Frontend to Vercel

1. Push the Next.js frontend repo to GitHub.
2. In Vercel: **Add New Project** → Import from GitHub.
3. Add all frontend env vars, setting `NEXT_PUBLIC_API_URL` to the Railway backend URL.
4. Deploy.

### Step 5 — Verify End-to-End

- [ ] Sign up → Clerk webhook fires → user appears in PostgreSQL
- [ ] Open two browser tabs as different users → both show online
- [ ] Send a message → appears in real-time without refresh
- [ ] Type in composer → typing indicator appears in partner's window
- [ ] Upload an image → delivered via Cloudinary CDN URL
- [ ] Change theme accent → persists after page refresh

---

## 12. README Templates

### Backend README (`mymessage-backend/README.md`)

```markdown
# MyMessage — Backend (NestJS)

Production-ready REST API and real-time event broker for the MyMessage platform.

## Stack
NestJS · TypeScript · Prisma + PostgreSQL (Neon) · Mongoose + MongoDB (Atlas)
· Redis (Upstash) · Pusher Server · Cloudinary · Clerk Backend SDK

## Prerequisites
Node.js v20+, npm or pnpm

## Local Setup
1. `git clone <repo> && cd mymessage-backend`
2. `npm install`
3. Copy `.env.example` to `.env` and fill in all variables
4. `npx prisma migrate dev --name init`
5. `npm run start:dev`

Backend runs on http://localhost:3001

## Key Scripts
- `npm run start:dev`     — development with hot reload
- `npm run build`         — compile TypeScript to dist/
- `npm run start:prod`    — production server
- `npx prisma studio`     — visual database browser
- `npx tsx scripts/clean-all.ts --all`  — wipe all data (dev only)

## Environment
See `.env.example` for all required variables with documentation.
Switching storage providers: set STORAGE_PROVIDER=s3 (or cloudinary/imagekit).
```

### Frontend README (`mymessage-frontend/README.md`)

```markdown
# MyMessage — Frontend (Next.js)

Apple-inspired real-time messaging UI. Connects to the MyMessage NestJS backend.

## Stack
Next.js 15 · TypeScript · Tailwind CSS v4 · Zustand · Clerk Next.js SDK · Pusher-JS

## Prerequisites
Node.js v20+, npm or pnpm. Backend must be running (local or deployed).

## Local Setup
1. `git clone <repo> && cd mymessage-frontend`
2. `npm install`
3. Copy `.env.local.example` to `.env.local` and fill in all variables
4. `npm run dev`

Frontend runs on http://localhost:3000

## Key Scripts
- `npm run dev`       — development server
- `npm run build`     — production build
- `npm run start`     — serve production build

## Theming
Theme, wallpaper, and sound preferences are persisted in localStorage via Zustand.
CSS custom properties (--color-accent, etc.) are applied by ThemeProvider on :root.
```

---

*MyMessage Architecture Plan — v2.0 | Authored June 2026*
*Replace the old iMessage Plan.md with this document as the single source of truth.*
