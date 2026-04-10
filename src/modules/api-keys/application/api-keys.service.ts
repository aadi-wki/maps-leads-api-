import { Injectable, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiKey } from '../domain/entities/api-key.entity';
import * as crypto from 'crypto';

@Injectable()
export class ApiKeysService {
  constructor(
    @InjectRepository(ApiKey) private apiKeyRepo: Repository<ApiKey>,
  ) {}

  async generateKey(planType: string = 'free', userId?: number): Promise<ApiKey> {
    const limits = {
      free: 100,
      pro: 2000,
      ultra: 10000,
    };
    const rateLimit = limits[planType] || 100;
    const keyString = 'lf_' + crypto.randomBytes(24).toString('hex');

    const key = this.apiKeyRepo.create({
      api_key: keyString,
      plan_type: planType,
      rate_limit: rateLimit,
      user_id: userId,
      last_reset_at: new Date(),
    });

    return this.apiKeyRepo.save(key);
  }

  async validateRateLimit(keyString: string): Promise<ApiKey> {
    const key = await this.apiKeyRepo.findOne({ where: { api_key: keyString } });
    
    if (!key) {
      throw new UnauthorizedException('Invalid API Key');
    }

    const now = new Date();
    // Lazy reset for daily usage
    if (!key.last_reset_at || this.isDifferentDay(key.last_reset_at, now)) {
      key.usage_count = 0;
      key.last_reset_at = now;
    }

    if (key.usage_count >= key.rate_limit) {
      await this.apiKeyRepo.save(key);
      throw new HttpException(
        { error: 'Rate limit exceeded', limit: key.rate_limit, remaining: 0 },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    key.usage_count += 1;
    await this.apiKeyRepo.save(key);

    return key;
  }

  private isDifferentDay(date1: Date, date2: Date): boolean {
    return (
      date1.getDate() !== date2.getDate() ||
      date1.getMonth() !== date2.getMonth() ||
      date1.getFullYear() !== date2.getFullYear()
    );
  }
}
