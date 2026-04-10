import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKey } from './domain/entities/api-key.entity';
import { ApiUsage } from './domain/entities/api-usage.entity';
import { ApiKeysService } from './application/api-keys.service';
import { ApiKeysController } from './presentation/api-keys.controller';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ApiKey, ApiUsage])],
  controllers: [ApiKeysController],
  providers: [ApiKeysService],
  exports: [ApiKeysService],
})
export class ApiKeysModule {}

