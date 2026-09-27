import { Injectable, Logger, Inject } from '@nestjs/common';
import type { Connection } from 'mongoose';

@Injectable()
export class MongodbCheck {
  private readonly logger = new Logger(MongodbCheck.name);

  constructor(@Inject('DATABASE_CONNECTION') private readonly connection: Connection) {}

  async check(): Promise<{ status: 'up' | 'down'; latencyMs?: number; error?: string }> {
    const start = Date.now();
    try {
      if (this.connection.readyState !== 1) {
        throw new Error(`MongoDB connection state is ${this.connection.readyState}`);
      }
      if (!this.connection.db) {
        throw new Error('MongoDB database instance is not initialized');
      }
      // Execute a lightweight ping
      await this.connection.db.admin().ping();
      const latencyMs = Date.now() - start;
      return { status: 'up', latencyMs };
    } catch (err: any) {
      this.logger.error('MongoDB health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
