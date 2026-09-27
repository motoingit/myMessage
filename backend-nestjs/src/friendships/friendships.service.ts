import { Injectable } from '@nestjs/common';

@Injectable()
export class FriendshipsService {
  getHello(): string {
    return 'Hello from Friendships!';
  }
}
