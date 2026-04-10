import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  data: T;
  meta?: any;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    const request = context.switchToHttp().getRequest();
    
    const response = context.switchToHttp().getResponse();
    
    // Check if it's a public API route to apply formatting and headers
    if (!request.path.includes('/api/')) {
      return next.handle();
    }

    return next.handle().pipe(map(res => {
      // Add Rate Limit Headers if metadata exists
      if (request['rateLimit']) {
        response.header('X-RateLimit-Limit', request['rateLimit'].limit);
        response.header('X-RateLimit-Remaining', Math.max(0, request['rateLimit'].remaining));
      }

      // If the controller already sent data and meta inside an object
      if (res && res.data !== undefined) {
        return {
          success: true,
          data: res.data,
          meta: res.meta || undefined
        };
      }
      
      // Default wrapper for simple data responses
      return {
        success: true,
        data: res,
      };
    }));
  }
}
