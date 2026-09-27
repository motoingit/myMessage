# Command History: MyMessage Backend Setup

This document records all commands executed during the setup, database migration, troubleshooting, and verification phases of the **MyMessage** NestJS backend.

---

## Phase 1: Research & Initialization

1. **Check NestJS CLI Help Options**
   ```bash
   npx -y @nestjs/cli new --help
   ```
   *Purpose:* Inspect parameters to initialize NestJS in the existing `backend-nestjs/` directory.

2. **Check Prisma Template Scaffolder Options**
   ```bash
   npm create prisma@latest -- --help
   ```
   *Purpose:* Understand parameters for building from the official NestJS Prisma template.

3. **Initialize the NestJS Boilerplate**
   ```bash
   npm create prisma@latest -- --template nest --name backend-nestjs --package-manager npm --yes --force --no-install
   ```
   *Purpose:* Scaffold the NestJS project inside `backend-nestjs/` without installing packages yet (to allow configuration changes).

---

## Phase 2: Package Installation & Database Migration

4. **Install Core & Developer Dependencies**
   ```bash
   npm install
   ```
   *Purpose:* Install all required packages defined in `package.json` (including Mongoose, ioredis, Pusher, Clerk, ImageKit, and ts-node).

5. **Generate Initial Prisma Client**
   ```bash
   npx prisma generate
   ```
   *Purpose:* Load the schema and compile the Prisma Client files in `src/generated/prisma`.

6. **Create and Apply Database Migration**
   ```bash
   npx prisma migrate dev --name init
   ```
   *Purpose:* Create PostgreSQL tables based on the `User` model and sync with the Neon database.

---

## Phase 3: Troubleshooting & Server Runs

7. **Verify Types & Initial Compilation**
   ```bash
   npm run build
   ```
   *Purpose:* Verify TypeScript compilation. (Failed initially due to named type imports error in Mongoose checks).

8. **Test DNS Resolution for MongoDB Atlas**
   ```bash
   nslookup -type=SRV _mongodb._tcp.mymessage-basecluster.zrrm0tw.mongodb.net
   ```
   *Purpose:* Debug `querySrv ECONNREFUSED` error during initial MongoDB connection. (Confirmed DNS resolves successfully, which led us to bypass Node.js DNS bugs by using the direct replica set URL in `.env`).

9. **Verify Non-Blocking Server Compilation**
   ```bash
   npm run build
   ```
   *Purpose:* Verify typescript compile after introducing the asynchronous `MongoModule` wrapper. (Succeeded).

10. **Install `ts-node` Developer Dependency**
    ```bash
    npm install -D ts-node
    ```
    *Purpose:* Enable compiler support for `emitDecoratorMetadata` during runtime (since standard `tsx` esbuild runner ignores typescript parameter property decorator metadata, causing undefined dependency injections).

11. **Test running under ES Modules Loader**
    ```bash
    npx ts-node-esm src/main.ts
    ```
    *Purpose:* Attempt to run ESM setup. (Failed due to Node.js requiring explicit `.ts`/`.js` file extensions on ESM relative imports).

12. **Re-generate Prisma Client (CommonJS)**
    ```bash
    npx prisma generate
    ```
    *Purpose:* Compile client code compatible with the CommonJS configuration.

13. **Verify CommonJS Compilation**
    ```bash
    npm run build
    ```
    *Purpose:* Re-compile application. (Succeeded after seed script and check require imports resolved).

14. **Start NestJS Development Server**
    ```bash
    npm run dev
    ```
    *Purpose:* Launch the NestJS backend in hot-reload watch mode using `ts-node`. (Succeeded: server bound to port `3001` immediately).

---

## Phase 4: Health Endpoint Verification

15. **Query Full Health Status (`GET /health`)**
    ```bash
    curl.exe -i --max-time 10 http://127.0.0.1:3001/health
    ```
    *Response:* `HTTP/1.1 503 Service Unavailable` containing full service report (Postgres up, Mongo down, Redis down/up, Pusher/Clerk/ImageKit up).

16. **Query Liveness Probe (`GET /health/live`)**
    ```bash
    curl.exe -i --max-time 10 http://127.0.0.1:3001/health/live
    ```
    *Response:* `HTTP/1.1 200 OK` with `{"status":"alive"}`.

