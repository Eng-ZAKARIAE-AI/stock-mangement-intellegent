/**
 * Minimal SPA path helpers (no react-router dependency).
 * Supports /login, /oauth/consent, /oauth/grants, /oauth/demo-client, /
 */

export type AppRoute =
  | { name: 'home' }
  | { name: 'login'; redirect?: string }
  | { name: 'oauth-consent'; authorizationId: string | null }
  | { name: 'oauth-grants' }
  | { name: 'oauth-demo-client' };

export function getSearchParam(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function parseRoute(pathname: string = window.location.pathname): AppRoute {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/login') {
    return { name: 'login', redirect: getSearchParam('redirect') || undefined };
  }
  if (path === '/oauth/consent') {
    return {
      name: 'oauth-consent',
      authorizationId: getSearchParam('authorization_id'),
    };
  }
  if (path === '/oauth/grants') {
    return { name: 'oauth-grants' };
  }
  if (path === '/oauth/demo-client') {
    return { name: 'oauth-demo-client' };
  }
  return { name: 'home' };
}

export function navigate(to: string, options?: { replace?: boolean }) {
  if (options?.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function buildLoginUrl(redirectPath: string): string {
  return `/login?redirect=${encodeURIComponent(redirectPath)}`;
}

export function usePathnameListener(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}
