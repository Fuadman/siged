import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class OidcAuthService {
  private readonly logger = new Logger(OidcAuthService.name);
  private config: unknown;
  private initialized = false;

  async init(): Promise<void> {
    const discoveryUrl = process.env.OAUTH_DISCOVERY_URL;
    const clientId = process.env.CLIENT_ID;
    const clientSecret = process.env.CLIENT_SECRET;
    const redirectUri = process.env.REDIRECT_URI;

    if (!discoveryUrl || !clientId || !clientSecret || !redirectUri) {
      this.logger.warn(
        'OIDC env vars not fully configured. Required: OAUTH_DISCOVERY_URL, CLIENT_ID, CLIENT_SECRET, REDIRECT_URI',
      );
      return;
    }

    const { discovery, ClientSecretPost } = await import('openid-client');

    this.config = await discovery(
      new URL(discoveryUrl),
      clientId,
      {
        client_secret: clientSecret,
        redirect_uris: [redirectUri],
        response_types: ['code'],
      },
      ClientSecretPost(clientSecret),
    );

    this.initialized = true;
    this.logger.log('OIDC client initialized successfully');
  }

  getConfig(): any {
    if (!this.initialized || !this.config) {
      throw new Error('OIDC client is not initialized');
    }

    return this.config;
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}