17. **Query Readiness Probe (`GET /health/ready`)**
    ```bash
    curl.exe -i --max-time 10 http://127.0.0.1:3001/health/ready
    ```
    *Response:* `HTTP/1.1 503 Service Unavailable` with database/Redis ready details.

---

## Phase 5: Architecture Refactoring

18. **Delete Obsolete Roots & Folders**
    ```powershell
    Remove-Item -Force src/prisma.service.ts, src/users.controller.ts, src/users.service.ts -ErrorAction Ignore; Remove-Item -Recurse -Force src/mongo -ErrorAction Ignore
    ```
    *Purpose:* Remove root-level services, controllers, and old modules replaced by the new infrastructure/feature layers.

19. **Build Refactored NestJS Application**
    ```bash
    npm run build
    ```
    *Purpose:* Ensure TypeScript compilation completes cleanly on the new folder structure. (Succeeded).

20. **Run Development Server**
    ```bash
    npm run dev
    ```
    *Purpose:* Start the server using the refactored `AppModule` and configuration validation.

21. **Verify Refactored Health Check Probe**
    ```bash
    curl.exe -i http://localhost:3001/health
    ```
    *Response:* `HTTP/1.1 503 Service Unavailable` with degraded report structure detailing all services (with redis/postgres up, mongo down, etc.).

22. **Verify Liveness, Readiness, and Seed Data endpoints**
    ```bash
    curl.exe -i http://localhost:3001/health/live; curl.exe -i http://localhost:3001/health/ready; curl.exe -i http://localhost:3001/users
    ```
    *Response:* Correct HTTP response codes (200, 503, 200) and contents validating that DI, health checks, and postgres seed queries work correctly.

23. **Verify Refactored Boilerplate Features**
    ```bash
    curl.exe -i http://localhost:3001/auth; curl.exe -i http://localhost:3001/conversations; curl.exe -i http://localhost:3001/messages; curl.exe -i http://localhost:3001/friendships; curl.exe -i http://localhost:3001/uploads
    ```
    *Response:* `200 OK` responses with expected boilerplate messages ("Hello from Auth!", etc.).

---

## Phase 6: Relocate Prisma Generated Client

24. **Regenerate Prisma Client in new root location**
    ```bash
    npx prisma generate
    ```
    *Purpose:* Regenerate the client into the root-level `generated/prisma/` folder after editing schema.prisma generator.

25. **Delete old generated folder inside src**
    ```powershell
    Remove-Item -Recurse -Force src/generated -ErrorAction Ignore
    ```
    *Purpose:* Ensure `src/` contains only custom source code.

26. **Rebuild clean**
    ```powershell
    Remove-Item -Recurse -Force dist -ErrorAction Ignore; npm run build
    ```
    *Purpose:* Force full recompilation to test and align compiled directory structures (which outputs to `dist/src/` and `dist/generated/`).

27. **Verify local startup and queries**
    ```bash
    curl.exe -i http://localhost:3001/health/live; curl.exe -i http://localhost:3001/users
    ```
    *Response:* Both liveness and seed user list returned `200 OK` confirming the imports resolve correctly.

---

## Phase 7: Next.js Frontend Foundation Setup

28. **Scaffold Next.js 16 Project Boilerplate**
    ```bash
    Remove-Item -Force .env, .gitignore -ErrorAction Ignore; npx -y create-next-app@latest . --ts --tailwind --eslint --src-dir --app --import-alias "@/*" --use-npm
    ```
    *Purpose:* Initialize the Next.js frontend with typescript, Tailwind, and App Router settings directly inside the `./frontend-nextjs` folder.

29. **Install Core Frontend Dependencies**
    ```bash
    npm install @clerk/nextjs zustand pusher-js axios react-hot-toast lucide-react clsx tailwind-merge @heroui/react framer-motion --legacy-peer-deps
    ```
    *Purpose:* Install runtime libraries including Clerk client, Zustand state storage, Pusher updates, and HeroUI v3 widgets.

30. **Re-align Middleware routing convention**
    ```powershell
    Move-Item src/middleware.ts src/proxy.ts -ErrorAction Ignore
    ```
    *Purpose:* Rename Clerk middleware structure to align with Next.js 16/Turbopack proxy specifications.

31. **Verify Production build compile**
    ```bash
    npm run build
    ```
    *Purpose:* Execute Next.js Turbopack compiler check to verify type safety and layout builds. (Succeeded).



