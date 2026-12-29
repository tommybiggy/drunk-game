import React, { useState } from 'react';
import { AlertTriangle, X, Database } from 'lucide-react';
import { isFirebaseConfigured } from '../../firebase/config';

export default function FirebaseBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (isFirebaseConfigured || dismissed) return null;

  return (
    <div className="w-full bg-[#ebe0c5] text-[#1a1714] border-b-[3px] border-[#1a1714] px-4 py-2">
      <div className="max-w-[1640px] mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded bg-[#1a1714] text-[#d97706] shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <p className="leading-snug font-medium">
            <span className="font-pub-mono font-bold text-[#c83e2b] inline-flex items-center gap-1 mr-1.5 uppercase">
              <AlertTriangle className="w-3.5 h-3.5" />
              Demo Locale:
            </span>
            chiavi Firebase non ancora inserite in{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#1a1714] text-[#f3e9d2] font-pub-mono text-xs">
              src/firebase/config.js
            </code>
            . Sync attivo tra schede di questo browser; inserisci Firebase per collegare smartphone reali.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 rounded border border-[#1a1714]/40 hover:bg-[#1a1714] hover:text-[#f3e9d2] text-[#1a1714] transition shrink-0"
          aria-label="Chiudi avviso"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
