export type UserRole = 'Manager' | 'Technicien';

export interface Site {
  id: string;
  nom_aeroport: string;
  created_at?: string;
}

export interface Profile {
  id: string;
  nom_complet: string;
  role: UserRole;
  site_id: string; // The airport this technician or manager is attached to (technicians have a specific site, managers may be attached to one but have global view)
}

export interface Piece {
  id: string;
  nom_piece: string;
  description: string;
  code_barre: string;
}

export interface Stock {
  id: string;
  site_id: string;
  piece_id: string;
  quantite: number;
}

// Joined representation for stocks (to render tables easily)
export interface StockWithDetails {
  id: string;
  site_id: string;
  piece_id: string;
  quantite: number;
  site_nom: string;
  piece_nom: string;
  piece_desc: string;
  piece_code_barre: string;
}

export type DemandeStatut = 'En attente' | 'Proposition acceptée' | 'En cours d\'envoi' | 'Reçu';

export interface Demande {
  id: string;
  piece_id: string;
  quantite: number;
  site_demandeur_id: string;
  site_fournisseur_id: string | null;
  statut: DemandeStatut;
  cree_par: string; // references profile id
  created_at: string;
}

export interface DemandeWithDetails extends Demande {
  piece_nom: string;
  piece_code_barre: string;
  site_demandeur_nom: string;
  site_fournisseur_nom: string | null;
  cree_par_nom: string;
}

export interface TransfertLog {
  id: string;
  demande_id: string;
  piece_nom: string;
  quantite: number;
  site_demandeur_nom: string;
  site_fournisseur_nom: string;
  statut_final: string;
  valide_par: string; // Name or ID of the manager who validated
  created_at: string;
}

export interface Feedback {
  id?: string;
  nom: string;
  email: string;
  message: string;
  rating: number;
  created_at?: string;
}

