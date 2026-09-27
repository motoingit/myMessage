import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { EnvCheck } from './checks/env.check';
import { PostgresCheck } from './checks/postgres.check';
import { MongodbCheck } from './checks/mongodb.check';
import { RedisCheck } from './checks/redis.check';
import { PusherCheck } from './checks/pusher.check';
import { ClerkCheck } from './checks/clerk.check';
import { ImagekitCheck } from './checks/imagekit.check';

@Module({
  controllers: [HealthController],
  providers: [
    HealthService,
    EnvCheck,
    PostgresCheck,
    MongodbCheck,
    RedisCheck,
    PusherCheck,
    ClerkCheck,
    ImagekitCheck,
  ],
})
export class HealthModule {}
