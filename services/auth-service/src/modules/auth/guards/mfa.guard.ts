import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class MfaGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!user.mfaEnabled) {
      throw new UnauthorizedException('MFA not enabled for this user');
    }

    // Check if MFA verification is passed
    if (!request.mfaVerified) {
      throw new UnauthorizedException('MFA verification required');
    }

    return true;
  }
}
