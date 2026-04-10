import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiKeysService } from '../../modules/api-keys/application/api-keys.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    let headerValue = request.headers['x-rapidapi-key'] || request.headers['x-api-key'];
    const rapidapiHost = request.headers['x-rapidapi-host']; // RapidAPI passes this header
    
    if (typeof headerValue !== 'string' && Array.isArray(headerValue)) {
      headerValue = headerValue[0];
    }
    
    const providedKey = headerValue as string;
    const expectedKey = process.env.API_KEY;

    if (!providedKey) {
      throw new UnauthorizedException('API key is required via x-api-key or x-rapidapi-key header');
    }

    // Admin override check (internal tools using process.env.API_KEY)
    if (providedKey === expectedKey) {
      request['rateLimit'] = { limit: 999999, remaining: 999999 };
      request['api_key'] = { 
        rate_limit: 999999, 
        usage_count: 0,
        plan: 'admin' // service should handle this if needed, but entity structure is better
      };
      return true;
    }

    // Dynamic Database Check
    try {
      const apiKey = await this.apiKeysService.validateRateLimit(providedKey);
      
      // Attach metadata for rate limit headers in Interceptor
      request['rateLimit'] = {
        limit: apiKey.rate_limit,
        remaining: apiKey.rate_limit - (apiKey.usage_count + 1), // Usage count is updated after this guard usually, or we just show remaining
      };
      
      request['api_key'] = apiKey;
      return true;
    } catch (e) {
      if (e.status === 429) {
        throw e;
      }
      throw new UnauthorizedException('Invalid API key');
    }
  }
}

