import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { OidcAuthService } from './oidc-auth.service';

@Injectable()
export class TokenRefreshMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TokenRefreshMiddleware.name);

  constructor(private readonly oidcAuthService: OidcAuthService) {}

  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (req.path.includes('/auth/')) {
      next();
      return;
    }

    if (!this.oidcAuthService.isInitialized()) {
      next();
      return;
    }

    if (!req.session.user || !req.session.tokens) {
      next();
      return;
    }

    try {
      const tokens = req.session.tokens;
      const expirationBuffer = 5 * 60 * 1000;

      if (tokens.expires_at) {
        const expiresAt = tokens.expires_at * 1000;
        const now = Date.now();

        if (now > expiresAt - expirationBuffer && tokens.refresh_token) {
          this.logger.debug('Token expiring soon, attempting refresh');

          const { refreshTokenGrant } = await import('openid-client');
          const config = this.oidcAuthService.getConfig();

          const newTokenSet = await refreshTokenGrant(config, tokens.refresh_token);

          req.session.tokens = {
            ...newTokenSet,
          };

          req.session.save((err) => {
            if (err) {
              this.logger.error('Error saving session after token refresh', err as Error);
              return;
            }
            this.logger.debug('Token refreshed successfully');
          });
        }
      }
    } catch (error) {
      this.logger.error('Token refresh middleware error', error as Error);
    }

    next();
  }
}
