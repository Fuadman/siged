import { JwtModuleOptions } from '@nestjs/jwt';

export const getJwtConfig = (
  accessSecret: string,
  accessExpiration: string,
  refreshSecret: string,
  refreshExpiration: string,
  issuer: string,
): { access: JwtModuleOptions; refresh: JwtModuleOptions } => ({
  access: {
    secret: accessSecret,
    signOptions: {
      expiresIn: parseInt(accessExpiration),
      issuer,
      algorithm: 'HS256',
    },
  },
  refresh: {
    secret: refreshSecret,
    signOptions: {
      expiresIn: parseInt(refreshExpiration),
      issuer,
      algorithm: 'HS256',
    },
  },
});
