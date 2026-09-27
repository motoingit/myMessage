import { Injectable, Logger } from '@nestjs/common';
import { ClerkService } from '../../infrastructure/clerk/clerk.service';

@Injectable()
export class ClerkCheck {
  private readonly logger = new Logger(ClerkCheck.name);

  constructor(private readonly clerkService: ClerkService) {}

  async check(): Promise<{ status: 'up' | 'down'; error?: string }> {
    try {
      const client = this.clerkService.getClient();
      if (!client) {
        throw new Error('Clerk client failed to initialize');
      }
      return { status: 'up' };
    } catch (err: any) {
      this.logger.error('Clerk health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
