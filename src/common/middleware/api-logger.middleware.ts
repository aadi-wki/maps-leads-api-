import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiUsage } from '../../modules/api-keys/domain/entities/api-usage.entity';

@Injectable()
export class ApiLoggingMiddleware implements NestMiddleware {
  constructor(
    @InjectRepository(ApiUsage) private apiUsageRepo: Repository<ApiUsage>,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    if (!req.path.startsWith('/api')) {
      return next();
    }

    const start = Date.now();

    res.on('finish', () => {
      const responseTime = Date.now() - start;
      const apiKey = req['api_key']; // Attached by the ApiKeyGuard if valid

      // Log structured analytics to console
      console.log(`[API] ${req.method} ${req.path} - ${res.statusCode} - ${responseTime}ms`);

      if (apiKey && apiKey.id) {
        // Save usage analytics asynchronously
        this.apiUsageRepo.save(
          this.apiUsageRepo.create({
            api_key_id: apiKey.id,
            endpoint: req.path,
            response_time: responseTime,
          })
        ).catch(e => console.error('Failed to save API Usage Analytics', e));
      }
    });

    next();
  }
}
