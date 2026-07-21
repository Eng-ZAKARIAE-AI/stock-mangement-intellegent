import React, { useState } from 'react';
import { 
  Database, 
  Copy, 
  Check, 
  HelpCircle, 
  Key, 
  Terminal, 
  Cpu, 
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Code
} from 'lucide-react';

interface SupabaseHelpProps {
  isDemo: boolean;
}

export const SupabaseHelp: React.FC<SupabaseHelpProps> = ({ isDemo }) => {
  const [copied, setCopied] = useState(false);

  const sqlScript = `-- =====================================================================
-- Schema SQL pour l'application de gestion de stock et d'entraide inter-aéroports
-- Copier-coller ce script dans l'éditeur SQL de votre projet Supabase
-- =====================================================================

CREATE TABLE public.sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_aeroport TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY,
    nom_complet TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Manager', 'Technicien')),
    site_id UUID REFERENCES public.sites(id) ON DELETE SET NULL
);

CREATE TABLE public.pieces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_piece TEXT NOT NULL,
    description TEXT,
    code_barre TEXT NOT NULL UNIQUE
);

CREATE TABLE public.stocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
    piece_id UUID NOT NULL REFERENCES public.pieces(id) ON DELETE CASCADE,
    quantite INTEGER NOT NULL DEFAULT 0 CHECK (quantite >= 0),
    CONSTRAINT stocks_site_piece_unique UNIQUE (site_id, piece_id)
);

CREATE TABLE public.demandes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    piece_id UUID NOT NULL REFERENCES public.pieces(id) ON DELETE CASCADE,
    quantite INTEGER NOT NULL DEFAULT 1 CHECK (quantite > 0),
    site_demandeur_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
    site_fournisseur_id UUID REFERENCES public.sites(id) ON DELETE SET NULL,
    statut TEXT NOT NULL CHECK (statut IN ('En attente', 'Proposition acceptée', 'En cours d''envoi', 'Reçu')) DEFAULT 'En attente',
    cree_par UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.transfert_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    demande_id UUID NOT NULL,
    piece_nom TEXT NOT NULL,
    quantite INTEGER NOT NULL,
    site_demandeur_nom TEXT NOT NULL,
    site_fournisseur_nom TEXT NOT NULL,
    statut_final TEXT NOT NULL,
    valide_par TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- SEED DES DONNÉES DE BASE
INSERT INTO public.sites (id, nom_aeroport) VALUES
('b27f4d2c-81e1-456f-8013-6447881023a8', 'Aéroport de Nador-Al Aroui'),
('c53f3e9c-197e-4cfc-a492-9646c05daef4', 'Aéroport d''Oujda-Angads'),
('d11e2f9d-7212-4fb8-8d0c-11234c89da1b', 'Aéroport de Casablanca Mohammed V'),
('e39c4fa9-d419-4b6e-82bf-553b3dfa72ef', 'Aéroport de Marrakech-Ménara'),
('f88c3fa1-e523-41ef-bb6c-663c4dfa839f', 'Aéroport d''Agadir-Al Massira')
ON CONFLICT (nom_aeroport) DO NOTHING;

INSERT INTO public.pieces (id, nom_piece, description, code_barre) VALUES
('aa1a1a1a-1111-1111-1111-111111111111', 'Routeur Cisco ISR 4331', 'Routeur d''accès d''entreprise Cisco avec interfaces LAN/WAN haut débit.', 'CISCO-ISR-4331'),
('bb2b2b2b-2222-2222-2222-222222222222', 'Disque Dur SSD Crucial 1To', 'SSD Interne SATA 2.5" pour serveurs d''enregistrement.', 'SSD-CRUCIAL-1TB'),
('cc3c3c3c-3333-3333-3333-333333333333', 'Câble Réseau RJ45 Cat6 SSTP 15m', 'Câble Ethernet blindé cat 6 anti-interférences.', 'RJ45-CAT6-15M'),
('dd4d4d4d-4444-4444-4444-444444444444', 'Alimentation Redondante HP ProLiant 500W', 'Module d''alimentation à chaud pour serveurs Gen10.', 'HP-PWR-500W'),
('ee5e5e5e-5555-5555-5555-555555555555', 'Module SFP+ 10Gb Transceiver Single Mode', 'Module optique mono-mode LC 10km.', 'SFP-10G-SM-10K')
ON CONFLICT (code_barre) DO NOTHING;

INSERT INTO public.stocks (site_id, piece_id, quantite)
SELECT s.id, p.id, 0 FROM public.sites s CROSS JOIN public.pieces p
ON CONFLICT (site_id, piece_id) DO NOTHING;

-- ACTIVER TEMPS RÉEL SUR LES TABLES CLÉS
ALTER PUBLICATION supabase_realtime ADD TABLE public.demandes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stocks;`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-8" id="supabase-config-help">
      
      {/* 1. Status Hero Banner */}
      <div className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-6 ${
        isDemo 
          ? 'bg-amber-50 border-amber-200/50 text-amber-900' 
          : 'bg-emerald-50 border-emerald-200/50 text-emerald-900'
      }`}>
        <div className="flex items-start space-x-4">
          <div className={`p-3 rounded-xl shrink-0 ${
            isDemo ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {isDemo ? <ShieldAlert className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6 animate-pulse" />}
          </div>
          <div>
            <h3 className="font-extrabold text-sm md:text-base">
              {isDemo 
                ? "Connexion active : Mode Démo (Stockage Local Réactif)" 
                : "Connexion active : Serveur de Base de Données Supabase"}
            </h3>
            <p className="text-xs mt-1 text-slate-600 max-w-xl">
              {isDemo 
                ? "L'application fonctionne en vase clos à l'aide de LocalStorage. Vos modifications et transferts d'entraide inter-sites sont persistés sur votre navigateur et simulent le temps réel à la perfection pour vous permettre de tester tous les workflows." 
                : "Vos tables PostgreSQL et le flux de notification de demandes Websocket Temps Réel sont gérés par votre propre infrastructure cloud Supabase."}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <a 
            href="https://supabase.com/dashboard" 
            target="_blank" 
            rel="noopener noreferrer"
            className={`inline-flex items-center space-x-1.5 text-xs font-bold px-4 py-2.5 rounded-xl transition-all ${
              isDemo 
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md shadow-amber-500/20' 
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/20'
            }`}
          >
            <span>Console Supabase</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* 2. Step-by-Step Connection Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
        
        {/* Left Side: Setup Steps */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-800 text-sm flex items-center space-x-2">
            <Key className="h-4.5 w-4.5 text-sky-500" />
            <span>Connecter votre Projet Supabase (3 étapes)</span>
          </h4>

          <ol className="space-y-4 text-slate-600">
            <li className="relative pl-6">
              <span className="absolute left-0 top-0.5 w-4.5 h-4.5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">1</span>
              <div className="font-semibold text-slate-800">Créez un projet sur Supabase</div>
              <p className="mt-0.5">Allez sur <a href="https://supabase.com" target="_blank" className="text-sky-500 underline font-medium">supabase.com</a> et créez un projet gratuit (choisissez la région la plus proche, e.g. Europe ou Afrique).</p>
            </li>

            <li className="relative pl-6">
              <span className="absolute left-0 top-0.5 w-4.5 h-4.5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">2</span>
              <div className="font-semibold text-slate-800">Configurez les Variables d'Environnement</div>
              <p className="mt-0.5">Dans les paramètres de votre projet Supabase (Project Settings &gt; API), copiez votre **Project URL** et votre **Anon Public Key**.</p>
              <p className="mt-1.5 text-slate-500 font-medium">Ouvrez le panneau <strong>Secrets / Paramètres</strong> de l'interface Google AI Studio et définissez :</p>
              <ul className="list-disc pl-4 mt-1 space-y-1 font-mono text-[10px] text-slate-500">
                <li><strong className="text-slate-700">VITE_SUPABASE_URL</strong> = [Votre URL]</li>
                <li><strong className="text-slate-700">VITE_SUPABASE_ANON_KEY</strong> = [Votre Clé Anon]</li>
              </ul>
            </li>

            <li className="relative pl-6">
              <span className="absolute left-0 top-0.5 w-4.5 h-4.5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">3</span>
              <div className="font-semibold text-slate-800">Déployez les Tables SQL (En face)</div>
              <p className="mt-0.5">Copiez le script SQL fourni à droite, accédez à la section <strong>SQL Editor</strong> de votre projet Supabase, collez-le et cliquez sur <strong>Run</strong>.</p>
            </li>
          </ol>
        </div>

        {/* Right Side: Copy paste DDL SQL */}
        <div className="bg-slate-950 text-slate-300 p-6 rounded-2xl border border-slate-800 shadow-sm flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-100 text-sm flex items-center space-x-2">
              <Terminal className="h-4.5 w-4.5 text-sky-400" />
              <span>Script de Structure SQL PostgreSQL</span>
            </h4>

            <button
              onClick={copyToClipboard}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white px-3 py-1.5 rounded-lg font-bold transition-all"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-green-400" />
                  <span className="text-[10px] text-green-400">Copié !</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-[10px]">Copier le Script</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-400">Ce script crée l'ensemble des tables (<code>sites</code>, <code>profiles</code>, <code>pieces</code>, <code>stocks</code>, <code>demandes</code>, <code>transfert_logs</code>), applique des permissions simplifiées pour le prototype MVP et initialise le flux Realtime de Supabase.</p>

          <div className="grow overflow-y-auto max-h-[220px] rounded-lg bg-slate-900 p-4 font-mono text-[9px] text-slate-400 leading-relaxed border border-slate-800/80">
            <pre className="whitespace-pre">{sqlScript}</pre>
          </div>
        </div>

      </div>
    </div>
  );
};
