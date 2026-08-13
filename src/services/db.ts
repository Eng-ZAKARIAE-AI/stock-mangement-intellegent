import { getSupabase as getSupabaseRaw, isSupabaseConfigured } from '../supabaseClient';
const getSupabase = () => getSupabaseRaw() as any;
import { MockDB } from './mockDb';
import { Site, Profile, Piece, Stock, Demande, TransfertLog, StockWithDetails, DemandeWithDetails } from '../types';

export const DataService = {
  // Check if we are running in real Supabase mode or Mock Demo mode
  isDemoMode: (): boolean => {
    return !isSupabaseConfigured();
  },

  getSites: async (): Promise<Site[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getSites();
    }
    
    const supabase = getSupabase()!;
    const { data, error } = await supabase
      .from('sites')
      .select('*')
      .order('nom_aeroport', { ascending: true });

    if (error) {
      console.error('Supabase getSites error, falling back to mock:', error);
      return MockDB.getSites();
    }
    return data || [];
  },

  getPieces: async (): Promise<Piece[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getPieces();
    }

    const supabase = getSupabase()!;
    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .order('nom_piece', { ascending: true });

    if (error) {
      console.error('Supabase getPieces error, falling back to mock:', error);
      return MockDB.getPieces();
    }
    return data || [];
  },

  getProfiles: async (): Promise<Profile[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getProfiles();
    }

    const supabase = getSupabase()!;
    const { data, error } = await supabase
      .from('profiles')
      .select('*');

    if (error) {
      console.error('Supabase getProfiles error, falling back to mock:', error);
      return MockDB.getProfiles();
    }
    return data || [];
  },

  getStocksWithDetails: async (): Promise<StockWithDetails[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getStocksWithDetails();
    }

    const supabase = getSupabase()!;
    // Join sites and pieces
    const { data, error } = await supabase
      .from('stocks')
      .select(`
        id,
        site_id,
        piece_id,
        quantite,
        sites!inner(nom_aeroport),
        pieces!inner(nom_piece, description, code_barre)
      `);

    if (error) {
      console.error('Supabase getStocksWithDetails error, falling back to mock:', error);
      return MockDB.getStocksWithDetails();
    }

    const mapped = (data || []).map((item: any) => ({
      id: item.id,
      site_id: item.site_id,
      piece_id: item.piece_id,
      quantite: item.quantite,
      site_nom: item.sites?.nom_aeroport || 'Inconnu',
      piece_nom: item.pieces?.nom_piece || 'Pièce Inconnue',
      piece_desc: item.pieces?.description || '',
      piece_code_barre: item.pieces?.code_barre || ''
    }));

    return mapped;
  },

  getDemandesWithDetails: async (): Promise<DemandeWithDetails[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getDemandesWithDetails();
    }

    const supabase = getSupabase()!;
    // Note: We perform manual joins if needed, or structured selects
    const { data, error } = await supabase
      .from('demandes')
      .select(`
        id,
        piece_id,
        quantite,
        site_demandeur_id,
        site_fournisseur_id,
        statut,
        cree_par,
        created_at,
        pieces!inner(nom_piece, code_barre),
        site_demandeur:sites!site_demandeur_id(nom_aeroport),
        site_fournisseur:sites!site_fournisseur_id(nom_aeroport),
        profiles!cree_par(nom_complet)
      `);

    if (error) {
      console.error('Supabase getDemandesWithDetails error, falling back to mock:', error);
      return MockDB.getDemandesWithDetails();
    }

    const mapped = (data || []).map((item: any) => ({
      id: item.id,
      piece_id: item.piece_id,
      quantite: item.quantite,
      site_demandeur_id: item.site_demandeur_id,
      site_fournisseur_id: item.site_fournisseur_id,
      statut: item.statut,
      cree_par: item.cree_par,
      created_at: item.created_at,
      piece_nom: item.pieces?.nom_piece || 'Pièce Inconnue',
      piece_code_barre: item.pieces?.code_barre || '',
      site_demandeur_nom: item.site_demandeur?.nom_aeroport || 'Inconnu',
      site_fournisseur_nom: item.site_fournisseur?.nom_aeroport || null,
      cree_par_nom: item.profiles?.nom_complet || 'Anonyme'
    }));

    return mapped;
  },

  getLogs: async (): Promise<TransfertLog[]> => {
    if (DataService.isDemoMode()) {
      return MockDB.getLogs();
    }

    const supabase = getSupabase()!;
    const { data, error } = await supabase
      .from('transfert_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getLogs error, falling back to mock:', error);
      return MockDB.getLogs();
    }
    return data || [];
  },

  decrementStock: async (siteId: string, pieceId: string, amount: number = 1): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.decrementStock(siteId, pieceId, amount);
    }

    const supabase = getSupabase()!;
    
    // Check quantity first
    const { data: stockData, error: stockErr } = await supabase
      .from('stocks')
      .select('quantite')
      .eq('site_id', siteId)
      .eq('piece_id', pieceId)
      .maybeSingle();

    if (stockErr || !stockData || stockData.quantite < amount) {
      return false;
    }

    const { error: updateErr } = await supabase
      .from('stocks')
      .update({ quantite: stockData.quantite - amount })
      .eq('site_id', siteId)
      .eq('piece_id', pieceId);

    return !updateErr;
  },

  updateStockQuantity: async (siteId: string, pieceId: string, newQuantity: number): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.updateStockQuantity(siteId, pieceId, newQuantity);
    }

    const supabase = getSupabase()!;
    // Try to update or insert if composite key doesn't exist (UPSERT)
    const { error } = await supabase
      .from('stocks')
      .upsert(
        { site_id: siteId, piece_id: pieceId, quantite: newQuantity },
        { onConflict: 'site_id,piece_id' }
      );

    return !error;
  },

  addPieceToCatalogue: async (nom: string, description: string, codeBarre: string): Promise<Piece | null> => {
    if (DataService.isDemoMode()) {
      return MockDB.addPieceToCatalogue(nom, description, codeBarre);
    }

    const supabase = getSupabase()!;
    const { data: newPiece, error: pieceErr } = await supabase
      .from('pieces')
      .insert({ nom_piece: nom, description, code_barre: codeBarre })
      .select()
      .single();

    if (pieceErr || !newPiece) {
      console.error('Error adding piece to catalogue:', pieceErr);
      return null;
    }

    // Automatically seed stock = 0 on all sites in Supabase
    const { data: sites, error: sitesErr } = await supabase.from('sites').select('id');
    if (!sitesErr && sites) {
      const stockInserts = sites.map(site => ({
        site_id: site.id,
        piece_id: newPiece.id,
        quantite: 0
      }));
      await supabase.from('stocks').insert(stockInserts);
    }

    return newPiece;
  },

  createDemande: async (pieceId: string, quantite: number, siteDemandeurId: string, userId: string): Promise<Demande | null> => {
    if (DataService.isDemoMode()) {
      return MockDB.createDemande(pieceId, quantite, siteDemandeurId, userId);
    }

    const supabase = getSupabase()!;
    const { data, error } = await supabase
      .from('demandes')
      .insert({
        piece_id: pieceId,
        quantite,
        site_demandeur_id: siteDemandeurId,
        site_fournisseur_id: null,
        statut: 'En attente',
        cree_par: userId,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating demande:', error);
      return null;
    }
    return data;
  },

  proposerPiece: async (demandeId: string, siteFournisseurId: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.proposerPiece(demandeId, siteFournisseurId);
    }

    const supabase = getSupabase()!;
    // Verify stock is sufficient
    const { data: dem, error: demErr } = await supabase
      .from('demandes')
      .select('piece_id, quantite')
      .eq('id', demandeId)
      .single();

    if (demErr || !dem) return false;

    const { data: stock, error: stockErr } = await supabase
      .from('stocks')
      .select('quantite')
      .eq('site_id', siteFournisseurId)
      .eq('piece_id', dem.piece_id)
      .maybeSingle();

    if (stockErr || !stock || stock.quantite < dem.quantite) {
      return false; // Not enough stock to make the proposition
    }

    const { error } = await supabase
      .from('demandes')
      .update({
        site_fournisseur_id: siteFournisseurId,
        statut: 'Proposition acceptée'
      })
      .eq('id', demandeId);

    return !error;
  },

  validerDemande: async (demandeId: string, managerUserId: string, managerName: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.validerDemande(demandeId, managerUserId);
    }

    const supabase = getSupabase()!;
    
    // Fetch details of demand
    const { data: dem, error: demErr } = await supabase
      .from('demandes')
      .select('piece_id, quantite, site_fournisseur_id')
      .eq('id', demandeId)
      .single();

    if (demErr || !dem || !dem.site_fournisseur_id) return false;

    // Decrement the stock of the supplier (Virtual Block)
    const success = await DataService.decrementStock(dem.site_fournisseur_id, dem.piece_id, dem.quantite);
    if (!success) return false;

    // Advance status
    const { error } = await supabase
      .from('demandes')
      .update({ statut: 'En cours d\'envoi' })
      .eq('id', demandeId);

    return !error;
  },

  refuserDemande: async (demandeId: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.refuserDemande(demandeId);
    }

    const supabase = getSupabase()!;
    const { error } = await supabase
      .from('demandes')
      .update({
        site_fournisseur_id: null,
        statut: 'En attente'
      })
      .eq('id', demandeId);

    return !error;
  },

  annulerDemande: async (demandeId: string, managerName: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.annulerDemande(demandeId, managerName);
    }

    const supabase = getSupabase()!;
    const { data: dem, error: demErr } = await supabase
      .from('demandes')
      .select(`
        id,
        piece_id,
        quantite,
        site_demandeur_id,
        site_fournisseur_id,
        statut,
        pieces(nom_piece),
        site_demandeur:sites!site_demandeur_id(nom_aeroport),
        site_fournisseur:sites!site_fournisseur_id(nom_aeroport)
      `)
      .eq('id', demandeId)
      .single();

    if (demErr || !dem) return false;

    // If stock was already virtual-blocked (En cours d'envoi), we must refund the supplier stock
    if (dem.statut === 'En cours d\'envoi' && dem.site_fournisseur_id) {
      const { data: stock, error: sErr } = await supabase
        .from('stocks')
        .select('quantite')
        .eq('site_id', dem.site_fournisseur_id)
        .eq('piece_id', dem.piece_id)
        .maybeSingle();

      if (!sErr && stock) {
        await supabase
          .from('stocks')
          .update({ quantite: stock.quantite + dem.quantite })
          .eq('site_id', dem.site_fournisseur_id)
          .eq('piece_id', dem.piece_id);
      }
    }

    // Insert Log
    await supabase
      .from('transfert_logs')
      .insert({
        demande_id: dem.id,
        piece_nom: dem.pieces?.nom_piece || 'Inconnu',
        quantite: dem.quantite,
        site_demandeur_nom: dem.site_demandeur?.nom_aeroport || 'Inconnu',
        site_fournisseur_nom: dem.site_fournisseur?.nom_aeroport || 'Aucun',
        statut_final: 'Annulé',
        valide_par: managerName,
        created_at: new Date().toISOString()
      });

    // Delete demande
    const { error: deleteErr } = await supabase
      .from('demandes')
      .delete()
      .eq('id', demandeId);

    return !deleteErr;
  },

  confirmerReception: async (demandeId: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.confirmerReception(demandeId);
    }

    const supabase = getSupabase()!;
    
    // Fetch detailed demand
    const { data: dem, error: demErr } = await supabase
      .from('demandes')
      .select(`
        id,
        piece_id,
        quantite,
        site_demandeur_id,
        site_fournisseur_id,
        statut,
        pieces(nom_piece),
        site_demandeur:sites!site_demandeur_id(nom_aeroport),
        site_fournisseur:sites!site_fournisseur_id(nom_aeroport)
      `)
      .eq('id', demandeId)
      .single();

    if (demErr || !dem || dem.statut !== 'En cours d\'envoi' || !dem.site_fournisseur_id) return false;

    // Increment requester stock (UPSERT)
    const { data: reqStock, error: reqStockErr } = await supabase
      .from('stocks')
      .select('quantite')
      .eq('site_id', dem.site_demandeur_id)
      .eq('piece_id', dem.piece_id)
      .maybeSingle();

    const currentQty = (!reqStockErr && reqStock) ? reqStock.quantite : 0;
    
    await supabase
      .from('stocks')
      .upsert(
        { site_id: dem.site_demandeur_id, piece_id: dem.piece_id, quantite: currentQty + dem.quantite },
        { onConflict: 'site_id,piece_id' }
      );

    // Add final receipt log
    await supabase
      .from('transfert_logs')
      .insert({
        demande_id: dem.id,
        piece_nom: dem.pieces?.nom_piece || 'Inconnu',
        quantite: dem.quantite,
        site_demandeur_nom: dem.site_demandeur?.nom_aeroport || 'Inconnu',
        site_fournisseur_nom: dem.site_fournisseur?.nom_aeroport || 'Inconnu',
        statut_final: 'Reçu',
        valide_par: 'Système (Auto)',
        created_at: new Date().toISOString()
      });

    // Delete completed request
    const { error: deleteErr } = await supabase
      .from('demandes')
      .delete()
      .eq('id', demandeId);

    return !deleteErr;
  },

  // Setup/profile management for manager
  createProfile: async (nom: string, role: 'Manager' | 'Technicien', siteId: string): Promise<Profile | null> => {
    if (DataService.isDemoMode()) {
      return MockDB.createProfile(nom, role, siteId);
    }

    const supabase = getSupabase()!;
    // Generate a unique uuid style for the profile (since it normally links to Auth users)
    // If we're creating manually, we'll assign a random UUID or handle it
    const id = crypto.randomUUID();
    const { data, error } = await supabase
      .from('profiles')
      .insert({ id, nom_complet: nom, role, site_id: siteId })
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      return null;
    }
    return data;
  },

  deleteProfile: async (id: string): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.deleteProfile(id);
    }

    const supabase = getSupabase()!;
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', id);

    return !error;
  },

  // Subscriptions for real-time
  subscribeToDemandes: (callback: () => void): (() => void) => {
    if (DataService.isDemoMode()) {
      window.addEventListener('mock-db-update', callback);
      return () => {
        window.removeEventListener('mock-db-update', callback);
      };
    }

    const supabase = getSupabase()!;
    const channel = supabase
      .channel('realtime:demandes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demandes' }, () => {
        callback();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToStocks: (callback: () => void): (() => void) => {
    if (DataService.isDemoMode()) {
      window.addEventListener('mock-db-update', callback);
      return () => {
        window.removeEventListener('mock-db-update', callback);
      };
    }

    const supabase = getSupabase()!;
    const channel = supabase
      .channel('realtime:stocks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stocks' }, () => {
        callback();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  submitFeedback: async (feedback: { nom: string; email: string; message: string; rating: number }): Promise<boolean> => {
    if (DataService.isDemoMode()) {
      return MockDB.submitFeedback(feedback);
    }

    const supabase = getSupabase()!;
    const { error } = await supabase
      .from('feedbacks')
      .insert({
        nom: feedback.nom,
        email: feedback.email,
        message: feedback.message,
        rating: feedback.rating
      });

    if (error) {
      console.error('Error submitting feedback:', error);
      return false;
    }
    return true;
  }
};
