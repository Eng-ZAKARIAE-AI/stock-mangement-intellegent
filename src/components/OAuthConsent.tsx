import React, { useEffect, useState } from 'react';
import {
  Shield,
  Check,
  X,
  AlertCircle,
  Loader2,
  ExternalLink,
  KeyRound,
  Building2,
} from 'lucide-react';
import { getSupabase } from '../supabaseClient';
import { buildLoginUrl, navigate } from '../lib/path';

interface OAuthConsentProps {
  authorizationId: string | null;
  isAuthenticated: boolean;
  authReady: boolean;
  userEmail?: string | null;
}

type AuthDetails = {
  authorization_id?: string;
  redirect_url?: string;
  redirect_uri?: string;
  scope?: string;
  client?: {
    name?: string;
    client_id?: string;
    uri?: string;
    logo_uri?: string;
  };
};

export const OAuthConsent: React.FC<OAuthConsentProps> = ({
  authorizationId,
  isAuthenticated,
  authReady,
  userEmail,
}) => {
  const [details, setDetails] = useState<AuthDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (!authReady) return;

    if (!authorizationId) {
      setError('Paramètre authorization_id manquant. Démarrez le flux depuis le client OAuth.');
      setLoading(false);
      return;
    }

    if (!isAuthenticated) {
      const back = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
      navigate(buildLoginUrl(back), { replace: true });
      return;
    }

    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      const supabase = getSupabase();
      if (!supabase) {
        setError('Client Supabase non configuré.');
        setLoading(false);
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error: err } = await (supabase.auth as any).oauth.getAuthorizationDetails(
        authorizationId
      );

      if (cancelled) return;

      if (err) {
        setError(err.message || 'Impossible de charger la demande d\'autorisation.');
        setLoading(false);
        return;
      }

      // Already consented → redirect_url only
      if (data && !('authorization_id' in data) && data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

      setDetails(data as AuthDetails);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [authorizationId, isAuthenticated, authReady]);

  const handleApprove = async () => {
    if (!authorizationId) return;
    setActing(true);
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return;
    // skipBrowserRedirect: false → SDK redirects automatically
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: err } = await (supabase.auth as any).oauth.approveAuthorization(
      authorizationId
    );
    if (err) {
      setError(err.message);
      setActing(false);
      return;
    }
    if (data?.redirect_url) {
      window.location.href = data.redirect_url;
    }
  };

  const handleDeny = async () => {
    if (!authorizationId) return;
    setActing(true);
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: err } = await (supabase.auth as any).oauth.denyAuthorization(
      authorizationId
    );
    if (err) {
      setError(err.message);
      setActing(false);
      return;
    }
    if (data?.redirect_url) {
      window.location.href = data.redirect_url;
    }
  };

  const scopes = (details?.scope || '')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const scopeLabels: Record<string, string> = {
    openid: 'Identité OpenID (ID token)',
    email: 'Adresse e-mail',
    profile: 'Profil (nom, photo…)',
    phone: 'Numéro de téléphone',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 flex items-center gap-3">
            <div className="bg-emerald-500/20 p-2 rounded-xl">
              <Shield className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-base font-bold">Autorisation OAuth 2.1</h1>
              <p className="text-[11px] text-slate-400 font-medium">
                StockAero · Supabase Identity Provider
              </p>
            </div>
          </div>

          <div className="p-6">
            {loading || !authReady ? (
              <div className="flex flex-col items-center py-10 gap-3 text-slate-500">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                <p className="text-sm font-medium">Chargement de la demande…</p>
              </div>
            ) : error ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Erreur</p>
                  <p className="text-xs mt-1">{error}</p>
                  <p className="text-[11px] mt-2 text-red-600/80">
                    Vérifiez que OAuth 2.1 Server est activé dans le dashboard Supabase
                    (Authentication → OAuth Server) et que le chemin d'autorisation est{' '}
                    <code className="bg-red-100 px-1 rounded">/oauth/consent</code>.
                  </p>
                </div>
              </div>
            ) : details ? (
              <div className="space-y-5">
                <div>
                  <p className="text-sm text-slate-600">
                    L'application suivante demande l'accès à votre compte
                    {userEmail ? (
                      <>
                        {' '}
                        (<strong className="text-slate-800">{userEmail}</strong>)
                      </>
                    ) : null}
                    :
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-blue-600" />
                    <span className="font-bold text-slate-900">
                      {details.client?.name || 'Application tierce'}
                    </span>
                  </div>
                  {details.client?.client_id && (
                    <p className="text-[11px] text-slate-500 font-mono break-all">
                      client_id: {details.client.client_id}
                    </p>
                  )}
                  {(details.redirect_uri || details.redirect_url) && (
                    <p className="text-[11px] text-slate-500 flex items-start gap-1">
                      <ExternalLink className="h-3 w-3 mt-0.5 shrink-0" />
                      <span className="break-all">
                        Redirect: {details.redirect_uri || details.redirect_url}
                      </span>
                    </p>
                  )}
                </div>

                {scopes.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Permissions demandées
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {scopes.map((scope) => (
                        <li
                          key={scope}
                          className="flex items-center gap-2 text-sm text-slate-700 bg-white border border-slate-100 rounded-lg px-3 py-2"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="font-medium">{scopeLabels[scope] || scope}</span>
                          <code className="ml-auto text-[10px] text-slate-400">{scope}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    disabled={acting}
                    onClick={handleDeny}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm py-2.5 disabled:opacity-60"
                  >
                    <X className="h-4 w-4" />
                    Refuser
                  </button>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={handleApprove}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2.5 disabled:opacity-60"
                  >
                    {acting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Autoriser
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
