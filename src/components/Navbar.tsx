import React from 'react';
import {
  Plane,
  Database,
  Shield,
  ShieldAlert,
  User,
  RefreshCw,
  LayoutDashboard,
  LogIn,
  LogOut,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { Profile, Site } from '../types';

interface NavbarProps {
  profiles: Profile[];
  sites: Site[];
  currentProfile: Profile | null;
  onSelectProfile: (profileId: string) => void;
  isDemo: boolean;
  onRefresh: () => void;
  activeTab: 'dashboard' | 'supabase';
  setActiveTab: (tab: 'dashboard' | 'supabase') => void;
  isAuthSession?: boolean;
  authEmail?: string | null;
  onSignOut?: () => void;
  onOpenLogin?: () => void;
  onOpenGrants?: () => void;
  onOpenOAuthDemo?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  profiles,
  sites,
  currentProfile,
  onSelectProfile,
  isDemo,
  onRefresh,
  activeTab,
  setActiveTab,
  isAuthSession = false,
  authEmail,
  onSignOut,
  onOpenLogin,
  onOpenGrants,
  onOpenOAuthDemo,
}) => {
  const currentSite = sites.find(s => s.id === currentProfile?.site_id);

  return (
    <header className="bg-white border-b border-slate-200 text-slate-800 shadow-xs" id="app-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Brand */}
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 text-white p-2 rounded-xl flex items-center justify-center shadow-sm">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 font-sans">StockAero</h1>
              <p className="text-[10px] text-slate-400 font-sans tracking-widest uppercase font-semibold">Inter-Airport Maroc</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="hidden md:flex space-x-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <LayoutDashboard className={`h-4 w-4 ${activeTab === 'dashboard' ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>Tableau de Bord</span>
            </button>
            <button
              onClick={() => setActiveTab('supabase')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                activeTab === 'supabase'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Database className={`h-4 w-4 ${activeTab === 'supabase' ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>Intégration Supabase</span>
            </button>
          </div>

          {/* Right side: Auth Mapper & State indicator */}
          <div className="flex items-center space-x-3">
            {/* Supabase Status Indicator */}
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200">
              {isDemo ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
                  <span className="text-[10px] text-amber-700 font-sans font-bold uppercase tracking-wider">Mode Démo (Local)</span>
                </>
              ) : (
                <>
                  <Shield className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[10px] text-emerald-700 font-sans font-bold uppercase tracking-wider">Supabase Connecté</span>
                </>
              )}
            </div>

            {/* Refresh Sync */}
            <button
              onClick={onRefresh}
              title="Forcer la synchronisation"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            {/* OAuth tools */}
            {!isDemo && (
              <>
                <button
                  type="button"
                  onClick={onOpenOAuthDemo}
                  title="Client de test OAuth 2.1 PKCE"
                  className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  OAuth Test
                </button>
                {isAuthSession && (
                  <button
                    type="button"
                    onClick={onOpenGrants}
                    title="Applications OAuth autorisées"
                    className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Grants
                  </button>
                )}
              </>
            )}

            {/* Profile / Auth */}
            <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <div className="text-left hidden sm:block">
                <div className="text-xs font-bold text-slate-800">
                  {currentProfile
                    ? currentProfile.nom_complet
                    : isAuthSession
                      ? authEmail || 'Compte Auth'
                      : 'Aucun Utilisateur'}
                </div>
                <div className="text-[10px] text-slate-500 font-medium flex items-center space-x-1.5 mt-0.5">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                    isAuthSession
                      ? 'bg-emerald-500'
                      : currentProfile?.role === 'Manager'
                        ? 'bg-blue-600'
                        : 'bg-slate-500'
                  }`}></span>
                  <span>
                    {isAuthSession && 'Auth · '}
                    {currentProfile?.role || (isAuthSession ? 'session' : '—')}
                    {currentSite
                      ? ` (${currentSite.nom_aeroport.split(' ')[2] || currentSite.nom_aeroport})`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Profile switcher only when not bound to Auth session */}
              {!isAuthSession && (
                <select
                  id="profile-auth-selector"
                  value={currentProfile?.id || ''}
                  onChange={(e) => onSelectProfile(e.target.value)}
                  className="bg-white text-slate-700 text-xs border border-slate-200 rounded-lg p-1 ml-1.5 focus:ring-1 focus:ring-blue-500 outline-none font-medium shadow-2xs"
                >
                  {profiles.map((p) => {
                    const s = sites.find(site => site.id === p.site_id);
                    const airportName = s ? s.nom_aeroport.replace("Aéroport de ", "") : "National";
                    return (
                      <option key={p.id} value={p.id}>
                        {p.nom_complet} ({p.role} - {airportName})
                      </option>
                    );
                  })}
                </select>
              )}

              {isAuthSession ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Se déconnecter"
                  className="ml-1 p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              ) : (
                !isDemo && (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    title="Se connecter (Supabase Auth)"
                    className="ml-1 p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile navigation tabs */}
      <div className="md:hidden flex justify-around border-t border-slate-200 bg-white px-2 py-1.5">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide uppercase transition-all ${
            activeTab === 'dashboard' ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          <span>Dashboard</span>
        </button>
        <button
          onClick={() => setActiveTab('supabase')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide uppercase transition-all ${
            activeTab === 'supabase' ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          <span>Intégration</span>
        </button>
      </div>
    </header>
  );
};
