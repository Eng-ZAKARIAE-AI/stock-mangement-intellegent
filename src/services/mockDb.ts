import { Site, Profile, Piece, Stock, Demande, TransfertLog, StockWithDetails, DemandeWithDetails, DemandeStatut } from '../types';

// Let's define the initial mock data
const INITIAL_SITES: Site[] = [
  { id: 'site-ndr', nom_aeroport: 'Aéroport de Nador-Al Aroui' },
  { id: 'site-oud', nom_aeroport: 'Aéroport d\'Oujda-Angads' },
  { id: 'site-cmn', nom_aeroport: 'Aéroport de Casablanca Mohammed V' },
  { id: 'site-rak', nom_aeroport: 'Aéroport de Marrakech-Ménara' },
  { id: 'site-aga', nom_aeroport: 'Aéroport d\'Agadir-Al Massira' }
];

const INITIAL_PROFILES: Profile[] = [
  { id: 'user-tech-ndr', nom_complet: 'Zakaria El Haddouchi', role: 'Technicien', site_id: 'site-ndr' },
  { id: 'user-tech-oud', nom_complet: 'Hamza Benjelloun', role: 'Technicien', site_id: 'site-oud' },
  { id: 'user-manager-cmn', nom_complet: 'Hicham Charmouh', role: 'Manager', site_id: 'site-cmn' },
  { id: 'user-tech-rak', nom_complet: 'Ahmed Tazi', role: 'Technicien', site_id: 'site-rak' }
];

const INITIAL_PIECES: Piece[] = [
  { id: 'piece-1', nom_piece: 'Routeur Cisco ISR 4331', description: 'Routeur d\'accès d\'entreprise Cisco avec interfaces LAN/WAN haut débit.', code_barre: 'CISCO-ISR-4331' },
  { id: 'piece-2', nom_piece: 'Disque Dur SSD Crucial 1To', description: 'SSD Interne SATA 2.5" pour la mise à niveau des serveurs d\'enregistrement d\'images de caméras.', code_barre: 'SSD-CRUCIAL-1TB' },
  { id: 'piece-3', nom_piece: 'Câble Réseau RJ45 Cat6 SSTP 15m', description: 'Câble Ethernet blindé de catégorie 6 pour connexions réseau haut débit sans interférences.', code_barre: 'RJ45-CAT6-15M' },
  { id: 'piece-4', nom_piece: 'Alimentation Redondante HP ProLiant 500W', description: 'Module d\'alimentation à chaud pour serveurs HP ProLiant DL360/DL380 Gen10.', code_barre: 'HP-PWR-500W' },
  { id: 'piece-5', nom_piece: 'Module SFP+ 10Gb Transceiver Single Mode', description: 'Module émetteur-récepteur à fibre optique 10G LC mono-mode 10km.', code_barre: 'SFP-10G-SM-10K' },
  { id: 'piece-6', nom_piece: 'Switch Netgear ProSafe 24 ports PoE+', description: 'Switch administrable de niveau 2 avec budget de puissance PoE+ de 190W.', code_barre: 'NETGEAR-24P-POE' },
  { id: 'piece-7', nom_piece: 'Imprimante ATB (Automated Ticket & Boarding Pass)', description: 'Imprimante thermique pour cartes d\'embarquement et billets d\'avion.', code_barre: 'ATB-PRINTER-01' },
  { id: 'piece-8', nom_piece: 'Imprimante BTB (Baggage Tag Boarding)', description: 'Imprimante thermique dédiée à l\'impression des étiquettes de bagages.', code_barre: 'BTB-PRINTER-01' },
  { id: 'piece-9', nom_piece: 'Lecteur Swipe Passeport', description: 'Lecteur MSR/MRZ pour la lecture des bandes magnétiques et zones optiques des passeports.', code_barre: 'SWIPE-PASSPORT-01' },
  { id: 'piece-10', nom_piece: 'Unité Centrale PC', description: 'PC poste de travail pour l\'enregistrement et le contrôle d\'embarquement.', code_barre: 'PC-DESKTOP-01' },
  { id: 'piece-11', nom_piece: 'Écran de Contrôle', description: 'Moniteur d\'affichage haute résolution pour poste de travail enregistrement/embarquement.', code_barre: 'SCREEN-MONITOR-01' },
  { id: 'piece-12', nom_piece: 'Scanner BGR (Boarding Gate Reader)', description: 'Lecteur automatique de cartes d\'embarquement et QR codes aux portes d\'embarquement.', code_barre: 'BGR-SCANNER-01' },
  { id: 'piece-13', nom_piece: 'Imprimante OKAI', description: 'Imprimante réseau/reçu dédiée aux comptoirs d\'enregistrement et d\'embarquement OKAI.', code_barre: 'OKAI-PRINTER-01' },
  { id: 'piece-14', nom_piece: 'Terminal Portable HHT pour BRS', description: 'Terminal portable (Handheld Terminal) de scannage bagages relié au Baggage Reconciliation System.', code_barre: 'HHT-BRS-01' },
  { id: 'piece-15', nom_piece: 'Terminal Portable HHT pour Egate', description: 'Terminal portable pour la gestion, la maintenance ou le contrôle secours des portes automatiques Egate.', code_barre: 'HHT-EGATE-01' }
];
// Seed initial stock quantities for each site & piece
const INITIAL_STOCKS: Stock[] = [];
let stockIdCounter = 1;
INITIAL_SITES.forEach(site => {
  INITIAL_PIECES.forEach(piece => {
    // Generate some interesting variations in stock quantities
    let quantite = 0;
    if (site.id === 'site-cmn') {
      // CMN is the main hub, high quantities
      quantite = piece.id === 'piece-1' ? 3 : piece.id === 'piece-3' ? 24 : piece.id === 'piece-4' ? 4 : 5;
    } else if (site.id === 'site-ndr') {
      // NDR has some items, is missing others
      quantite = piece.id === 'piece-1' ? 0 : piece.id === 'piece-2' ? 4 : piece.id === 'piece-3' ? 8 : piece.id === 'piece-4' ? 0 : 2;
    } else if (site.id === 'site-oud') {
      // OUD has some items, is missing others
      quantite = piece.id === 'piece-1' ? 1 : piece.id === 'piece-2' ? 0 : piece.id === 'piece-3' ? 5 : piece.id === 'piece-4' ? 3 : 0;
    } else if (site.id === 'site-rak') {
      quantite = piece.id === 'piece-1' ? 2 : piece.id === 'piece-2' ? 2 : piece.id === 'piece-3' ? 12 : piece.id === 'piece-4' ? 1 : 0;
    } else {
      quantite = Math.floor(Math.random() * 5);
    }

    INITIAL_STOCKS.push({
      id: `stock-${stockIdCounter++}`,
      site_id: site.id,
      piece_id: piece.id,
      quantite
    });
  });
});

