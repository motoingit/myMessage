import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Pusher = require('pusher');

@Injectable()
export class PusherService {
  private client?: Pusher;

  constructor(private readonly configService: ConfigService) {
    const appId = this.configService.get<string>('PUSHER_APP_ID');
    const key = this.configService.get<string>('PUSHER_KEY');
    const secret = this.configService.get<string>('PUSHER_SECRET');
    const cluster = this.configService.get<string>('PUSHER_CLUSTER');

    if (appId && key && secret && cluster) {
      this.client = new Pusher({
        appId,
        key,
        secret,
        cluster,
        useTLS: true,
      });
    }
  }

  getClient(): Pusher | undefined {
    return this.client;
  }
}
