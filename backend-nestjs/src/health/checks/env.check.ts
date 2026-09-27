import { Injectable } from '@nestjs/common';

@Injectable()
export class EnvCheck {
  private readonly requiredEnvVars = [
    'PORT',
    'FRONTEND_URL',
    'DATABASE_URL',
    'MONGODB_URI',
    'REDIS_URL',
    'REDIS_TOKEN',
    'CLERK_SECRET_KEY',
    'CLERK_WEBHOOK_SECRET',
    'PUSHER_APP_ID',
    'PUSHER_KEY',
    'PUSHER_SECRET',
    'PUSHER_CLUSTER',
    'STORAGE_PROVIDER',
    'IMAGEKIT_PUBLIC_KEY',
    'IMAGEKIT_PRIVATE_KEY',
    'IMAGEKIT_URL_ENDPOINT',
  ];

  async check(): Promise<{ status: 'up' | 'down'; missingVariables?: string[] }> {
    const missing = this.requiredEnvVars.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      return {
        status: 'down',
        missingVariables: missing,
      };
    }
    return { status: 'up' };
  }
}
