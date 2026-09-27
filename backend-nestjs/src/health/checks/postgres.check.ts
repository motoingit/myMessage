import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class PostgresCheck {
  private readonly logger = new Logger(PostgresCheck.name);

  constructor(private readonly prismaService: PrismaService) {}

  async check(): Promise<{ status: 'up' | 'down'; latencyMs?: number; error?: string }> {
    const start = Date.now();
    try {
      // Execute a lightweight query
      await this.prismaService.$queryRaw`SELECT 1`;
      const latencyMs = Date.now() - start;
      return { status: 'up', latencyMs };
    } catch (err: any) {
      this.logger.error('PostgreSQL health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
