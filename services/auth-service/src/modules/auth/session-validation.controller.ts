import {
  Controller,
  Get,
  Post,
  Req,
  Headers,
  UnauthorizedException,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '@common/decorators/public.decorator';

/**
 * Session Validation Controller for Cross-App SSO
 * 
 * Allows other services in the Siged ecosystem to validate user sessions
 * and retrieve authenticated user information.
 */
@ApiTags('session')
@Controller('session')
export class SessionValidationController {
  private readonly logger = new Logger(SessionValidationController.name);

  @Get('validate')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Validate session for Cross-App SSO',
    description: 'Used by other services to validate user sessions across the Siged ecosystem'
  })
  @ApiHeader({
    name: 'Cookie',
    description: 'Session cookie (siged.sid)',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Session is valid',
    schema: {
      type: 'object',
      properties: {
        valid: { type: 'boolean' },
        user: {
          type: 'object',
          properties: {
            sub: { type: 'string' },
            email: { type: 'string' },
            name: { type: 'string' },
          },
        },
        sessionId: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Session is invalid or expired',
  })
  async validateSession(@Req() req: Request) {
    // Check if session exists and has user data
    if (!req.session || !req.session.user) {
      this.logger.debug('No valid session found');
      throw new UnauthorizedException('No valid session');
    }

    this.logger.log(`Session validated for user: ${req.session.user.sub}`);

    return {
      valid: true,
      user: req.session.user,
      sessionId: req.sessionID,
      expiresAt: req.session.cookie.expires,
    };
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Refresh session expiration',
    description: 'Extends session TTL to keep user authenticated across apps'
  })
  @ApiResponse({
    status: 200,
    description: 'Session refreshed successfully',
  })
  async refreshSession(@Req() req: Request) {
    if (!req.session || !req.session.user) {
      throw new UnauthorizedException('No valid session');
    }

    // Touch the session to update TTL
    req.session.touch();

    this.logger.log(`Session refreshed for user: ${req.session.user.sub}`);

    return {
      message: 'Session refreshed',
      expiresAt: req.session.cookie.expires,
    };
  }

  @Get('info')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Get current session info',
    description: 'Returns session information for debugging'
  })
  async getSessionInfo(@Req() req: Request) {
    if (!req.session) {
      return { session: null };
    }

    return {
      sessionId: req.sessionID,
      authenticated: !!req.session.user,
      user: req.session.user || null,
      cookie: {
        expires: req.session.cookie.expires,
        maxAge: req.session.cookie.maxAge,
        domain: req.session.cookie.domain,
        secure: req.session.cookie.secure,
        httpOnly: req.session.cookie.httpOnly,
        sameSite: req.session.cookie.sameSite,
      },
    };
  }
}
