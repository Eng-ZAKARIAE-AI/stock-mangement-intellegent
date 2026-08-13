-- =====================================================================
-- Schema SQL pour l'application de gestion de stock et d'entraide inter-aéroports
-- Copier-coller ce script dans l'éditeur SQL de votre projet Supabase
-- =====================================================================

-- 1. Table des Sites (Aéroports)
CREATE TABLE IF NOT EXISTS public.sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_aeroport TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Table des Profils Utilisateurs (Liés à Auth Supabase ou créés directement)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY, -- Référence auth.users.id
    nom_complet TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Manager', 'Technicien')),
    site_id UUID REFERENCES public.sites(id) ON DELETE SET NULL
);

-- 3. Table des Pièces de Rechange (Catalogue Unique)
CREATE TABLE IF NOT EXISTS public.pieces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_piece TEXT NOT NULL,
    description TEXT,
    code_barre TEXT NOT NULL UNIQUE
);

-- 4. Table des Stocks par Aéroport
CREATE TABLE IF NOT EXISTS public.stocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
    piece_id UUID NOT NULL REFERENCES public.pieces(id) ON DELETE CASCADE,
    quantite INTEGER NOT NULL DEFAULT 0 CHECK (quantite >= 0),
    CONSTRAINT stocks_site_piece_unique UNIQUE (site_id, piece_id)
);

-- 5. Table des Demandes d'Entraide Inter-Sites
CREATE TABLE IF NOT EXISTS public.demandes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    piece_id UUID NOT NULL REFERENCES public.pieces(id) ON DELETE CASCADE,
    quantite INTEGER NOT NULL DEFAULT 1 CHECK (quantite > 0),
    site_demandeur_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
    site_fournisseur_id UUID REFERENCES public.sites(id) ON DELETE SET NULL,
    statut TEXT NOT NULL CHECK (statut IN ('En attente', 'Proposition acceptée', 'En cours d''envoi', 'Reçu')) DEFAULT 'En attente',
    cree_par UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Table d'Historique des Transactions de Transfert (Logs Audit)
CREATE TABLE IF NOT EXISTS public.transfert_logs (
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

-- =====================================================================
-- SEED INITIAL (Données de test de base si besoin)
-- =====================================================================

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

-- Initialisation de stocks = 0 pour toutes les combinaisons site/pièce
INSERT INTO public.stocks (site_id, piece_id, quantite)
SELECT s.id, p.id, 0 
FROM public.sites s 
CROSS JOIN public.pieces p
ON CONFLICT (site_id, piece_id) DO NOTHING;

-- Mettre à jour quelques quantités de stocks de test
UPDATE public.stocks SET quantite = 3 WHERE site_id = 'd11e2f9d-7212-4fb8-8d0c-11234c89da1b' AND piece_id = 'aa1a1a1a-1111-1111-1111-111111111111'; -- CMN a 3 Cisco
UPDATE public.stocks SET quantite = 15 WHERE site_id = 'd11e2f9d-7212-4fb8-8d0c-11234c89da1b' AND piece_id = 'cc3c3c3c-3333-3333-3333-333333333333'; -- CMN a 15 câbles
UPDATE public.stocks SET quantite = 4 WHERE site_id = 'c53f3e9c-197e-4cfc-a492-9646c05daef4' AND piece_id = 'dd4d4d4d-4444-4444-4444-444444444444'; -- OUD a 4 HP PWR
UPDATE public.stocks SET quantite = 2 WHERE site_id = 'b27f4d2c-81e1-456f-8013-6447881023a8' AND piece_id = 'bb2b2b2b-2222-2222-2222-222222222222'; -- NDR a 2 SSD

-- =====================================================================
-- CONFIGURATION SECURITE & SUPABASE REALTIME
-- =====================================================================

-- Activer les politiques RLS permissives pour le MVP
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transfert_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permettre tout accès public aux sites" ON public.sites FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permettre tout accès public aux profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permettre tout accès public aux pieces" ON public.pieces FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permettre tout accès public aux stocks" ON public.stocks FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permettre tout accès public aux demandes" ON public.demandes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permettre tout accès public aux transfert_logs" ON public.transfert_logs FOR ALL USING (true) WITH CHECK (true);

-- Activer le flux Realtime pour les demandes et les stocks
ALTER PUBLICATION supabase_realtime ADD TABLE public.demandes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stocks;

-- 7. Table des feedbacks
CREATE TABLE IF NOT EXISTS public.feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom TEXT,
    email TEXT,
    message TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Permettre tout accès public aux feedbacks" ON public.feedbacks FOR ALL USING (true) WITH CHECK (true);
