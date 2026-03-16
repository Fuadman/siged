import 'express-session';

declare module 'express-session' {
  interface SessionData {
    user?: {
      sub?: string;
      email?: string;
      [key: string]: unknown;
    };
    tokens?: {
      access_token?: string;
      refresh_token?: string;
      id_token?: string;
      expires_at?: number;
      [key: string]: unknown;
    };
    code_verifier?: string;
    state?: string;
    frontend_uri?: string;
  }
}
