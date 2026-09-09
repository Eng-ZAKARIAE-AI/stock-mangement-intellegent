import React from 'react';
import { Shield, ShieldAlert, Database } from 'lucide-react';
import { DataService } from '../services/db';

interface SupabaseHelpProps {
  isDemo: boolean;
}

export const SupabaseHelp: React.FC<SupabaseHelpProps> = ({ isDemo }) => {
  const configured = !isDemo;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Database className="h-6 w-6 text-blue-600" />
        <h2 className="text-xl font-bold text-slate-900">Intégration Supabase</h2>
      </div>

      <div
        className={`p-4 rounded-lg border flex items-start space-x-3 text-sm ${
          configured
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}
      >
        {configured ? (
          <Shield className="h-5 w-5 shrink-0 mt-0.5" />
        ) : (
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 animate-pulse" />
        )}
        <span>
          {configured
            ? 'Connecté à Supabase. Les données sont synchronisées en temps réel avec votre projet Supabase.'
            : 'Mode Démo (Local). Configurez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env pour activer Supabase.'}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4 grid md:grid-cols-2 gap-4 text-sm">
        <div>
          <span className="font-semibold text-slate-600">Mode démo :</span>{' '}
          <span className={isDemo ? 'text-amber-700' : 'text-emerald-700'}>
            {isDemo ? 'Activé (LocalStorage)' : 'Désactivé'}
          </span>
        </div>
        <div>
          <span className="font-semibold text-slate-600">Client configuré :</span>{' '}
          <span className={configured ? 'text-emerald-700' : 'text-slate-500'}>
            {configured ? 'Oui' : 'Non'}
          </span>
        </div>
        <div>
          <span className="font-semibold text-slate-600">Service :</span> DataService
        </div>
        <div>
          <span className="font-semibold text-slate-600">isDemoMode()</span> :{' '}
          <span className={DataService.isDemoMode() ? 'text-amber-700' : 'text-emerald-700'}>
            {DataService.isDemoMode() ? 'true' : 'false'}
          </span>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600">
        <p className="font-semibold mb-1">Configuration requise (.env) :</p>
        <code className="block bg-white px-2 py-1 rounded border border-slate-200">
          VITE_SUPABASE_URL=https://votre-projet.supabase.co
        </code>
        <code className="block bg-white px-2 py-1 rounded border border-slate-200 mt-1">
          VITE_SUPABASE_ANON_KEY=votre-clé-anon
        </code>
      </div>
    </div>
  );
};
