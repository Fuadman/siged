import { Injectable, NestMiddleware, UnauthorizedException, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

/**
 * Session Authentication Middleware for Cross-App SSO
 * 
 * Validates user sessions by calling the auth-service session validation endpoint.
 * This allows user-service to authenticate requests using SSO sessions.
 */
@Injectable()
export class SessionAuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SessionAuthMiddleware.name);
  private readonly authServiceUrl: string;

  constructor(private configService: ConfigService) {
    this.authServiceUrl = this.configService.get<string>(
      'AUTH_SERVICE_URL',
      'http://localhost:3001',
    );
  }

  async use(req: Request, res: Response, next: NextFunction) {
    // Skip authentication for health checks and public endpoints
    if (req.path.includes('/health') || req.path.includes('/api/docs')) {
      return next();
    }

    try {
      // Forward cookies to auth-service for session validation
      const cookies = req.headers.cookie;
      
      if (!cookies) {
        this.logger.debug('No session cookie found in request');
        return next(); // Allow request to proceed, controller will handle authorization
      }

      // Validate session with auth-service
      const response = await axios.get(
        `${this.authServiceUrl}/api/v1/session/validate`,
        {
          headers: {
            Cookie: cookies,
          },
          validateStatus: (status) => status < 500, // Don't throw on 4xx
        },
      );

      if (response.status === 200 && response.data.valid) {
        // Attach user to request for use in controllers
        (req as any).user = response.data.user;
        (req as any).sessionId = response.data.sessionId;
        this.logger.debug(`Session validated for user: ${response.data.user.sub}`);
      } else {
        this.logger.debug('Session validation failed');
      }
    } catch (error) {
      this.logger.error('Error validating session:', error);
      // Don't block the request, let controller handle authorization
    }

    next();
  }
}
