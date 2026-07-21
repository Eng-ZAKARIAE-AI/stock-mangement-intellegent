import React, { useState } from 'react';
import { 
  Shield, 
  Check, 
  X, 
  Download, 
  Plus, 
  Search, 
  SlidersHorizontal, 
  ListOrdered, 
  Users, 
  History, 
  PackageCheck, 
  AlertTriangle, 
  FileDown, 
  CheckCircle2, 
  FileText,
  UserPlus,
  Trash2,
  Building
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Site, Profile, Piece, StockWithDetails, DemandeWithDetails, TransfertLog } from '../types';

interface ManagerDashboardProps {
  currentProfile: Profile;
  sites: Site[];
  pieces: Piece[];
  stocks: StockWithDetails[];
  demandes: DemandeWithDetails[];
  logs: TransfertLog[];
  profiles: Profile[];
  onValiderDemande: (demandeId: string) => void;
  onRefuserDemande: (demandeId: string) => void;
  onAnnulerDemande: (demandeId: string) => void;
  onUpdateStockQuantity: (siteId: string, pieceId: string, qty: number) => void;
  onAddPieceToCatalogue: (nom: string, description: string, codeBarre: string) => void;
  onCreateProfile: (nom: string, role: 'Manager' | 'Technicien', siteId: string) => void;
  onDeleteProfile: (id: string) => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  currentProfile,
  sites,
  pieces,
  stocks,
  demandes,
  logs,
  profiles,
  onValiderDemande,
  onRefuserDemande,
  onAnnulerDemande,
  onUpdateStockQuantity,
  onAddPieceToCatalogue,
  onCreateProfile,
  onDeleteProfile
}) => {
  // Navigation tabs for Manager sections
  const [managerTab, setManagerTab] = useState<'stocks' | 'validation' | 'catalog' | 'users' | 'logs'>('stocks');

  // Filters state
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Editing stock state
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [editingStockVal, setEditingStockVal] = useState<number>(0);

  // Forms state
  const [newPieceNom, setNewPieceNom] = useState('');
  const [newPieceDesc, setNewPieceDesc] = useState('');
  const [newPieceCode, setNewPieceCode] = useState('');
  const [pieceSuccessMsg, setPieceSuccessMsg] = useState('');

  const [newUserNom, setNewUserNom] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Manager' | 'Technicien'>('Technicien');
  const [newUserSiteId, setNewUserSiteId] = useState('');
  const [userSuccessMsg, setUserSuccessMsg] = useState('');

  // 1. Process Filtering of Stocks
  const filteredStocks = stocks.filter(s => {
    const matchesSite = selectedSiteId === 'all' || s.site_id === selectedSiteId;
    const matchesSearch = 
      s.piece_nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.piece_code_barre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.site_nom.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSite && matchesSearch;
  });

  // Calculate stats
  const totalPiecesCount = stocks.reduce((acc, curr) => acc + curr.quantite, 0);
  const totalActiveRequestsCount = demandes.length;
  const pendingValidationDemandes = demandes.filter(d => d.statut === 'Proposition acceptée');
  const totalSitesCount = sites.length;

  // 2. Export Filtered Inventory to PDF via jspdf-autotable
  const handleExportPDF = () => {
    const doc = new jsPDF() as any;
    const filterSite = sites.find(s => s.id === selectedSiteId);
    const filterSiteNom = filterSite ? filterSite.nom_aeroport : 'Tous les Aéroports';

    // PDF styling decoration
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 38, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text("INTER-AIRPORT STOCK & ENTRAIDE - MAROC", 14, 15);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(190, 210, 230);
    doc.text(`Rapport d'Inventaire Centralisé - Généré le ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 24);
    doc.text(`Aéroport Filtré : ${filterSiteNom}`, 14, 30);
    doc.text(`Généré par le Manager : ${currentProfile.nom_complet}`, 14, 35);
    
    // Summary
    doc.setTextColor(50, 50, 50);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text("RÉSUMÉ DU COMPTE RENDU :", 14, 48);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`• Total des références : ${filteredStocks.length}`, 14, 54);
    doc.text(`• Quantité physique totale : ${filteredStocks.reduce((acc, s) => acc + s.quantite, 0)} pièces`, 14, 60);

    // Data prep
    const tableHeaders = [['Aéroport', 'Désignation de la Pièce', 'Code Barre', 'Quantité Physique', 'Alerte']];
    const tableBody = filteredStocks.map(s => [
      s.site_nom,
      s.piece_nom,
      s.piece_code_barre,
      s.quantite.toString(),
      s.quantite === 0 ? 'RUPTURE' : s.quantite < 2 ? 'STOCK BAS' : 'SÉCURISÉ'
    ]);

    // Build Table
    autoTable(doc, {
      startY: 68,
      head: tableHeaders,
      body: tableBody,
      theme: 'striped',
      headStyles: { fillColor: [14, 165, 233] }, // sky-500
      styles: { fontSize: 8.5, font: 'helvetica' },
      didParseCell: (data: any) => {
        if (data.column.index === 4) {
          if (data.cell.text[0] === 'RUPTURE') {
            data.cell.styles.textColor = [220, 38, 38]; // Red
            data.cell.styles.fontStyle = 'bold';
          } else if (data.cell.text[0] === 'STOCK BAS') {
            data.cell.styles.textColor = [217, 119, 6]; // Amber
          } else {
            data.cell.styles.textColor = [22, 163, 74]; // Green
          }
        }
      },
      margin: { left: 14, right: 14 }
    });

    // Save
    doc.save(`rapport_inventaire_${filterSiteNom.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`);
  };

  // Submit piece form
  const handleAddPieceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPieceNom || !newPieceCode) return;
    onAddPieceToCatalogue(newPieceNom, newPieceDesc, newPieceCode);
    setPieceSuccessMsg(`Pièce "${newPieceNom}" ajoutée au catalogue et initialisée sur tous les sites !`);
    setNewPieceNom('');
    setNewPieceDesc('');
    setNewPieceCode('');
    setTimeout(() => setPieceSuccessMsg(''), 5000);
  };

  // Submit user profile form
  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserNom || !newUserSiteId) return;
    onCreateProfile(newUserNom, newUserRole, newUserSiteId);
    setUserSuccessMsg(`Compte de "${newUserNom}" créé avec succès !`);
    setNewUserNom('');
    setTimeout(() => setUserSuccessMsg(''), 5000);
  };

  const handleStartEditingStock = (stock: StockWithDetails) => {
    setEditingStockId(stock.id);
    setEditingStockVal(stock.quantite);
  };

  const handleSaveStockEdit = (stock: StockWithDetails) => {
    onUpdateStockQuantity(stock.site_id, stock.piece_id, editingStockVal);
    setEditingStockId(null);
  };

  return (
    <div className="space-y-8" id="manager-view">
      {/* 1. Header Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-blue-50 text-blue-600 p-3.5 rounded-xl border border-blue-100/50">
            <Building className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Aéroports Actifs</div>
            <div className="text-3xl font-light text-slate-800">{totalSitesCount}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-blue-50 text-blue-600 p-3.5 rounded-xl border border-blue-100/50">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Pièces Réseau</div>
            <div className="text-3xl font-light text-slate-800 font-mono">{totalPiecesCount}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-blue-50 text-blue-600 p-3.5 rounded-xl border border-blue-100/50">
            <History className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Demandes Actives</div>
            <div className="text-3xl font-light text-slate-800 font-mono">{totalActiveRequestsCount}</div>
          </div>
        </div>

        {/* Validation pending badge alerts */}
        <div className={`p-5 rounded-2xl border flex items-center space-x-4 transition-all ${
          pendingValidationDemandes.length > 0
            ? 'bg-red-50 border-red-200 text-red-900 shadow-xs animate-pulse'
            : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className={`p-3.5 rounded-xl ${
            pendingValidationDemandes.length > 0 ? 'bg-red-600 text-white' : 'bg-slate-50 text-slate-500'
          }`}>
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">À Approuver</div>
            <div className={`text-xl font-bold ${pendingValidationDemandes.length > 0 ? 'text-red-600' : 'text-slate-800'}`}>
              {pendingValidationDemandes.length} transferts
            </div>
          </div>
        </div>

      </div>

      {/* 2. Manager Sub-Navigation Rail */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setManagerTab('stocks')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all flex items-center space-x-1.5 ${
            managerTab === 'stocks'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <ListOrdered className="h-3.5 w-3.5" />
          <span>Inventaire Centralisé</span>
        </button>

        <button
          onClick={() => setManagerTab('validation')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all flex items-center space-x-1.5 relative ${
            managerTab === 'validation'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Validation des Transferts</span>
          {pendingValidationDemandes.length > 0 && (
            <span className="absolute -top-1 -right-1.5 w-4.5 h-4.5 rounded-full bg-red-550 text-white text-[9px] font-bold flex items-center justify-center">
              {pendingValidationDemandes.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setManagerTab('catalog')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all flex items-center space-x-1.5 ${
            managerTab === 'catalog'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <PackageCheck className="h-3.5 w-3.5" />
          <span>Gestion Catalogue</span>
        </button>

        <button
          onClick={() => setManagerTab('users')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all flex items-center space-x-1.5 ${
            managerTab === 'users'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Comptes Utilisateurs</span>
        </button>

        <button
          onClick={() => setManagerTab('logs')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all flex items-center space-x-1.5 ${
            managerTab === 'logs'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>Logs Historique d'Audit</span>
        </button>
      </div>

      {/* 3. Panel Views rendering switch */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
        
        {/* VIEW A: CENTRALIZED STOCKS TABLE */}
        {managerTab === 'stocks' && (
          <div className="flex flex-col">
            <div className="p-5 border-b border-slate-150 bg-slate-50/50 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="font-extrabold text-slate-900 flex items-center space-x-2">
                  <ListOrdered className="h-5 w-5 text-slate-500" />
                  <span>Registre Général des Stocks Nationaux</span>
                </h3>
                <p className="text-xs text-slate-500">Supervision en direct de l'ensemble du matériel de rechange sur tous les aéroports du Maroc</p>
              </div>

              {/* Dynamic Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filtrer par pièce, code..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-44 md:w-56"
                  />
                </div>

                <select
                  value={selectedSiteId}
                  onChange={(e) => setSelectedSiteId(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg p-2 text-xs font-semibold text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="all">Tous les Aéroports (National)</option>
                  {sites.map(s => (
                    <option key={s.id} value={s.id}>{s.nom_aeroport}</option>
                  ))}
                </select>

                <button
                  onClick={handleExportPDF}
                  className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-lg shadow-2xs transition-colors"
                >
                  <FileDown className="h-4 w-4" />
                  <span>Exporter PDF</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              {filteredStocks.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <AlertTriangle className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium">Aucun résultat d'inventaire trouvé</p>
                  <p className="text-xs mt-1">Ajustez vos filtres de recherche.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-sans uppercase tracking-wider text-slate-400 font-bold">
                      <th className="py-3.5 px-5">Aéroport</th>
                      <th className="py-3.5 px-5">Désignation Matériel</th>
                      <th className="py-3.5 px-5">Code Barre</th>
                      <th className="py-3.5 px-5 text-center">Quantité Physique</th>
                      <th className="py-3.5 px-5 text-center">Statut</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredStocks.map((stock) => {
                      const isEditing = editingStockId === stock.id;
                      const isRupture = stock.quantite === 0;
                      const isLow = stock.quantite > 0 && stock.quantite < 2;

                      return (
                        <tr key={stock.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3 px-5 font-semibold text-slate-800">{stock.site_nom}</td>
                          <td className="py-3 px-5">
                            <div className="font-medium text-slate-900">{stock.piece_nom}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{stock.piece_desc}</div>
                          </td>
                          <td className="py-3 px-5 font-mono text-[11px] text-slate-400">{stock.piece_code_barre}</td>
                          <td className="py-3 px-5 text-center font-bold font-mono text-sm">
                            {isEditing ? (
                              <div className="flex items-center justify-center space-x-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editingStockVal}
                                  onChange={(e) => setEditingStockVal(Math.max(0, parseInt(e.target.value) || 0))}
                                  className="w-16 p-1 text-center border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none font-bold"
                                />
                                <button
                                  onClick={() => handleSaveStockEdit(stock)}
                                  className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-[10px] font-bold shadow-xs"
                                >
                                  Sauver
                                </button>
                              </div>
                            ) : (
                              <span 
                                onClick={() => handleStartEditingStock(stock)}
                                className="cursor-pointer hover:underline text-slate-800"
                                title="Modifier manuellement la quantité"
                              >
                                {stock.quantite}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-5 text-center">
                            {isRupture ? (
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-100">Rupture</span>
                            ) : isLow ? (
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">Stock Bas</span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">Sécurisé</span>
                            )}
                          </td>
                          <td className="py-3 px-5 text-right">
                            <button
                              onClick={() => handleStartEditingStock(stock)}
                              className="text-blue-600 hover:text-blue-800 hover:underline text-xs font-semibold"
                            >
                              Ajuster
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* VIEW B: TRANSFER VALIDATION ZONE */}
        {managerTab === 'validation' && (
          <div className="p-5 flex flex-col space-y-4">
            <div>
              <h3 className="font-extrabold text-slate-900 flex items-center space-x-2">
                <Shield className="h-5 w-5 text-slate-500" />
                <span>Centre National de Validation des Transferts</span>
              </h3>
              <p className="text-xs text-slate-500">Autoriser ou rejeter les propositions d'expédition d'équipements de secours inter-aéroports</p>
            </div>

            {pendingValidationDemandes.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl max-w-lg mx-auto mt-6 bg-slate-50/50 w-full">
                <CheckCircle2 className="h-10 w-10 text-blue-600 mx-auto mb-3" />
                <h4 className="font-bold text-slate-850">Aucun transfert en attente</h4>
                <p className="text-xs text-slate-500 mt-1">Le réseau d'entraide national n'a pas de proposition d'entraide de pièce non validée pour le moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
                {pendingValidationDemandes.map((dem) => {
                  return (
                    <div key={dem.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">{dem.piece_nom}</h4>
                            <p className="text-[10px] font-mono text-slate-400 mt-0.5">Code: {dem.piece_code_barre}</p>
                          </div>
                          <span className="bg-slate-100 text-slate-800 border border-slate-200 font-sans font-extrabold px-2.5 py-1 rounded-lg text-xs">
                            Quantité : {dem.quantite}
                          </span>
                        </div>

                        {/* Visual routing description */}
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 flex items-center justify-between text-xs font-semibold text-slate-700">
                          <div className="text-center flex-1">
                            <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wide mb-0.5">Demandeur</span>
                            <span className="text-slate-850">{dem.site_demandeur_nom}</span>
                          </div>
                          <div className="px-2 text-slate-400 flex flex-col items-center shrink-0">
                            <Check className="h-4 w-4 text-blue-600 animate-pulse" />
                            <span className="text-[9px] font-sans font-bold text-blue-600">Transfert</span>
                          </div>
                          <div className="text-center flex-1">
                            <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wide mb-0.5">Fournisseur</span>
                            <span className="text-emerald-700">{dem.site_fournisseur_nom}</span>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-500 italic">
                          Demande d'origine initiée par <span className="font-semibold text-slate-700">{dem.cree_par_nom}</span>.
                        </div>
                      </div>

                      {/* Management Action Buttons */}
                      <div className="flex space-x-3 pt-3 border-t border-slate-250/40">
                        <button
                          onClick={() => onRefuserDemande(dem.id)}
                          className="flex-1 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-600 font-bold py-2 rounded-lg transition-colors flex items-center justify-center space-x-1 text-xs"
                        >
                          <X className="h-4 w-4" />
                          <span>Refuser le Transfert</span>
                        </button>
                        
                        <button
                          onClick={() => onValiderDemande(dem.id)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-2 rounded-lg shadow-2xs transition-colors flex items-center justify-center space-x-1 text-xs"
                        >
                          <Check className="h-4 w-4" />
                          <span>Valider & Bloquer Stock</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW C: CATALOGUE MANAGEMENT */}
        {managerTab === 'catalog' && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Form to add spare part */}
            <div className="lg:col-span-5 bg-slate-50/50 p-5 rounded-2xl border border-slate-200 flex flex-col space-y-4">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center space-x-1.5">
                  <PackageCheck className="h-4.5 w-4.5 text-slate-600" />
                  <span>Ajouter une Référence au Catalogue</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">La nouvelle référence sera automatiquement déployée sur tous les sites du Maroc</p>
              </div>

              {pieceSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-3 rounded-lg text-xs font-semibold flex items-center space-x-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  <span>{pieceSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleAddPieceSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Désignation du Matériel *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Routeur Cisco ISR 4331, Câble..."
                    value={newPieceNom}
                    onChange={(e) => setNewPieceNom(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Description Technique</label>
                  <textarea
                    placeholder="Ex: Spécifications techniques, compatibilité..."
                    value={newPieceDesc}
                    onChange={(e) => setNewPieceDesc(e.target.value)}
                    rows={3}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Code Barre Unique *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: CISCO-ISR-4331-X"
                    value={newPieceCode}
                    onChange={(e) => setNewPieceCode(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-2.5 rounded-xl shadow-2xs transition-colors"
                >
                  Ajouter au Catalogue Réseau
                </button>
              </form>
            </div>

            {/* List of current catalog items */}
            <div className="lg:col-span-7 flex flex-col space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm font-sans uppercase tracking-wider">Références de Pièces Actives ({pieces.length})</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-sans uppercase tracking-wider text-slate-400 font-bold">
                      <th className="py-3 px-4">Désignation</th>
                      <th className="py-3 px-4">Code Barre</th>
                      <th className="py-3 px-4">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pieces.map((piece) => (
                      <tr key={piece.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{piece.nom_piece}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-400">{piece.code_barre}</td>
                        <td className="py-2.5 px-4 text-slate-500 max-w-xs truncate" title={piece.description}>{piece.description || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* VIEW D: USER PROFILE MANAGEMENT */}
        {managerTab === 'users' && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Create user form */}
            <div className="lg:col-span-5 bg-slate-50/50 p-5 rounded-2xl border border-slate-200 flex flex-col space-y-4">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center space-x-1.5">
                  <UserPlus className="h-4.5 w-4.5 text-slate-600" />
                  <span>Enregistrer un Compte Technicien / Manager</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Créer un nouveau profil technique affecté à un site aéroportuaire marocain</p>
              </div>

              {userSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-3 rounded-lg text-xs font-semibold flex items-center space-x-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  <span>{userSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleAddUserSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Nom Complet *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Karim Bensalah, ..."
                    value={newUserNom}
                    onChange={(e) => setNewUserNom(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Rôle d'Accès *</label>
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setNewUserRole('Technicien')}
                      className={`flex-1 text-center py-1.5 rounded-md text-xs font-bold transition-all ${
                        newUserRole === 'Technicien' 
                          ? 'bg-white text-slate-800 shadow-2xs font-bold' 
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      Technicien (Local)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewUserRole('Manager')}
                      className={`flex-1 text-center py-1.5 rounded-md text-xs font-bold transition-all ${
                        newUserRole === 'Manager' 
                          ? 'bg-white text-slate-800 shadow-2xs font-bold' 
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      Manager (Global)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Aéroport de Rattachement *</label>
                  <select
                    value={newUserSiteId}
                    onChange={(e) => setNewUserSiteId(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-blue-500 outline-none font-medium text-slate-700"
                  >
                    <option value="" disabled>Sélectionner un aéroport</option>
                    {sites.map(s => (
                      <option key={s.id} value={s.id}>{s.nom_aeroport}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-2.5 rounded-xl shadow-2xs transition-colors"
                >
                  Créer le Profil Utilisateur
                </button>
              </form>
            </div>

            {/* List of active directory profiles */}
            <div className="lg:col-span-7 flex flex-col space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm font-sans uppercase tracking-wider">Répertoire National des Utilisateurs ({profiles.length})</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-sans uppercase tracking-wider text-slate-400 font-bold">
                      <th className="py-3 px-4">Utilisateur</th>
                      <th className="py-3 px-4">Rôle</th>
                      <th className="py-3 px-4">Aéroport affecté</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {profiles.map((p) => {
                      const s = sites.find(site => site.id === p.site_id);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-4 font-semibold text-slate-900">{p.nom_complet}</td>
                          <td className="py-2.5 px-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${
                              p.role === 'Manager' 
                                ? 'bg-blue-50 text-blue-700 border-blue-100' 
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}>
                              {p.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">{s ? s.nom_aeroport.replace("Aéroport de ", "") : 'Aucun'}</td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              onClick={() => onDeleteProfile(p.id)}
                              className="text-red-500 hover:text-red-700 p-1.5 rounded-lg transition-colors hover:bg-red-50"
                              title="Supprimer ce compte"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* VIEW E: HISTORICAL AUDIT LOGS */}
        {managerTab === 'logs' && (
          <div className="flex flex-col">
            <div className="p-5 border-b border-slate-150 bg-slate-50/50">
              <h3 className="font-extrabold text-slate-900 flex items-center space-x-2">
                <History className="h-5 w-5 text-slate-500" />
                <span>Registre d'Audit et Logs d'Historique Inter-Sites</span>
              </h3>
              <p className="text-xs text-slate-500">Registre officiel, inaltérable et archivé de toutes les transactions d'entraide complétées ou annulées à des fins d'audit de fin d'année.</p>
            </div>

            <div className="overflow-x-auto">
              {logs.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <FileText className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium">Aucun log de transaction enregistré</p>
                  <p className="text-xs mt-1">Les transferts finalisés ou annulés s'afficheront ici.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-sans uppercase tracking-wider text-slate-400 font-bold">
                      <th className="py-3.5 px-5">Date / Heure</th>
                      <th className="py-3.5 px-5">Référence Pièce</th>
                      <th className="py-3.5 px-5 text-center">Qté</th>
                      <th className="py-3.5 px-5">Aéroport Demandeur</th>
                      <th className="py-3.5 px-5">Aéroport Fournisseur</th>
                      <th className="py-3.5 px-5 text-center">Statut Final</th>
                      <th className="py-3.5 px-5">Opérateur / Valideur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => {
                      const isReceived = log.statut_final === 'Reçu';
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/40">
                          <td className="py-2.5 px-5 text-slate-500 font-mono text-[10.5px]">
                            {new Date(log.created_at).toLocaleDateString()} {new Date(log.created_at).toLocaleTimeString()}
                          </td>
                          <td className="py-2.5 px-5 font-semibold text-slate-900">{log.piece_nom}</td>
                          <td className="py-2.5 px-5 text-center font-mono font-bold text-slate-800">{log.quantite}</td>
                          <td className="py-2.5 px-5 text-slate-600 font-semibold">{log.site_demandeur_nom}</td>
                          <td className="py-2.5 px-5 text-slate-600 font-semibold">{log.site_fournisseur_nom}</td>
                          <td className="py-2.5 px-5 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${
                              isReceived
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                : 'bg-red-50 text-red-700 border-red-100'
                            }`}>
                              {log.statut_final}
                            </span>
                          </td>
                          <td className="py-2.5 px-5 text-slate-500 italic">{log.valide_par}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
