import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { TechnicianDashboard } from './components/TechnicianDashboard';
import { ManagerDashboard } from './components/ManagerDashboard';
import { SupabaseHelp } from './components/SupabaseHelp';
import { Login } from './components/Login';
import { OAuthConsent } from './components/OAuthConsent';
import { OAuthGrants } from './components/OAuthGrants';
import { OAuthDemoClient } from './components/OAuthDemoClient';
import { DataService } from './services/db';
import { MockDB } from './services/mockDb';
import { Site, Profile, Piece, StockWithDetails, DemandeWithDetails, TransfertLog } from './types';
import { ShieldAlert, AlertCircle, Info, RefreshCw, MessageSquare } from 'lucide-react';
import { useAuthSession } from './hooks/useAuthSession';
import { AppRoute, parseRoute, usePathnameListener, navigate } from './lib/path';
import { FeedbackForm } from './components/FeedbackForm';

export default function App() {
  // SPA route (OAuth consent / login / main app)
  const [route, setRoute] = useState<AppRoute>(() => parseRoute());

  // Navigation tabs at global level
  const [activeTab, setActiveTab] = useState<'dashboard' | 'supabase'>('dashboard');
  
  // Feedback form state
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  // Database core state arrays
  const [sites, setSites] = useState<Site[]>([]);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [stocks, setStocks] = useState<StockWithDetails[]>([]);
  const [demandes, setDemandes] = useState<DemandeWithDetails[]>([]);
  const [logs, setLogs] = useState<TransfertLog[]>([]);

  // Authenticated state (stock profile + Supabase Auth session)
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const auth = useAuthSession();

  // Sync state
  const [isLoading, setIsLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Path routing (no react-router)
  useEffect(() => {
    const sync = () => setRoute(parseRoute());
    return usePathnameListener(sync);
  }, []);

  // Load everything from DB (Supabase or LocalStorage Mock depending on env configuration)
  const loadAllData = useCallback(async () => {
    try {
      setIsDemo(DataService.isDemoMode());
      
      const [allSites, allPieces, allProfiles, allStocks, allDemandes, allLogs] = await Promise.all([
        DataService.getSites(),
        DataService.getPieces(),
        DataService.getProfiles(),
        DataService.getStocksWithDetails(),
        DataService.getDemandesWithDetails(),
        DataService.getLogs()
      ]);

      setSites(allSites);
      setPieces(allPieces);
      setProfiles(allProfiles);
      setStocks(allStocks);
      setDemandes(allDemandes);
      setLogs(allLogs);

      // Prefer real Auth user → profile id match; else demo profile switcher
      const authUserId = auth.user?.id;
      if (authUserId && allProfiles.length > 0) {
        const linked = allProfiles.find((p) => p.id === authUserId);
        if (linked) {
          setCurrentProfile(linked);
          localStorage.setItem('inter_airport_current_user_id', linked.id);
        } else {
          // Auth works for OAuth, but stock profile row is missing
          setCurrentProfile(null);
        }
      } else if (allProfiles.length > 0) {
        const cachedUserId = localStorage.getItem('inter_airport_current_user_id');
        const defaultUser =
          allProfiles.find((p) => p.id === cachedUserId) ||
          allProfiles.find((p) => p.role === 'Technicien') ||
          allProfiles[0];

        setCurrentProfile(defaultUser);
        if (defaultUser) {
          localStorage.setItem('inter_airport_current_user_id', defaultUser.id);
        }
      }
    } catch (err) {
      console.error('Error loading data:', err);
      showNotification('Erreur de synchronisation avec la base de données.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [auth.user?.id]);

  // Set up realtime sync subscribers
  useEffect(() => {
    loadAllData();

    // Subscribe to real-time events for both Demandes and Stocks
    const unsubscribeDemandes = DataService.subscribeToDemandes(() => {
      console.log('Realtime Update: demandes changed, reloading...');
      // Soft refresh of data
      DataService.getDemandesWithDetails().then(setDemandes);
      DataService.getLogs().then(setLogs);
    });

    const unsubscribeStocks = DataService.subscribeToStocks(() => {
      console.log('Realtime Update: stocks changed, reloading...');
      DataService.getStocksWithDetails().then(setStocks);
    });

    return () => {
      unsubscribeDemandes();
      unsubscribeStocks();
    };
  }, [loadAllData]);

  // Re-map profile when auth session changes after data is loaded
  useEffect(() => {
    if (!auth.user?.id || profiles.length === 0) return;
    const linked = profiles.find((p) => p.id === auth.user!.id);
    if (linked) {
      setCurrentProfile(linked);
      localStorage.setItem('inter_airport_current_user_id', linked.id);
    }
  }, [auth.user?.id, profiles]);

  // Toast helper
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Change active simulated user (demo / unauthenticated only)
  const handleSelectProfile = (profileId: string) => {
    if (auth.isAuthenticated) {
      showNotification('Profil fixé par la session Supabase Auth (OAuth).', 'info');
      return;
    }
    const user = profiles.find(p => p.id === profileId);
    if (user) {
      setCurrentProfile(user);
      localStorage.setItem('inter_airport_current_user_id', user.id);
      // If we are in local demo mode, tell MockDB so that operations are made by this user
      MockDB.setCurrentUserId(user.id);
      showNotification(`Connecté en tant que ${user.nom_complet} (${user.role})`, 'info');
    }
  };

  const handleSignOut = async () => {
    await auth.signOut();
    showNotification('Session fermée.', 'info');
    navigate('/');
  };

  // ==========================================
  // OPERATION HANDLERS
  // ==========================================

  const handleDecrementStock = async (pieceId: string) => {
    if (!currentProfile) return;
    const success = await DataService.decrementStock(currentProfile.site_id, pieceId, 1);
    if (success) {
      showNotification('Pièce déclarée comme utilisée sur site (-1)');
      // Trigger update manually to keep views fresh
      const updatedStocks = await DataService.getStocksWithDetails();
      setStocks(updatedStocks);
    } else {
      showNotification('Stock physique insuffisant pour effectuer cette décrémentation.', 'error');
    }
  };

  const handleUpdateStockQuantity = async (siteId: string, pieceId: string, qty: number) => {
    const success = await DataService.updateStockQuantity(siteId, pieceId, qty);
    if (success) {
      showNotification('Quantité de stock ajustée avec succès !');
      const updatedStocks = await DataService.getStocksWithDetails();
      setStocks(updatedStocks);
    } else {
      showNotification("Erreur lors de l'ajustement du stock.", 'error');
    }
  };

  const handleCreateDemande = async (pieceId: string, qty: number) => {
    if (!currentProfile) return;
    const piece = pieces.find(p => p.id === pieceId);
    const pieceNom = piece ? piece.nom_piece : 'matériel';

    const result = await DataService.createDemande(pieceId, qty, currentProfile.site_id, currentProfile.id);
    if (result) {
      showNotification(`Demande d'aide nationale créée pour ${qty}x "${pieceNom}" !`);
      const updatedDemandes = await DataService.getDemandesWithDetails();
      setDemandes(updatedDemandes);
    } else {
      showNotification('Erreur de création de la demande.', 'error');
    }
  };

  const handleProposerPiece = async (demandeId: string) => {
    if (!currentProfile) return;
    const success = await DataService.proposerPiece(demandeId, currentProfile.site_id);
    if (success) {
      showNotification('Proposition expédiée ! Attente de la validation du Manager.');
      const updatedDemandes = await DataService.getDemandesWithDetails();
      setDemandes(updatedDemandes);
    } else {
      showNotification('Votre stock local physique est insuffisant pour répondre favorablement.', 'error');
    }
  };

  const handleValiderDemande = async (demandeId: string) => {
    if (!currentProfile) return;
    const success = await DataService.validerDemande(demandeId, currentProfile.id, currentProfile.nom_complet);
    if (success) {
      showNotification('Transfert validé ! La pièce est réservée et en cours d\'acheminement.');
      const [updatedDemandes, updatedStocks] = await Promise.all([
        DataService.getDemandesWithDetails(),
        DataService.getStocksWithDetails()
      ]);
      setDemandes(updatedDemandes);
      setStocks(updatedStocks);
    } else {
      showNotification("Erreur de validation. Vérifiez si l'aéroport fournisseur dispose toujours de la pièce.", 'error');
    }
  };

  const handleRefuserDemande = async (demandeId: string) => {
    const success = await DataService.refuserDemande(demandeId);
    if (success) {
      showNotification('Proposition refusée. La demande est ré-ouverte à la recherche nationale.');
      const updatedDemandes = await DataService.getDemandesWithDetails();
      setDemandes(updatedDemandes);
    } else {
      showNotification('Erreur de traitement.', 'error');
    }
  };

  const handleAnnulerDemande = async (demandeId: string) => {
    if (!currentProfile) return;
    const success = await DataService.annulerDemande(demandeId, currentProfile.nom_complet);
    if (success) {
      showNotification('Demande annulée et transaction archivée.');
      const [updatedDemandes, updatedStocks, updatedLogs] = await Promise.all([
        DataService.getDemandesWithDetails(),
        DataService.getStocksWithDetails(),
        DataService.getLogs()
      ]);
      setDemandes(updatedDemandes);
      setStocks(updatedStocks);
      setLogs(updatedLogs);
    } else {
      showNotification("Impossible d'annuler cette demande.", 'error');
    }
  };

  const handleConfirmerReception = async (demandeId: string) => {
    const success = await DataService.confirmerReception(demandeId);
    if (success) {
      showNotification('Félicitations ! Matériel reçu et inventaires synchronisés de manière définitive.');
      const [updatedDemandes, updatedStocks, updatedLogs] = await Promise.all([
        DataService.getDemandesWithDetails(),
        DataService.getStocksWithDetails(),
        DataService.getLogs()
      ]);
      setDemandes(updatedDemandes);
      setStocks(updatedStocks);
      setLogs(updatedLogs);
    } else {
      showNotification('Erreur de confirmation de réception.', 'error');
    }
  };

  const handleAddPieceToCatalogue = async (nom: string, description: string, codeBarre: string) => {
    const result = await DataService.addPieceToCatalogue(nom, description, codeBarre);
    if (result) {
      const [allPieces, allStocks] = await Promise.all([
        DataService.getPieces(),
        DataService.getStocksWithDetails()
      ]);
      setPieces(allPieces);
      setStocks(allStocks);
    }
  };

  const handleCreateProfile = async (nom: string, role: 'Manager' | 'Technicien', siteId: string) => {
    const result = await DataService.createProfile(nom, role, siteId);
    if (result) {
      const allProfiles = await DataService.getProfiles();
      setProfiles(allProfiles);
    }
  };

  const handleDeleteProfile = async (id: string) => {
    // Prevent deleting self
    if (currentProfile && currentProfile.id === id) {
      showNotification("Vous ne pouvez pas supprimer votre propre compte en cours d'utilisation !", 'error');
      return;
    }
    const success = await DataService.deleteProfile(id);
    if (success) {
      showNotification('Compte d\'accès supprimé avec succès.');
      const allProfiles = await DataService.getProfiles();
      setProfiles(allProfiles);
    }
  };

  // ——— OAuth / Auth routes (Authorization Server UI) ———
  if (route.name === 'login') {
    return (
      <Login
        redirect={route.redirect}
        onSignIn={auth.signIn}
        onSignUp={auth.signUp}
        isAuthenticated={auth.isAuthenticated}
      />
    );
  }

  if (route.name === 'oauth-consent') {
    return (
      <OAuthConsent
        authorizationId={route.authorizationId}
        isAuthenticated={auth.isAuthenticated}
        authReady={auth.ready}
        userEmail={auth.user?.email}
      />
    );
  }

  if (route.name === 'oauth-grants') {
    return <OAuthGrants isAuthenticated={auth.isAuthenticated} authReady={auth.ready} />;
  }

  if (route.name === 'oauth-demo-client') {
    return <OAuthDemoClient />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-800" id="airport-main-app">
      {/* Dynamic Toast Notifications */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 animate-bounce max-w-sm">
          <div className={`p-4 rounded-xl shadow-xl border flex items-start space-x-3 text-xs font-semibold ${
            notification.type === 'success' 
              ? 'bg-emerald-500 border-emerald-600 text-slate-950' 
              : notification.type === 'error'
              ? 'bg-red-600 border-red-700 text-white'
              : 'bg-slate-900 border-slate-950 text-slate-200'
          }`}>
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Navbar Container */}
      <Navbar
        profiles={profiles}
        sites={sites}
        currentProfile={currentProfile}
        onSelectProfile={handleSelectProfile}
        isDemo={isDemo}
        onRefresh={loadAllData}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAuthSession={auth.isAuthenticated}
        authEmail={auth.user?.email}
        onSignOut={handleSignOut}
        onOpenLogin={() => navigate('/login')}
        onOpenGrants={() => navigate('/oauth/grants')}
        onOpenOAuthDemo={() => navigate('/oauth/demo-client')}
      />

      {/* Main Body Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Loading overlay */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin" />
            <p className="text-sm font-semibold text-slate-500">Chargement des données de l'Aéroport...</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Demo mode alert strip */}
            {isDemo && activeTab === 'dashboard' && (
              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-800 rounded-xl p-4 flex items-center justify-between text-xs font-medium">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0" />
                  <span>
                    Vous naviguez en <strong>Mode Démo</strong> (les données sont persistées localement dans votre navigateur). Pour relier votre base SQL Supabase réelle, ouvrez l'onglet <strong>Intégration Supabase</strong>.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('supabase')}
                  className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 px-3 py-1.5 rounded-lg font-bold transition-colors ml-4 shrink-0"
                >
                  Configurer Supabase
                </button>
              </div>
            )}

            {/* Render selected view */}
            {activeTab === 'supabase' ? (
              <SupabaseHelp isDemo={isDemo} />
            ) : currentProfile?.role === 'Manager' ? (
              <ManagerDashboard
                currentProfile={currentProfile}
                sites={sites}
                pieces={pieces}
                stocks={stocks}
                demandes={demandes}
                logs={logs}
                profiles={profiles}
                onValiderDemande={handleValiderDemande}
                onRefuserDemande={handleRefuserDemande}
                onAnnulerDemande={handleAnnulerDemande}
                onUpdateStockQuantity={handleUpdateStockQuantity}
                onAddPieceToCatalogue={handleAddPieceToCatalogue}
                onCreateProfile={handleCreateProfile}
                onDeleteProfile={handleDeleteProfile}
              />
            ) : currentProfile ? (
              <TechnicianDashboard
                currentProfile={currentProfile}
                sites={sites}
                pieces={pieces}
                stocks={stocks}
                demandes={demandes}
                onDecrementStock={handleDecrementStock}
                onUpdateStockQuantity={handleUpdateStockQuantity}
                onCreateDemande={handleCreateDemande}
                onProposerPiece={handleProposerPiece}
                onConfirmerReception={handleConfirmerReception}
                isDemo={isDemo}
              />
            ) : (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 space-y-3">
                <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                <h3 className="font-bold text-slate-800">
                  {auth.isAuthenticated
                    ? 'Profil stock manquant pour ce compte Auth'
                    : 'Aucun profil utilisateur détecté'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {auth.isAuthenticated
                    ? `Connecté en tant que ${auth.user?.email}. Créez une ligne dans public.profiles avec id = auth.users.id (${auth.user?.id}), ou utilisez un Manager pour créer le profil avec le même UUID.`
                    : 'Créez un profil pour commencer, ou connectez-vous via Supabase Auth.'}
                </p>
                {!auth.isAuthenticated && !isDemo && (
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="mt-2 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Se connecter
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-slate-600">Inter-Airport Maroc MVP</span>
            <span>&bull; Système d'entraide de maintenance aéroportuaire</span>
          </div>
        </div>
      </footer>

      {/* Floating Feedback Button */}
      <button
        onClick={() => setIsFeedbackOpen(true)}
        className="fixed bottom-6 left-6 z-40 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:scale-105 flex items-center justify-center group"
        title="Donner un avis"
      >
        <MessageSquare className="h-6 w-6" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 transition-all duration-300 ease-in-out font-medium text-sm">
          Avis
        </span>
      </button>

      {/* Feedback Modal */}
      {isFeedbackOpen && (
        <FeedbackForm 
          onClose={() => setIsFeedbackOpen(false)}
          onSuccess={() => {
            setIsFeedbackOpen(false);
            showNotification('Merci pour vos commentaires !', 'success');
          }}
          userName={currentProfile?.nom_complet}
          userEmail={auth.user?.email}
        />
      )}
    </div>
  );
}
