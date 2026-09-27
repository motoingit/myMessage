import { Injectable, Logger } from '@nestjs/common';
import { PusherService } from '../../infrastructure/pusher/pusher.service';

@Injectable()
export class PusherCheck {
  private readonly logger = new Logger(PusherCheck.name);

  constructor(private readonly pusherService: PusherService) {}

  async check(): Promise<{ status: 'up' | 'down'; error?: string }> {
    try {
      const client = this.pusherService.getClient();
      if (!client) {
        throw new Error('Pusher client failed to initialize');
      }
      return { status: 'up' };
    } catch (err: any) {
      this.logger.error('Pusher health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