const INITIAL_DEMANDES: Demande[] = [
  {
    id: 'demande-1',
    piece_id: 'piece-1', // Router Cisco
    quantite: 1,
    site_demandeur_id: 'site-ndr', // NDR has 0
    site_fournisseur_id: 'site-oud', // OUD says "I have it!"
    statut: 'Proposition acceptée', // Waiting for Manager approval
    cree_par: 'user-tech-ndr',
    created_at: new Date(Date.now() - 3600000 * 4).toISOString() // 4h ago
  },
  {
    id: 'demande-2',
    piece_id: 'piece-4', // HP Power Supply
    quantite: 2,
    site_demandeur_id: 'site-ndr', // NDR has 0
    site_fournisseur_id: null,
    statut: 'En attente', // Freshly created, nobody claimed yet
    cree_par: 'user-tech-ndr',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString() // 2h ago
  }
];

const INITIAL_LOGS: TransfertLog[] = [
  {
    id: 'log-1',
    demande_id: 'demande-old-1',
    piece_nom: 'Disque Dur SSD Crucial 1To',
    quantite: 1,
    site_demandeur_nom: 'Aéroport d\'Oujda-Angads',
    site_fournisseur_nom: 'Aéroport de Casablanca Mohammed V',
    statut_final: 'Reçu',
    valide_par: 'Hicham Charmouh', // Manager at CMN
    created_at: new Date(Date.now() - 3600000 * 24).toISOString() // 24h ago
  }
];

// Helper to interact with LocalStorage
const STORAGE_KEYS = {
  SITES: 'inter_airport_sites',
  PROFILES: 'inter_airport_profiles',
  PIECES: 'inter_airport_pieces',
  STOCKS: 'inter_airport_stocks',
  DEMANDES: 'inter_airport_demandes',
  LOGS: 'inter_airport_logs',
  CURRENT_USER_ID: 'inter_airport_current_user_id'
};

