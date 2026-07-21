import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Copy, Check, Play, KeyRound, AlertCircle } from 'lucide-react';
import { oauthEndpoints } from '../lib/oauthEndpoints';
import { navigate } from '../lib/path';

/**
 * Minimal third-party OAuth client for testing Authorization Code + PKCE
 * against THIS project's Supabase OAuth 2.1 server endpoints.
 *
 * Register a public client in Supabase Dashboard → Authentication → OAuth Apps
 * with redirect URI: {APP_ORIGIN}/oauth/demo-client
 */

function base64URLEncode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let str = '';
  bytes.forEach((b) => {
    str += String.fromCharCode(b);
  });
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return base64URLEncode(array);
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64URLEncode(hash);
}

function generateState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return base64URLEncode(array);
}

export const OAuthDemoClient: React.FC = () => {
  const [clientId, setClientId] = useState(() => localStorage.getItem('oauth_demo_client_id') || '');
  const [scope, setScope] = useState('openid email profile');
  const [tokens, setTokens] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const redirectUri = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/oauth/demo-client`;
  }, []);

  // Handle callback: ?code=&state=
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const err = params.get('error');
    const errDesc = params.get('error_description');

    if (err) {
      setError(`${err}: ${errDesc || ''}`);
      return;
    }

    if (!code) return;

    const storedState = sessionStorage.getItem('oauth_demo_state');
    const verifier = sessionStorage.getItem('oauth_demo_code_verifier');
    const storedClientId = sessionStorage.getItem('oauth_demo_client_id') || clientId;

    if (state && storedState && state !== storedState) {
      setError('State CSRF mismatch — recommencez le flux.');
      return;
    }
    if (!verifier) {
      setError('code_verifier manquant (sessionStorage). Relancez le flux depuis cette page.');
      return;
    }

    (async () => {
      setBusy(true);
      setError(null);
      try {
        const body = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          client_id: storedClientId,
          redirect_uri: redirectUri,
          code_verifier: verifier,
        });

        const res = await fetch(oauthEndpoints.token, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });
        const json = await res.json();
        if (!res.ok) {
          setError(JSON.stringify(json, null, 2));
        } else {
          setTokens(json);
          // Clean query string
          window.history.replaceState({}, '', '/oauth/demo-client');
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Token exchange failed');
      } finally {
        setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startAuth = async () => {
    setError(null);
    setTokens(null);
    if (!clientId.trim()) {
      setError('Collez le Client ID créé dans Supabase → OAuth Apps.');
      return;
    }
    if (!oauthEndpoints.authorization) {
      setError('VITE_SUPABASE_URL manquant.');
      return;
    }

    localStorage.setItem('oauth_demo_client_id', clientId.trim());
    sessionStorage.setItem('oauth_demo_client_id', clientId.trim());

    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);
    const state = generateState();

    sessionStorage.setItem('oauth_demo_code_verifier', verifier);
    sessionStorage.setItem('oauth_demo_state', state);

    const url = new URL(oauthEndpoints.authorization);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', clientId.trim());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge', challenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('scope', scope.trim() || 'openid email profile');

    window.location.href = url.toString();
  };

  const copyEndpoints = async () => {
    const text = [
      `Authorization: ${oauthEndpoints.authorization}`,
      `Token:         ${oauthEndpoints.token}`,
      `JWKS:          ${oauthEndpoints.jwks}`,
      `OIDC:          ${oauthEndpoints.oidcDiscovery}`,
      `OAuth AS:      ${oauthEndpoints.oauthDiscovery}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <KeyRound className="h-5 w-5 text-blue-600" />
            <h1 className="text-lg font-extrabold text-slate-900">
              Client de test OAuth 2.1 (PKCE)
            </h1>
          </div>
          <p className="text-sm text-slate-600 mb-5">
            Simule une app tierce qui se connecte via votre serveur OAuth Supabase
            (Authorization Code + PKCE).
          </p>

          <div className="rounded-xl bg-slate-900 text-slate-200 text-[11px] font-mono p-4 space-y-1 mb-4 relative">
            <div className="text-emerald-400 font-bold mb-2">Endpoints (ce projet)</div>
            <div>Authorization: {oauthEndpoints.authorization || '—'}</div>
            <div>Token: {oauthEndpoints.token || '—'}</div>
            <div>JWKS: {oauthEndpoints.jwks || '—'}</div>
            <div>OIDC discovery: {oauthEndpoints.oidcDiscovery || '—'}</div>
            <button
              type="button"
              onClick={copyEndpoints}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <label className="block mb-3">
            <span className="text-xs font-semibold text-slate-600 mb-1 block">
              Client ID (public client)
            </span>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="uuid du client OAuth Apps"
            />
          </label>

          <label className="block mb-3">
            <span className="text-xs font-semibold text-slate-600 mb-1 block">Scopes</span>
            <input
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </label>

          <label className="block mb-5">
            <span className="text-xs font-semibold text-slate-600 mb-1 block">
              Redirect URI (enregistrer exactement dans OAuth Apps)
            </span>
            <input
              readOnly
              value={redirectUri}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-mono text-slate-600"
            />
          </label>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 whitespace-pre-wrap">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={startAuth}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2.5 disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            {busy ? 'Échange du code…' : 'Démarrer Authorization Code + PKCE'}
          </button>
        </div>

        {tokens && (
          <div className="bg-white border border-emerald-200 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-emerald-800 mb-3">Tokens reçus</h2>
            <pre className="text-[11px] font-mono bg-slate-900 text-emerald-300 p-4 rounded-xl overflow-x-auto max-h-96">
              {JSON.stringify(tokens, null, 2)}
            </pre>
          </div>
        )}

        <div className="text-xs text-slate-500 space-y-1 border-t border-slate-200 pt-4">
          <p className="font-semibold text-slate-700">Configuration dashboard requise</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Authentication → OAuth Server → Enable</li>
            <li>Authorization Path = <code className="bg-slate-100 px-1 rounded">/oauth/consent</code></li>
            <li>Site URL = l'URL de cette app (ex. http://localhost:3000)</li>
            <li>OAuth Apps → Add client (Public) + redirect URI ci-dessus</li>
            <li>JWT signing: préférer RS256/ES256 (requis pour ID tokens openid)</li>
          </ol>
        </div>
      </div>
    </div>
  );
};
