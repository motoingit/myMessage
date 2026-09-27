import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ImageKit = require('imagekit');

@Injectable()
export class ImagekitService {
  private client?: ImageKit;

  constructor(private readonly configService: ConfigService) {
    const publicKey = this.configService.get<string>('IMAGEKIT_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('IMAGEKIT_PRIVATE_KEY');
    const urlEndpoint = this.configService.get<string>('IMAGEKIT_URL_ENDPOINT');

    if (publicKey && privateKey && urlEndpoint) {
      this.client = new ImageKit({
        publicKey,
        privateKey,
        urlEndpoint,
      });
    }
  }

  getClient(): ImageKit | undefined {
    return this.client;
  }
}
