import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable()
export class GlobalResponseInterceptor<T> implements NestInterceptor<T, any> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<any> {
    return next.handle().pipe(
      map((response: any) => ({
        statusCode: context.switchToHttp().getResponse().statusCode,
        message: response?.message ?? 'Success',
        ...(response?.data ? { data: response.data } : {}),
        ...(response?.pagination ? { pagination: response.pagination } : {}),
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
