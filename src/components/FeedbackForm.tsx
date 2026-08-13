import React, { useState } from 'react';
import { X, Send, MessageSquare } from 'lucide-react';
import { DataService } from '../services/db';

interface FeedbackFormProps {
  onClose: () => void;
  onSuccess: () => void;
  userEmail?: string;
  userName?: string;
}

export function FeedbackForm({ onClose, onSuccess, userEmail, userName }: FeedbackFormProps) {
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError("Le message ne peut pas être vide.");
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      const success = await DataService.submitFeedback({
        nom: userName || '',
        email: userEmail || '',
        message,
        rating
      });
      
      if (success) {
        onSuccess();
      } else {
        setError("Erreur lors de l'envoi des commentaires. Veuillez réessayer.");
      }
    } catch (err) {
      setError("Erreur inattendue.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 text-blue-600 p-2 rounded-xl">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-lg">Laisser un avis</h3>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-200 p-2 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 flex flex-col space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg">
              {error}
            </div>
          )}
          
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700 block mb-1">
              Comment évalueriez-vous l'application ?
            </label>
            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-2xl transition-transform hover:scale-110 focus:outline-none ${
                    star <= rating ? 'text-amber-400' : 'text-slate-200'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          
          <div className="space-y-1 pt-2">
            <label htmlFor="feedback-message" className="text-sm font-semibold text-slate-700 block">
              Vos commentaires, suggestions ou bugs rencontrés
            </label>
            <textarea
              id="feedback-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Dites-nous ce que vous en pensez..."
              className="w-full rounded-xl border-slate-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm p-3 resize-none"
              required
            />
          </div>
          
          <div className="pt-4 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center shadow-sm disabled:opacity-70"
            >
              {isSubmitting ? (
                <span className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Envoi...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2">
                  <span>Envoyer</span>
                  <Send className="h-4 w-4" />
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
