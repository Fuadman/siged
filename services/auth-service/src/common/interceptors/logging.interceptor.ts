import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Inject } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Logger } from 'winston';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(@Inject('WINSTON_MODULE_PROVIDER') private logger: Logger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, user } = request;

    const start = Date.now();

    return next.handle().pipe(
      tap((response) => {
        const elapsed = Date.now() - start;
        this.logger.info({
          message: 'HTTP Request completed',
          method,
          url,
          statusCode: context.switchToHttp().getResponse().statusCode,
          responseTime: `${elapsed}ms`,
          userId: user?.sub,
        });
      }),
    );
  }
}
