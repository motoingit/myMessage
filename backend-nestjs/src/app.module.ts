import { Module } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { PrismaModule } from "./infrastructure/prisma/prisma.module";
import { MongoModule } from "./infrastructure/mongo/mongo.module";
import { RedisModule } from "./infrastructure/redis/redis.module";
import { PusherModule } from "./infrastructure/pusher/pusher.module";
import { ClerkModule } from "./infrastructure/clerk/clerk.module";
import { ImagekitModule } from "./infrastructure/imagekit/imagekit.module";

import { HealthModule } from "./health/health.module";
import { UsersModule } from "./users/users.module";
import { AuthModule } from "./auth/auth.module";
import { ConversationsModule } from "./conversations/conversations.module";
import { MessagesModule } from "./messages/messages.module";
import { FriendshipsModule } from "./friendships/friendships.module";
import { UploadsModule } from "./uploads/uploads.module";

import { AppController } from "./app.controller";

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    MongoModule,
    RedisModule,
    PusherModule,
    ClerkModule,
    ImagekitModule,
    HealthModule,
    UsersModule,
    AuthModule,
    ConversationsModule,
    MessagesModule,
    FriendshipsModule,
    UploadsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
