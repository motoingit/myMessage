import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import mongoose from 'mongoose';

@Global()
@Module({
  providers: [
    {
      provide: 'DATABASE_CONNECTION',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const uri = configService.get<string>('MONGODB_URI') || '';
        mongoose
          .connect(uri, {
            serverSelectionTimeoutMS: 5000,
          })
          .catch((err) => {
            console.error('MongoDB connection background error:', err.message);
          });
        return mongoose.connection;
      },
    },
  ],
  exports: ['DATABASE_CONNECTION'],
})
export class MongoModule {}
