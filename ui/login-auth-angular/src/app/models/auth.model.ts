export interface User {
  sub?: string;
  email?: string;
  name?: string;
  id?: string;
  firstName?: string;
  lastName?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export type AuthMethod = 'jwt' | 'oidc' | 'guest';
