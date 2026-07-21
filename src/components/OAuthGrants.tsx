import React, { useCallback, useEffect, useState } from 'react';
import { ShieldOff, Loader2, AlertCircle, RefreshCw, ArrowLeft, Trash2 } from 'lucide-react';
import { getSupabase } from '../supabaseClient';
import { buildLoginUrl, navigate } from '../lib/path';

interface OAuthGrantsProps {
  isAuthenticated: boolean;
  authReady: boolean;
}

type Grant = {
  id?: string;
  client_id: string;
  client_name?: string;
  scopes?: string[] | string;
  created_at?: string;
  updated_at?: string;
};

export const OAuthGrants: React.FC<OAuthGrantsProps> = ({ isAuthenticated, authReady }) => {
  const [grants, setGrants] = useState<Grant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) {
      setError('Supabase non configuré');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: err } = await (supabase.auth as any).oauth.getUserGrants();
    if (err) {
      setError(err.message);
      setGrants([]);
    } else {
      const list = Array.isArray(data) ? data : data?.grants || data?.data || [];
      setGrants(list);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      navigate(buildLoginUrl('/oauth/grants'), { replace: true });
      return;
    }
    load();
  }, [authReady, isAuthenticated, load]);

  const revoke = async (clientId: string) => {
    if (!confirm('Révoquer l\'accès de cette application ?')) return;
    setRevoking(clientId);
    const supabase = getSupabase();
    if (!supabase) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: err } = await (supabase.auth as any).oauth.revokeGrant(clientId);
    if (err) {
      setError(err.message);
    } else {
      await load();
    }
    setRevoking(null);
  };

  const formatScopes = (scopes?: string[] | string) => {
    if (!scopes) return '—';
    if (Array.isArray(scopes)) return scopes.join(', ');
    return scopes;
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour
        </button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Applications autorisées</h1>
            <p className="text-sm text-slate-500 mt-1">
              Gérer les clients OAuth 2.1 qui ont accès à votre compte.
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800"
            title="Actualiser"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : grants.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <ShieldOff className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">Aucune application autorisée</p>
            <p className="text-xs text-slate-500 mt-1">
              Quand un client OAuth demandera l'accès, il apparaîtra ici.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {grants.map((g) => (
              <li
                key={g.id || g.client_id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-slate-900 text-sm">
                    {g.client_name || 'Client OAuth'}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5 break-all">
                    {g.client_id}
                  </p>
                  <p className="text-xs text-slate-600 mt-2">
                    Scopes: <span className="font-medium">{formatScopes(g.scopes)}</span>
                  </p>
                  {g.created_at && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Autorisé le {new Date(g.created_at).toLocaleString('fr-MA')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={revoking === g.client_id}
                  onClick={() => revoke(g.client_id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg border border-red-100 disabled:opacity-50"
                >
                  {revoking === g.client_id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Révoquer
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
