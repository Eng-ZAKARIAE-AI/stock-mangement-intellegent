/**
 * Supabase Auth OAuth 2.1 / OIDC endpoint URLs for this project.
 * These are hosted by Supabase — this app only provides login + consent UI.
 */

const supabaseUrl = ((import.meta as any).env?.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') || '';

export const oauthEndpoints = {
  /** Authorization Code + PKCE entry point (clients redirect here) */
  authorization: `${supabaseUrl}/auth/v1/oauth/authorize`,
  /** Token exchange + refresh */
  token: `${supabaseUrl}/auth/v1/oauth/token`,
  /** Public keys for JWT validation */
  jwks: `${supabaseUrl}/auth/v1/.well-known/jwks.json`,
  /** OpenID Connect discovery */
  oidcDiscovery: `${supabaseUrl}/auth/v1/.well-known/openid-configuration`,
  /** OAuth Authorization Server metadata */
  oauthDiscovery: `${supabaseUrl}/auth/v1/.well-known/oauth-authorization-server`,
  /** UserInfo (requires access token) */
  userinfo: `${supabaseUrl}/auth/v1/oauth/userinfo`,
  /** Project auth base */
  issuer: `${supabaseUrl}/auth/v1`,
  projectUrl: supabaseUrl,
};

/** Path on THIS app where Supabase redirects after validating /oauth/authorize */
export const APP_AUTHORIZATION_PATH = '/oauth/consent';
