import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClerkClient } from '@clerk/backend';

@Injectable()
export class ClerkService {
  private client?: ReturnType<typeof createClerkClient>;

  constructor(private readonly configService: ConfigService) {
    const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
    if (secretKey) {
      this.client = createClerkClient({ secretKey });
    }
  }

  getClient(): ReturnType<typeof createClerkClient> | undefined {
    return this.client;
  }
}
