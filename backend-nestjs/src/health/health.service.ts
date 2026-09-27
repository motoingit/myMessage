import { Injectable, Logger } from '@nestjs/common';
import { EnvCheck } from './checks/env.check';
import { PostgresCheck } from './checks/postgres.check';
import { MongodbCheck } from './checks/mongodb.check';
import { RedisCheck } from './checks/redis.check';
import { PusherCheck } from './checks/pusher.check';
import { ClerkCheck } from './checks/clerk.check';
import { ImagekitCheck } from './checks/imagekit.check';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly envCheck: EnvCheck,
    private readonly postgresCheck: PostgresCheck,
    private readonly mongodbCheck: MongodbCheck,
    private readonly redisCheck: RedisCheck,
    private readonly pusherCheck: PusherCheck,
    private readonly clerkCheck: ClerkCheck,
    private readonly imagekitCheck: ImagekitCheck,
  ) {}

  private async runWithTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    serviceName: string,
  ): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Health check for ${serviceName} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timer!);
    }
  }

  async checkFullHealth() {
    const checks = [
      { name: 'environment', check: () => this.envCheck.check() },
      { name: 'postgres', check: () => this.postgresCheck.check() },
      { name: 'mongodb', check: () => this.mongodbCheck.check() },
      { name: 'redis', check: () => this.redisCheck.check() },
      { name: 'pusher', check: () => this.pusherCheck.check() },
      { name: 'clerk', check: () => this.clerkCheck.check() },
      { name: 'imagekit', check: () => this.imagekitCheck.check() },
    ];

    const results = await Promise.allSettled(
      checks.map((c) => this.runWithTimeout(c.check(), 4000, c.name)),
    );

    const services: Record<string, any> = {};
    let isAnyDegraded = false;

    results.forEach((res, index) => {
      const name = checks[index].name;
      if (res.status === 'fulfilled') {
        const val = res.value;
        services[name] = val;
        if (val.status === 'down') {
          isAnyDegraded = true;
        }
      } else {
        isAnyDegraded = true;
        services[name] = {
          status: 'down',
          error: res.reason?.message || 'Check failed to execute',
        };
      }
    });

    const status = isAnyDegraded ? 'degraded' : 'healthy';

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services,
    };
  }

  async checkReadiness() {
    const checks = [
      { name: 'postgres', check: () => this.postgresCheck.check() },
      { name: 'mongodb', check: () => this.mongodbCheck.check() },
      { name: 'redis', check: () => this.redisCheck.check() },
    ];

    const results = await Promise.allSettled(
      checks.map((c) => this.runWithTimeout(c.check(), 4000, c.name)),
    );
    let isReady = true;
    const services: Record<string, any> = {};

    results.forEach((res, index) => {
      const name = checks[index].name;
      if (res.status === 'fulfilled') {
        services[name] = res.value;
        if (res.value.status === 'down') {
          isReady = false;
        }
      } else {
        isReady = false;
        services[name] = {
          status: 'down',
          error: res.reason?.message || 'Readiness check failed',
        };
      }
    });

    return {
      status: isReady ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
      services,
    };
  }
}
