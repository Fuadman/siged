export interface User {
  sub: string;
  email?: string;
  name?: string;
  [key: string]: unknown;
}

export interface SessionValidationResponse {
  user: User | null;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export type AuthMethod = 'jwt' | 'oidc' | 'guest';