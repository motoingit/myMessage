import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../infrastructure/redis/redis.service';

@Injectable()
export class RedisCheck {
  private readonly logger = new Logger(RedisCheck.name);

  constructor(private readonly redisService: RedisService) {}

  async check(): Promise<{ status: 'up' | 'down'; latencyMs?: number; error?: string }> {
    const client = this.redisService.getClient();
    if (!client) {
      return { status: 'down', error: 'Redis client not initialized (missing REDIS_URL)' };
    }
    const start = Date.now();
    try {
      await client.ping();
      const latencyMs = Date.now() - start;
      return { status: 'up', latencyMs };
    } catch (err: any) {
      this.logger.error('Redis health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
