import { Injectable, Logger } from '@nestjs/common';
import { ImagekitService } from '../../infrastructure/imagekit/imagekit.service';

@Injectable()
export class ImagekitCheck {
  private readonly logger = new Logger(ImagekitCheck.name);

  constructor(private readonly imagekitService: ImagekitService) {}

  async check(): Promise<{ status: 'up' | 'down'; error?: string }> {
    try {
      const client = this.imagekitService.getClient();
      if (!client) {
        throw new Error('ImageKit client failed to initialize');
      }
      return { status: 'up' };
    } catch (err: any) {
      this.logger.error('ImageKit health check failed', err.stack);
      return { status: 'down', error: err.message };
    }
  }
}
