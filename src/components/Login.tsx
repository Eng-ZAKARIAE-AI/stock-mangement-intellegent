import React, { useState } from 'react';
import { Plane, Lock, Mail, UserPlus, LogIn, AlertCircle, ArrowLeft } from 'lucide-react';
import { navigate } from '../lib/path';

interface LoginProps {
  redirect?: string;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignUp: (email: string, password: string, nomComplet?: string) => Promise<{ error: string | null }>;
  isAuthenticated: boolean;
}

export const Login: React.FC<LoginProps> = ({
  redirect,
  onSignIn,
  onSignUp,
  isAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nomComplet, setNomComplet] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already logged in → continue to redirect target
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(redirect || '/', { replace: true });
    }
  }, [isAuthenticated, redirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error: err } = await onSignIn(email.trim(), password);
        if (err) {
          setError(err);
        } else {
          navigate(redirect || '/', { replace: true });
        }
      } else {
        if (!nomComplet.trim()) {
          setError('Le nom complet est requis.');
          return;
        }
        const { error: err } = await onSignUp(email.trim(), password, nomComplet.trim());
        if (err) {
          setError(err);
        } else {
          setInfo(
            'Compte créé. Si la confirmation e-mail est activée, vérifiez votre boîte mail. Sinon, vous pouvez vous connecter.'
          );
          setMode('signin');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à l'application
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-600 text-white p-2.5 rounded-xl">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">StockAero Auth</h1>
              <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                OAuth 2.1 · Identity Provider
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-6">
            {mode === 'signin'
              ? 'Connectez-vous pour autoriser des applications tierces ou accéder au stock inter-aéroports.'
              : 'Créez un compte Supabase Auth (lié à votre profil stock).'}
          </p>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800 font-medium">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 mb-1 block">Nom complet</span>
                <div className="relative">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={nomComplet}
                    onChange={(e) => setNomComplet(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Ex: Ahmed Benali"
                  />
                </div>
              </label>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-slate-600 mb-1 block">E-mail</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="vous@aeroport.ma"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-600 mb-1 block">Mot de passe</span>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="••••••••"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm py-2.5 transition-colors"
            >
              {mode === 'signin' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {busy ? 'Patientez…' : mode === 'signin' ? 'Se connecter' : 'Créer le compte'}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500">
            {mode === 'signin' ? (
              <button
                type="button"
                className="font-semibold text-blue-600 hover:underline"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfo(null);
                }}
              >
                Pas de compte ? S'inscrire
              </button>
            ) : (
              <button
                type="button"
                className="font-semibold text-blue-600 hover:underline"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setInfo(null);
                }}
              >
                Déjà un compte ? Se connecter
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Powered by Supabase Auth · OAuth 2.1 Authorization Code + PKCE
        </p>
      </div>
    </div>
  );
};
