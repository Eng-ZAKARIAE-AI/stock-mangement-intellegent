import React from 'react';

interface SupabaseHelpProps {
  isDemo: boolean;
}

export function SupabaseHelp({ isDemo }: SupabaseHelpProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Supabase Help</h2>
      <p className="text-slate-600 mb-4">
        This section provides information about Supabase configuration and setup.
      </p>
      {isDemo && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
          <p>Currently running in demo mode. Connect to Supabase to enable real-time features.</p>
        </div>
      )}
    </div>
  );
}
