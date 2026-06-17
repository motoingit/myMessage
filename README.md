# MyMessage 💬

A modern real-time messaging platform inspired by iMessage and Telegram.

Built as a fully decoupled architecture with a Next.js frontend and NestJS backend, designed for scalability, maintainability, and production deployment.

---

## Vision

MyMessage aims to provide a premium messaging experience with:

- Real-time messaging
- Presence indicators
- Typing indicators
- Media sharing
- Theme customization
- Wallpaper customization
- Sound customization
- Scalable architecture
- Cloud-native deployment

The project is designed around separation of concerns, allowing frontend and backend to evolve independently while communicating through a stable API contract.

---

## Architecture

```text
Frontend (Next.js)
        │
        ▼
REST API + Pusher
        │
        ▼
Backend (NestJS)
        │
 ┌──────┼──────┐
 ▼      ▼      ▼

PostgreSQL  MongoDB  Redis
(Users)    (Chats)  (Presence)
```

---

## Repository Structure

```text
myMessage/

├── frontend/
│   └── Next.js Application
│
├── backend/
│   └── NestJS Application
│
├── Plan.md
├── .gitignore
└── README.md
```

---

## Technology Stack

### Frontend

- Next.js 15
- TypeScript
- Tailwind CSS v4
- Zustand
- Clerk
- Pusher Client

### Backend

- NestJS
- TypeScript
- Prisma
- Mongoose
- Redis
- Pusher Server
- Clerk Backend SDK

### Databases

- PostgreSQL (Neon)
- MongoDB Atlas
- Redis (Upstash)

### Storage

- ImageKit

### Deployment

- Vercel (Frontend)
- Railway / Render (Backend)

---

## Design Principles

### Zero Hardcoding

All credentials, URLs and configuration values are stored in environment variables.

### Swappable Infrastructure

Services are abstracted behind interfaces whenever possible.

Examples:

```text
Cloudinary → ImageKit (for now) → S3
Pusher     → Alternative Realtime Provider
```

Changing providers should require minimal code changes.

### Production First

The project is designed with:

- Validation
- Logging
- Error Handling
- Security Headers
- Rate Limiting
- CI/CD

from day one.

---

## Development Workflow

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on:

```text
http://localhost:3000
```

---

### Backend

```bash
cd backend
npm install
npm run start:dev
```

Runs on:

```text
http://localhost:3001
```

---

## Docker

Frontend:

```bash
cd frontend
docker build -t mymessage-frontend .
```

Backend:

```bash
cd backend
docker build -t mymessage-backend .
```

---

## Deployment Strategy

### Frontend

Provider:

```text
Vercel
```

Root Directory:

```text
frontend
```

### Backend

Provider:

```text
Railway
or
Render (for now)
```

Root Directory:

```text
backend
```

---

## Documentation

Core planning documents:

- Plan.md

---

## Roadmap

### Phase 1

- Authentication
- User Sync
- Conversations
- Messaging

### Phase 2

- Typing Indicators
- Online Presence
- Read Receipts

### Phase 3

- Media Uploads
- Themes
- Wallpapers
- Sounds

### Phase 4

- Groups
- Voice Notes
- Search
- Notifications

---

## License

Currently under active development.

All rights reserved unless otherwise specified.