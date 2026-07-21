import React, { useState } from 'react';
import { 
  Package, 
  Minus, 
  PlusCircle, 
  AlertCircle, 
  Truck, 
  CheckCircle, 
  ArrowRightLeft, 
  Search, 
  Plus, 
  Clock, 
  CheckCircle2, 
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Site, Profile, Piece, StockWithDetails, DemandeWithDetails, DemandeStatut } from '../types';

interface TechnicianDashboardProps {
  currentProfile: Profile;
  sites: Site[];
  pieces: Piece[];
  stocks: StockWithDetails[];
  demandes: DemandeWithDetails[];
  onDecrementStock: (pieceId: string) => void;
  onUpdateStockQuantity: (pieceId: string, qty: number) => void;
  onCreateDemande: (pieceId: string, qty: number) => void;
  onProposerPiece: (demandeId: string) => void;
  onConfirmerReception: (demandeId: string) => void;
  isDemo: boolean;
}

export const TechnicianDashboard: React.FC<TechnicianDashboardProps> = ({
  currentProfile,
  sites,
  pieces,
  stocks,
  demandes,
  onDecrementStock,
  onUpdateStockQuantity,
  onCreateDemande,
  onProposerPiece,
  onConfirmerReception,
  isDemo
}) => {
  const localSiteId = currentProfile.site_id;
  const localSite = sites.find(s => s.id === localSiteId);
  const localSiteNom = localSite ? localSite.nom_aeroport : 'Mon Aéroport';

  // Local UI states
  const [searchTerm, setSearchTerm] = useState('');
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [selectedPieceId, setSelectedPieceId] = useState('');
  const [requestQty, setRequestQty] = useState(1);
  const [activeFeedTab, setActiveFeedTab] = useState<'national' | 'my-requests'>('national');
  const [adjustQtyPieceId, setAdjustQtyPieceId] = useState<string | null>(null);
  const [adjustQtyVal, setAdjustQtyVal] = useState<number>(0);

  // Filter stocks to ONLY local site
  const localStocks = stocks.filter(s => s.site_id === localSiteId);
  
  // Filter stocks matching search
  const filteredLocalStocks = localStocks.filter(s => 
    s.piece_nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.piece_code_barre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // National demands (requests from OTHER airports that we could fulfill)
  const nationalDemands = demandes.filter(d => d.site_demandeur_id !== localSiteId);
  
  // My requests (requests raised by my site)
  const myDemands = demandes.filter(d => d.site_demandeur_id === localSiteId);

  // Stats calculation
  const totalItemsCount = localStocks.length;
  const outOfStockCount = localStocks.filter(s => s.quantite === 0).length;
  const lowStockCount = localStocks.filter(s => s.quantite > 0 && s.quantite < 2).length;
  const incomingTransitsCount = myDemands.filter(d => d.statut === 'En cours d\'envoi').length;

  const handleOpenRequestModal = (pieceId: string = '') => {
    setSelectedPieceId(pieceId || (pieces[0]?.id || ''));
    setRequestQty(1);
    setIsRequestModalOpen(true);
  };

  const handleCreateRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPieceId) return;
    onCreateDemande(selectedPieceId, requestQty);
    setIsRequestModalOpen(false);
  };

  const handleStartAdjustQty = (stock: StockWithDetails) => {
    setAdjustQtyPieceId(stock.piece_id);
    setAdjustQtyVal(stock.quantite);
  };

  const handleSaveAdjustQty = (pieceId: string) => {
    onUpdateStockQuantity(pieceId, adjustQtyVal);
    setAdjustQtyPieceId(null);
  };

  return (
    <div className="space-y-8" id="technician-view">
      {/* 1. Header Hero Card with Stats */}
      <div className="bg-white rounded-2xl p-6 text-slate-800 shadow-xs border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
              <span>Rattaché au site local</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{localSiteNom}</h2>
            <p className="text-slate-500 text-sm mt-1 max-w-xl">
              Bienvenue dans votre espace technicien. Gérez l'inventaire local, déclarez l'utilisation de pièces de rechange et émettez des demandes d'aide auprès du réseau national des aéroports marocains.
            </p>
          </div>
          
          <button
            onClick={() => handleOpenRequestModal()}
            className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-5 py-3 rounded-xl shadow-xs transition-all text-sm shrink-0"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Faire une Demande d'Entraide</span>
          </button>
        </div>

        {/* Local Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-150">
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Références gérées</div>
            <div className="text-2xl font-light text-slate-800 mt-1">{totalItemsCount}</div>
          </div>
          
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">En rupture critique</div>
            <div className="text-2xl font-semibold text-red-600 mt-1 flex items-center space-x-2">
              <span>{outOfStockCount}</span>
              {outOfStockCount > 0 && <AlertCircle className="h-4 w-4 text-red-500 animate-bounce" />}
            </div>
          </div>

          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Stock bas (alerte)</div>
            <div className="text-2xl font-semibold text-amber-600 mt-1">{lowStockCount}</div>
          </div>

          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Transferts entrants</div>
            <div className="text-2xl font-semibold text-blue-600 mt-1 flex items-center space-x-2">
              <span>{incomingTransitsCount}</span>
              {incomingTransitsCount > 0 && <Truck className="h-4 w-4 text-blue-500 animate-pulse" />}
            </div>
          </div>
        </div>
      </div>

      {/* Main Dashboard Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: Local Stock (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50/50">
            <div>
              <h3 className="font-bold text-slate-800 flex items-center space-x-2">
                <Package className="h-5 w-5 text-slate-500" />
                <span>Inventaire Local du Site</span>
              </h3>
              <p className="text-xs text-slate-500">Mettre à jour l'état actuel de vos pièces physiques</p>
            </div>

            {/* Search Input */}
            <div className="relative max-w-xs w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher une pièce..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Local Stock Table */}
          <div className="overflow-x-auto grow">
            {filteredLocalStocks.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <Package className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium">Aucune pièce trouvée</p>
                <p className="text-xs mt-1">Créez des pièces dans le catalogue ou modifiez votre recherche.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-sans uppercase tracking-wider text-slate-400 font-bold">
                    <th className="py-3.5 px-5">Pièce / Code Barre</th>
                    <th className="py-3.5 px-5 text-center">Quantité Physique</th>
                    <th className="py-3.5 px-5 text-center">Statut Alerte</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLocalStocks.map((stock) => {
                    const isOutOfStock = stock.quantite === 0;
                    const isLowStock = stock.quantite > 0 && stock.quantite < 2;
                    const isAdjusting = adjustQtyPieceId === stock.piece_id;

                    return (
                      <tr key={stock.id} className="hover:bg-slate-50/40 transition-colors text-xs text-slate-700">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900">{stock.piece_nom}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-0.5">{stock.piece_code_barre}</div>
                        </td>
                        <td className="py-3.5 px-5 text-center font-semibold font-mono text-sm">
                          {isAdjusting ? (
                            <div className="flex items-center justify-center space-x-1">
                              <input
                                type="number"
                                min="0"
                                value={adjustQtyVal}
                                onChange={(e) => setAdjustQtyVal(Math.max(0, parseInt(e.target.value) || 0))}
                                className="w-16 p-1 text-center border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                              />
                              <button
                                onClick={() => handleSaveAdjustQty(stock.piece_id)}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-[10px] font-bold"
                              >
                                OK
                              </button>
                            </div>
                          ) : (
                            <span 
                              onClick={() => handleStartAdjustQty(stock)}
                              className="cursor-pointer hover:underline text-slate-800"
                              title="Cliquer pour ajuster directement la quantité"
                            >
                              {stock.quantite}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          {isOutOfStock ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-100">
                              Rupture
                            </span>
                          ) : isLowStock ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                              Stock Bas
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                              En Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {/* Decrement Use button */}
                            <button
                              onClick={() => onDecrementStock(stock.piece_id)}
                              disabled={isOutOfStock}
                              title="Déclarer l'utilisation d'une unité"
                              className={`p-1.5 rounded-lg border flex items-center justify-center transition-all ${
                                isOutOfStock 
                                  ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800 active:bg-slate-200'
                              }`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>

                            {/* Need assistance - trigger request */}
                            <button
                              onClick={() => handleOpenRequestModal(stock.piece_id)}
                              title="Émettre un besoin d'entraide pour cette pièce"
                              className="px-2.5 py-1 rounded-lg border border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100 hover:text-blue-800 transition-colors flex items-center space-x-1 font-semibold text-[11px]"
                            >
                              <TrendingDown className="h-3.5 w-3.5" />
                              <span>Dépanner</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right column: Mutual Aid Feed (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-5 border-b border-slate-150 bg-slate-50/50 flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 flex items-center space-x-2">
                <ArrowRightLeft className="h-5 w-5 text-slate-500" />
                <span>Fil d'Entraide National</span>
              </h3>
              <span className="flex items-center space-x-1.5 text-[10px] font-sans text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-ping"></span>
                <span>Temps Réel</span>
              </span>
            </div>

            {/* Toggle tabs for feed */}
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveFeedTab('national')}
                className={`flex-1 text-center py-1.5 rounded-md text-xs font-medium transition-all ${
                  activeFeedTab === 'national' 
                    ? 'bg-white text-slate-800 shadow-sm font-semibold' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Requêtes Nationales ({nationalDemands.length})
              </button>
              <button
                onClick={() => setActiveFeedTab('my-requests')}
                className={`flex-1 text-center py-1.5 rounded-md text-xs font-medium transition-all ${
                  activeFeedTab === 'my-requests' 
                    ? 'bg-white text-slate-800 shadow-sm font-semibold' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mes Demandes ({myDemands.length})
              </button>
            </div>
          </div>

          <div className="p-4 overflow-y-auto grow max-h-[500px] space-y-3">
            {activeFeedTab === 'national' ? (
              nationalDemands.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Clock className="h-8 w-8 mx-auto text-slate-300 mb-1" />
                  <p className="text-xs font-medium">Aucun besoin signalé dans les autres aéroports.</p>
                  <p className="text-[10px] mt-0.5">Le fil d'entraide est calme pour l'instant.</p>
                </div>
              ) : (
                nationalDemands.map((dem) => {
                  // Find if local site has stock to provide
                  const localStockItem = localStocks.find(s => s.piece_id === dem.piece_id);
                  const localQty = localStockItem ? localStockItem.quantite : 0;
                  const canFulfill = localQty >= dem.quantite;

                  return (
                    <div 
                      key={dem.id} 
                      className={`p-4 rounded-xl border text-xs transition-all ${
                        dem.statut === 'En attente' 
                          ? 'border-slate-200 bg-white hover:shadow-md' 
                          : 'border-slate-100 bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{dem.piece_nom}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-0.5">Réf: {dem.piece_code_barre}</div>
                        </div>
                        <span className="bg-slate-100 text-slate-800 border border-slate-200 font-sans font-extrabold px-2.5 py-1 rounded-lg text-xs">
                          Qté: {dem.quantite}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 text-slate-500 mt-2 font-medium">
                        <span>Aéroport Demandeur:</span>
                        <span className="text-slate-700 font-semibold">{dem.site_demandeur_nom}</span>
                      </div>

                      <div className="flex items-center space-x-1 text-slate-500 mt-0.5">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Signalé par {dem.cree_par_nom}, {new Date(dem.created_at).toLocaleTimeString()}</span>
                      </div>

                      {/* Supplier status if proposed */}
                      {dem.site_fournisseur_nom && (
                        <div className="mt-2 p-2 rounded bg-amber-50 border border-amber-100 text-amber-800 flex items-center space-x-1.5 font-medium">
                          <CheckCircle className="h-4 w-4" />
                          <span>Proposé par: {dem.site_fournisseur_nom}</span>
                        </div>
                      )}

                      {/* Status and Action bar */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          {dem.statut === 'En attente' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                              Recherche de pièce
                            </span>
                          ) : dem.statut === 'Proposition acceptée' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                              Proposition à valider
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              En transit
                            </span>
                          )}
                        </div>

                        {dem.statut === 'En attente' && (
                          <button
                            onClick={() => onProposerPiece(dem.id)}
                            disabled={!canFulfill}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all ${
                              canFulfill
                                ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-95 font-bold'
                                : 'bg-slate-50 text-slate-400 border border-slate-100 cursor-not-allowed'
                            }`}
                            title={canFulfill ? "Indiquer que vous avez cette pièce et êtes prêt à l'envoyer" : `Votre stock local (${localQty}) est insuffisant pour dépanner (${dem.quantite})`}
                          >
                            {canFulfill ? "Dispo chez moi" : "Stock insuffisant"}
                          </button>
                        )}

                        {dem.statut === 'Proposition acceptée' && dem.site_fournisseur_id === localSiteId && (
                          <span className="text-slate-500 italic text-[11px] font-medium">Attente d'approbation Manager</span>
                        )}

                        {dem.statut === 'En cours d\'envoi' && dem.site_fournisseur_id === localSiteId && (
                          <span className="text-slate-500 flex items-center space-x-1 font-semibold text-[11px] text-indigo-600">
                            <Truck className="h-3.5 w-3.5 animate-pulse" />
                            <span>Colis Expédié</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              // My Requests tab
              myDemands.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <CheckCircle2 className="h-8 w-8 mx-auto text-slate-300 mb-1" />
                  <p className="text-xs font-medium">Aucune demande active émise par votre site.</p>
                  <p className="text-[10px] mt-0.5">Votre aéroport n'a pas de rupture déclarée.</p>
                </div>
              ) : (
                myDemands.map((dem) => {
                  return (
                    <div key={dem.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 text-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{dem.piece_nom}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-0.5">Réf: {dem.piece_code_barre}</div>
                        </div>
                        <span className="bg-slate-100 text-slate-800 border border-slate-200 font-sans font-extrabold px-2.5 py-1 rounded-lg">
                          Besoin: {dem.quantite}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 text-slate-400 mt-2">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Créée le {new Date(dem.created_at).toLocaleDateString()} à {new Date(dem.created_at).toLocaleTimeString()}</span>
                      </div>

                      {/* State status box */}
                      <div className="mt-3 p-3 rounded-lg bg-white border border-slate-100">
                        {dem.statut === 'En attente' ? (
                          <div className="flex items-center space-x-2 text-amber-600 font-semibold">
                            <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></div>
                            <span>En recherche nationale de pièce...</span>
                          </div>
                        ) : dem.statut === 'Proposition acceptée' ? (
                          <div className="space-y-1">
                            <div className="flex items-center space-x-1.5 text-blue-600 font-semibold">
                              <CheckCircle className="h-4 w-4" />
                              <span>Pièce proposée !</span>
                            </div>
                            <div className="text-slate-500 text-[11px] font-medium">
                              L'aéroport <span className="font-bold text-slate-700">{dem.site_fournisseur_nom}</span> dispose de la pièce. En attente de validation du Manager national.
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center space-x-1.5 text-indigo-600 font-bold">
                              <Truck className="h-4 w-4 animate-bounce" />
                              <span>Colis en cours d'envoi !</span>
                            </div>
                            <div className="text-slate-500 text-[11px] font-medium">
                              Le colis a été expédié par <span className="font-bold text-slate-700">{dem.site_fournisseur_nom}</span>. Dès réception physique de la pièce, confirmez ci-dessous.
                            </div>
                            
                            {/* Confirmation Reception action */}
                            <button
                              onClick={() => onConfirmerReception(dem.id)}
                              className="w-full mt-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white py-2 rounded-lg font-bold shadow-2xs hover:shadow-xs active:scale-95 transition-all text-center flex items-center justify-center space-x-2"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Bien reçu ! Clôturer le transfert</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )
            )}
          </div>
        </div>

      </div>

      {/* 5. Request Creation Modal Dialog */}
      <AnimatePresence>
        {isRequestModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
            >
              <div className="p-5 border-b border-slate-150 bg-slate-50/50 flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 flex items-center space-x-2">
                  <ArrowRightLeft className="h-5 w-5 text-blue-600" />
                  <span>Demande d'Entraide Nationale</span>
                </h4>
                <button 
                  onClick={() => setIsRequestModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleCreateRequestSubmit} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Sélectionner la pièce de rechange manquante</label>
                  <select
                    value={selectedPieceId}
                    onChange={(e) => setSelectedPieceId(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-medium focus:ring-1 focus:ring-blue-500 outline-none"
                  >
                    {pieces.map(piece => (
                      <option key={piece.id} value={piece.id}>
                        {piece.nom_piece} ({piece.code_barre})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Quantité requise</label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setRequestQty(Math.max(1, requestQty - 1))}
                      className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 hover:bg-slate-100 text-sm font-bold w-10 text-center"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={requestQty}
                      onChange={(e) => setRequestQty(Math.max(1, parseInt(e.target.value) || 1))}
                      className="p-2 border border-slate-200 rounded-lg w-20 text-center font-bold text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setRequestQty(requestQty + 1)}
                      className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 hover:bg-slate-100 text-sm font-bold w-10 text-center"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200/50 rounded-lg p-3 text-amber-800 flex items-start space-x-2">
                  <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    Cette demande sera immédiatement publiée sur le tableau de bord d'entraide de tous les techniciens des autres aéroports marocains. Dès qu'un site déclare disposer de l'article, le transfert sera soumis à l'approbation du manager central.
                  </p>
                </div>

                <div className="flex space-x-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsRequestModalOpen(false)}
                    className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-2.5 rounded-xl shadow-xs transition-colors"
                  >
                    Émettre la requête
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
