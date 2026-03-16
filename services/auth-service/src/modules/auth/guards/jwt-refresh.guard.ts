import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtRefreshGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const refreshToken = this.extractTokenFromBody(request);

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    try {
      const payload = await this.jwtService.verifyAsync(refreshToken);
      request.user = payload;
      request.refreshToken = refreshToken;
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return true;
  }

  private extractTokenFromBody(request: any): string | undefined {
    return request.body?.refreshToken;
  }
}
