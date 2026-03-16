import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Get the authenticated user from SSO session
 * 
 * Usage:
 * @Get('profile')
 * getProfile(@SessionUser() user: any) {
 *   return user;
 * }
 */
export const SessionUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