const STORAGE_VERSION_KEY = 'inter_airport_db_version';
const CURRENT_DB_VERSION = 2;

function resetStorageIfVersionMismatch(): void {
  const storedVersion = localStorage.getItem(STORAGE_VERSION_KEY);
  if (storedVersion !== String(CURRENT_DB_VERSION)) {
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    localStorage.setItem(STORAGE_VERSION_KEY, String(CURRENT_DB_VERSION));
  }
}

resetStorageIfVersionMismatch();

function getStorageItem<T>(key: string, defaultValue: T): T {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  try {
    return JSON.parse(data) as T;
  } catch {
    return defaultValue;
  }
}

function setStorageItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
  // Emit event for local reactive sync across hooks
  window.dispatchEvent(new Event('mock-db-update'));
}

export const MockDB = {
  getSites: (): Site[] => getStorageItem<Site[]>(STORAGE_KEYS.SITES, INITIAL_SITES),
  
  getProfiles: (): Profile[] => getStorageItem<Profile[]>(STORAGE_KEYS.PROFILES, INITIAL_PROFILES),
  
  getPieces: (): Piece[] => getStorageItem<Piece[]>(STORAGE_KEYS.PIECES, INITIAL_PIECES),
  
  getStocks: (): Stock[] => getStorageItem<Stock[]>(STORAGE_KEYS.STOCKS, INITIAL_STOCKS),
  
  getDemandes: (): Demande[] => getStorageItem<Demande[]>(STORAGE_KEYS.DEMANDES, INITIAL_DEMANDES),
  
  getLogs: (): TransfertLog[] => getStorageItem<TransfertLog[]>(STORAGE_KEYS.LOGS, INITIAL_LOGS),

  getCurrentUserId: (): string => {
    // Default to the tech NDR for demo if not logged in
    const cached = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    if (!cached) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, 'user-tech-ndr');
      return 'user-tech-ndr';
    }
    return cached;
  },

  setCurrentUserId: (id: string) => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, id);
    window.dispatchEvent(new Event('mock-db-update'));
  },

  // High-fidelity joined queries
  getStocksWithDetails: (): StockWithDetails[] => {
    const stocks = MockDB.getStocks();
    const sites = MockDB.getSites();
    const pieces = MockDB.getPieces();

    return stocks.map(stock => {
      const site = sites.find(s => s.id === stock.site_id);
      const piece = pieces.find(p => p.id === stock.piece_id);
      return {
        id: stock.id,
        site_id: stock.site_id,
        piece_id: stock.piece_id,
        quantite: stock.quantite,
        site_nom: site ? site.nom_aeroport : 'Inconnu',
        piece_nom: piece ? piece.nom_piece : 'Pièce Inconnue',
        piece_desc: piece ? piece.description : '',
        piece_code_barre: piece ? piece.code_barre : ''
      };
    });
  },

  getDemandesWithDetails: (): DemandeWithDetails[] => {
    const demandes = MockDB.getDemandes();
    const sites = MockDB.getSites();
    const pieces = MockDB.getPieces();
    const profiles = MockDB.getProfiles();

    return demandes.map(dem => {
      const piece = pieces.find(p => p.id === dem.piece_id);
      const siteDemandeur = sites.find(s => s.id === dem.site_demandeur_id);
      const siteFournisseur = sites.find(s => s.id === dem.site_fournisseur_id);
      const profileCree = profiles.find(p => p.id === dem.cree_par);

      return {
        ...dem,
        piece_nom: piece ? piece.nom_piece : 'Pièce Inconnue',
        piece_code_barre: piece ? piece.code_barre : '',
        site_demandeur_nom: siteDemandeur ? siteDemandeur.nom_aeroport : 'Inconnu',
        site_fournisseur_nom: siteFournisseur ? siteFournisseur.nom_aeroport : null,
        cree_par_nom: profileCree ? profileCree.nom_complet : 'Anonyme'
      };
    });
  },

  // Mutation operations
  decrementStock: (siteId: string, pieceId: string, amount: number = 1): boolean => {
    const stocks = MockDB.getStocks();
    const stockIndex = stocks.findIndex(s => s.site_id === siteId && s.piece_id === pieceId);
    
    if (stockIndex === -1) return false;
    if (stocks[stockIndex].quantite < amount) return false; // Not enough stock

    stocks[stockIndex].quantite -= amount;
    setStorageItem(STORAGE_KEYS.STOCKS, stocks);
    return true;
  },

  addPieceToCatalogue: (nom: string, description: string, codeBarre: string): Piece => {
    const pieces = MockDB.getPieces();
    const newPiece: Piece = {
      id: `piece-${Date.now()}`,
      nom_piece: nom,
      description,
      code_barre: codeBarre
    };
    
    // Add to pieces catalog
    pieces.push(newPiece);
    setStorageItem(STORAGE_KEYS.PIECES, pieces);

    // Automatically seed stock = 0 on all sites for this new piece
    const stocks = MockDB.getStocks();
    const sites = MockDB.getSites();
    sites.forEach(site => {
      stocks.push({
        id: `stock-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        site_id: site.id,
        piece_id: newPiece.id,
        quantite: 0
      });
    });
    setStorageItem(STORAGE_KEYS.STOCKS, stocks);

    return newPiece;
  },

  updateStockQuantity: (siteId: string, pieceId: string, newQuantity: number): boolean => {
    const stocks = MockDB.getStocks();
    const index = stocks.findIndex(s => s.site_id === siteId && s.piece_id === pieceId);
    if (index !== -1) {
      stocks[index].quantite = newQuantity;
      setStorageItem(STORAGE_KEYS.STOCKS, stocks);
      return true;
    } else {
      // Create it if not exists (composite safety)
      stocks.push({
        id: `stock-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        site_id: siteId,
        piece_id: pieceId,
        quantite: newQuantity
      });
      setStorageItem(STORAGE_KEYS.STOCKS, stocks);
      return true;
    }
  },

  createDemande: (pieceId: string, quantite: number, siteDemandeurId: string, userId: string): Demande => {
    const demandes = MockDB.getDemandes();
    const newDemande: Demande = {
      id: `demande-${Date.now()}`,
      piece_id: pieceId,
      quantite,
      site_demandeur_id: siteDemandeurId,
      site_fournisseur_id: null,
      statut: 'En attente',
      cree_par: userId,
      created_at: new Date().toISOString()
    };
    demandes.push(newDemande);
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return newDemande;
  },

  proposerPiece: (demandeId: string, siteFournisseurId: string): boolean => {
    const demandes = MockDB.getDemandes();
    const index = demandes.findIndex(d => d.id === demandeId);
    if (index === -1) return false;

    // Check if the source site has enough items in stock to propose
    const stocks = MockDB.getStocks();
    const stock = stocks.find(s => s.site_id === siteFournisseurId && s.piece_id === demandes[index].piece_id);
    if (!stock || stock.quantite < demandes[index].quantite) {
      return false; // Not enough stock in reality to propose
    }

    demandes[index].site_fournisseur_id = siteFournisseurId;
    demandes[index].statut = 'Proposition acceptée'; // Move status forward
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return true;
  },

  validerDemande: (demandeId: string, managerUserId: string): boolean => {
    const demandes = MockDB.getDemandes();
    const index = demandes.findIndex(d => d.id === demandeId);
    if (index === -1) return false;

    const dem = demandes[index];
    if (!dem.site_fournisseur_id) return false;

    // Validate and virtual block: decrement the stock from the provider site.
    // Why block now? To prevent double allocations of the same piece before it is shipped!
    const success = MockDB.decrementStock(dem.site_fournisseur_id, dem.piece_id, dem.quantite);
    if (!success) return false;

    dem.statut = 'En cours d\'envoi';
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return true;
  },

  refuserDemande: (demandeId: string): boolean => {
    const demandes = MockDB.getDemandes();
    const index = demandes.findIndex(d => d.id === demandeId);
    if (index === -1) return false;

    // Reset back to "En attente" and remove the supplier proposal
    demandes[index].site_fournisseur_id = null;
    demandes[index].statut = 'En attente';
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return true;
  },

  annulerDemande: (demandeId: string, managerName: string): boolean => {
    const demandes = MockDB.getDemandes();
    const index = demandes.findIndex(d => d.id === demandeId);
    if (index === -1) return false;

    const dem = demandes[index];

    // If it was already validated and stock was decremented, we should return the stock!
    if (dem.statut === 'En cours d\'envoi' && dem.site_fournisseur_id) {
      const stocks = MockDB.getStocks();
      const sIndex = stocks.findIndex(s => s.site_id === dem.site_fournisseur_id && s.piece_id === dem.piece_id);
      if (sIndex !== -1) {
        stocks[sIndex].quantite += dem.quantite;
        setStorageItem(STORAGE_KEYS.STOCKS, stocks);
      }
    }

    // Add audit log
    const logs = MockDB.getLogs();
    const pieces = MockDB.getPieces();
    const sites = MockDB.getSites();
    const piece = pieces.find(p => p.id === dem.piece_id);
    const siteDem = sites.find(s => s.id === dem.site_demandeur_id);
    const siteFourn = sites.find(s => s.id === dem.site_fournisseur_id);

    logs.push({
      id: `log-${Date.now()}`,
      demande_id: dem.id,
      piece_nom: piece ? piece.nom_piece : 'Inconnu',
      quantite: dem.quantite,
      site_demandeur_nom: siteDem ? siteDem.nom_aeroport : 'Inconnu',
      site_fournisseur_nom: siteFourn ? siteFourn.nom_aeroport : 'Aucun',
      statut_final: 'Annulé',
      valide_par: managerName,
      created_at: new Date().toISOString()
    });
    setStorageItem(STORAGE_KEYS.LOGS, logs);

    // Remove the request
    demandes.splice(index, 1);
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return true;
  },

  confirmerReception: (demandeId: string): boolean => {
    const demandes = MockDB.getDemandes();
    const index = demandes.findIndex(d => d.id === demandeId);
    if (index === -1) return false;

    const dem = demandes[index];
    if (dem.statut !== 'En cours d\'envoi' || !dem.site_fournisseur_id) return false;

    // Increment stock of the requester
    const stocks = MockDB.getStocks();
    const sIndex = stocks.findIndex(s => s.site_id === dem.site_demandeur_id && s.piece_id === dem.piece_id);
    if (sIndex !== -1) {
      stocks[sIndex].quantite += dem.quantite;
    } else {
      stocks.push({
        id: `stock-${Date.now()}`,
        site_id: dem.site_demandeur_id,
        piece_id: dem.piece_id,
        quantite: dem.quantite
      });
    }
    setStorageItem(STORAGE_KEYS.STOCKS, stocks);

    // Save to historical audit log
    const logs = MockDB.getLogs();
    const pieces = MockDB.getPieces();
    const sites = MockDB.getSites();
    const piece = pieces.find(p => p.id === dem.piece_id);
    const siteDem = sites.find(s => s.id === dem.site_demandeur_id);
    const siteFourn = sites.find(s => s.id === dem.site_fournisseur_id);

    logs.push({
      id: `log-${Date.now()}`,
      demande_id: dem.id,
      piece_nom: piece ? piece.nom_piece : 'Inconnu',
      quantite: dem.quantite,
      site_demandeur_nom: siteDem ? siteDem.nom_aeroport : 'Inconnu',
      site_fournisseur_nom: siteFourn ? siteFourn.nom_aeroport : 'Inconnu',
      statut_final: 'Reçu',
      valide_par: 'Système (Auto)',
      created_at: new Date().toISOString()
    });
    setStorageItem(STORAGE_KEYS.LOGS, logs);

    // Remove or archive (let's set status to Reçu and keep for a moment, or clean up)
    dem.statut = 'Reçu';
    // We can clean it from active demandes or mark as completed
    demandes.splice(index, 1);
    setStorageItem(STORAGE_KEYS.DEMANDES, demandes);
    return true;
  },

  // Profile creation
  createProfile: (nom: string, role: 'Manager' | 'Technicien', siteId: string): Profile => {
    const profiles = MockDB.getProfiles();
    const newProfile: Profile = {
      id: `user-${Date.now()}`,
      nom_complet: nom,
      role,
      site_id: siteId
    };
    profiles.push(newProfile);
    setStorageItem(STORAGE_KEYS.PROFILES, profiles);
    return newProfile;
  },

  deleteProfile: (id: string): boolean => {
    const profiles = MockDB.getProfiles();
    const index = profiles.findIndex(p => p.id === id);
    if (index === -1) return false;
    profiles.splice(index, 1);
    setStorageItem(STORAGE_KEYS.PROFILES, profiles);
    return true;
  },

  submitFeedback: async (feedback: { nom: string; email: string; message: string; rating: number }): Promise<boolean> => {
    const feedbacks = getStorageItem<any[]>('inter_airport_feedbacks', []);
    feedbacks.push({
      ...feedback,
      id: `feedback-${Date.now()}`,
      created_at: new Date().toISOString()
    });
    setStorageItem('inter_airport_feedbacks', feedbacks);
    return true;
  }
};
