import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { Lead } from '../leads/domain/entities/lead.entity';
import { ApiUsage } from '../api-keys/domain/entities/api-usage.entity';
import { PublicApiController } from './public-api.controller';
import { PublicApiService } from './public-api.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lead, ApiUsage]),
    CacheModule.register({
      ttl: 600000, // 10 minutes cache logic, customizable per route
      max: 100, // max 100 items in cache
    }),
  ],
  controllers: [PublicApiController],
  providers: [PublicApiService],
})
export class PublicApiModule {}
