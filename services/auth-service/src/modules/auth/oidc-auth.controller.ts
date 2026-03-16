import {
  BadRequestException,
  Controller,
  Get,
  Logger,
  Req,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { OidcAuthService } from './oidc-auth.service';
// Note: openid-client and ioredis are dynamically imported where needed

@Controller('auth')
export class OidcAuthController {
  private readonly logger = new Logger(OidcAuthController.name);

  constructor(private readonly oidcAuthService: OidcAuthService) {}

  @Get('login')
  async login(@Req() req: Request, @Res() res: Response): Promise<void> {
    if (!this.oidcAuthService.isInitialized()) {
      throw new ServiceUnavailableException('OIDC authentication is not configured');
    }

    const openidClient = await import('openid-client');
    const config = this.oidcAuthService.getConfig();

    const redirectUri = process.env.REDIRECT_URI;
    if (!redirectUri) {
      this.logger.error('REDIRECT_URI environment variable is not set');
      throw new BadRequestException('REDIRECT_URI is not configured');
    }

    const codeVerifier = openidClient.randomPKCECodeVerifier();
    const codeChallenge = await openidClient.calculatePKCECodeChallenge(codeVerifier);
    const state = openidClient.randomState();
    const requestedFrontendUri =
      typeof req.query.frontend_uri === 'string' ? req.query.frontend_uri : undefined;
    const frontendUri = requestedFrontendUri || process.env.FRONTEND_URI || 'http://localhost:3000';

    req.session.code_verifier = codeVerifier;
    req.session.state = state;
    req.session.frontend_uri = frontendUri;

    const parameters = {
      redirect_uri: redirectUri,
      scope: 'openid profile offline_access fecha_nacimiento email celular',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256' as const,
      state,
    };

    const url = openidClient.buildAuthorizationUrl(config, parameters);
    this.logger.debug(`Login initiated with state: ${state}`);
    res.redirect(url.toString());
  }

  @Get('callback')
  async callback(@Req() req: Request, @Res() res: Response): Promise<void> {
    if (!this.oidcAuthService.isInitialized()) {
      throw new ServiceUnavailableException('OIDC authentication is not configured');
    }

    const openidClient = await import('openid-client');
    const config = this.oidcAuthService.getConfig();

    const redirectUri = process.env.REDIRECT_URI;
    const frontendUri = req.session.frontend_uri || process.env.FRONTEND_URI || 'http://localhost:3000';

    if (!redirectUri) {
      this.logger.error('REDIRECT_URI environment variable is not set');
      res.redirect(`${frontendUri}/login?error=server_error`);
      return;
    }

    try {
      if (!req.session.state || !req.session.code_verifier) {
        this.logger.warn('Missing session state or code verifier in callback');
        res.redirect(`${frontendUri}/login?error=invalid_session`);
        return;
      }

      const queryParams = new URLSearchParams();
      Object.entries(req.query).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((v) => queryParams.append(key, String(v)));
        } else if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });

      const tokens = await openidClient.authorizationCodeGrant(
        config,
        new URL(`${redirectUri}?${queryParams.toString()}`),
        {
          pkceCodeVerifier: req.session.code_verifier,
          expectedState: req.session.state,
        },
      );

      const userInfo = await openidClient.fetchUserInfo(
        config,
        tokens.access_token,
        openidClient.skipSubjectCheck,
      );

      if (!userInfo.sub) {
        this.logger.warn('User info missing sub claim');
        res.redirect(`${frontendUri}/login?error=invalid_user`);
        return;
      }

      req.session.user = {
        ...userInfo,
      };
      req.session.tokens = {
        ...tokens,
      };

      delete req.session.code_verifier;
      delete req.session.state;

      req.session.save((err) => {
        if (err) {
          this.logger.error('Error saving session', err as Error);
          res.redirect(`${frontendUri}/login?error=session_error`);
          return;
        }
        this.logger.log(`User authenticated: ${userInfo.sub}`);
        res.redirect(`${frontendUri}/callback`);
      });
    } catch (error) {
      this.logger.error('OAuth callback error', error as Error);
      res.redirect(`${frontendUri}/login?error=auth_failed`);
    }
  }

  @Get('refresh')
  async refresh(@Req() req: Request, @Res() res: Response): Promise<void> {
    if (!this.oidcAuthService.isInitialized()) {
      throw new ServiceUnavailableException('OIDC authentication is not configured');
    }

    const openidClient = await import('openid-client');
    const config = this.oidcAuthService.getConfig();

    try {
      if (!req.session.tokens?.refresh_token) {
        this.logger.warn('No refresh token available');
        throw new BadRequestException('No refresh token available');
      }

      const tokenSet = await openidClient.refreshTokenGrant(
        config,
        req.session.tokens.refresh_token,
      );

      req.session.tokens = {
        ...tokenSet,
      };

      this.logger.debug(`Token refreshed for user ${req.session.user?.sub || 'unknown'}`);
      res.json({ ok: true });
    } catch (error) {
      this.logger.error('Token refresh error', error as Error);
      res.status(401).json({ error: 'Token refresh failed' });
    }
  }

  @Get('logout')
  async logout(@Req() req: Request, @Res() res: Response): Promise<void> {
    const requestedFrontendUri =
      typeof req.query.frontend_uri === 'string' ? req.query.frontend_uri : undefined;
    const frontendUri =
      requestedFrontendUri || req.session.frontend_uri || process.env.FRONTEND_URI || 'http://localhost:3000';
    const userId = req.session.user?.sub;

    let endSessionUrl: string | undefined;
    let idToken: string | undefined;

    if (this.oidcAuthService.isInitialized()) {
      const config = this.oidcAuthService.getConfig();
      endSessionUrl = config.serverMetadata().end_session_endpoint;
      idToken = req.session.tokens?.id_token;
    }

    req.session.destroy((err) => {
      if (err) {
        this.logger.error('Error destroying session', err as Error);
      } else if (userId) {
        this.logger.log(`User logged out: ${userId}`);
      }

      // Clear the session cookie explicitly
      res.clearCookie('siged.sid', {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        domain: process.env.SESSION_DOMAIN || undefined,
      });

      if (endSessionUrl && idToken) {
        // Generate a state token to track frontend_uri
        const openidClient = require('openid-client');
        const state = openidClient.randomState();
        
        // Store frontend_uri in Redis with state as key (expires in 5 minutes)
        const Redis = require('ioredis');
        const redis = new Redis({
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
          db: 1,
        });
        
        redis.setex(`logout:state:${state}`, 300, frontendUri).then(() => {
          redis.quit();
          
          const postLogoutRedirectUri =
            process.env.POST_LOGOUT_REDIRECT_URI ||
            `${process.env.REDIRECT_URI?.replace('/callback', '/logout/callback')}`;
          const clientId = process.env.CLIENT_ID;
          
          const logoutUrl =
            `${endSessionUrl}?id_token_hint=${idToken}` +
            `&post_logout_redirect_uri=${encodeURIComponent(postLogoutRedirectUri)}` +
            (clientId ? `&client_id=${encodeURIComponent(clientId)}` : '') +
            `&state=${state}`;

          this.logger.debug(`OIDC end-session redirect: ${logoutUrl}`);
          res.redirect(logoutUrl);
        }).catch((redisErr: unknown) => {
          this.logger.error('Redis error storing logout state', redisErr as Error);
          redis.quit();
          // Fallback to direct redirect
          res.redirect(`${frontendUri}/login`);
        });
        return;
      }

      res.redirect(`${frontendUri}/login`);
    });
  }

  @Get('logout/callback')
  async logoutCallback(@Req() req: Request, @Res() res: Response): Promise<void> {
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;
    const defaultFrontendUri = process.env.FRONTEND_URI || 'http://localhost:3000';

    if (!state) {
      this.logger.warn('Logout callback missing state parameter');
      res.redirect(`${defaultFrontendUri}/login`);
      return;
    }

    try {
      // Retrieve frontend_uri from Redis using state
      const Redis = require('ioredis');
      const redis = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
        db: 1,
      });

      const frontendUri = await redis.get(`logout:state:${state}`);
      await redis.del(`logout:state:${state}`);
      redis.quit();

      if (frontendUri) {
        this.logger.log(`Logout callback redirecting to: ${frontendUri}`);
        res.redirect(`${frontendUri}/login`);
      } else {
        this.logger.warn(`Logout state not found: ${state}`);
        res.redirect(`${defaultFrontendUri}/login`);
      }
    } catch (error) {
      this.logger.error('Logout callback error', error as Error);
      res.redirect(`${defaultFrontendUri}/login`);
    }
  }

  @Get('me')
  getSession(@Req() req: Request) {
    return req.session.user ?? null;
  }
}
