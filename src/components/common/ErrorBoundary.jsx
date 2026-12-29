import React from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';

/**
 * ErrorBoundary in stile Pub Vintage / Carta & Lavagna.
 * Cattura qualsiasi eccezione JS nei minigiochi (sia Host sia Player) evitando
 * blocchi silenziosi o schermate bianche e mostrando l'errore esatto + tasto uscita.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || String(error) || 'Errore imprevisto nel componente.',
    };
  }

  componentDidCatch(error, info) {
    // Log diagnostico in console per debug rapido
    console.error('[Al Bancone ErrorBoundary]', error, info);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onBack === 'function') {
      this.props.onBack();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-5">
        <div className="w-full max-w-xl paper-card coaster-frame rounded-2xl p-6 sm:p-8 text-center border-[#c83e2b]">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#c83e2b] text-[#f3e9d2] border-[3px] border-[#1a1714] flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <span className="vintage-stamp text-[#c83e2b] bg-[#f3e9d2] px-3 py-0.5 text-xs">
            DIAGNOSTICA PROVA
          </span>

          <h2 className="font-pub-title font-black text-3xl sm:text-4xl text-[#1a1714] mt-3 mb-2">
            Qualcosa è andato storto
          </h2>

          <p className="text-sm text-[#1a1714]/80 mb-4">
            Il minigioco ha riscontrato un errore durante l&apos;esecuzione. I dispositivi connessi e i punti restano salvi.
          </p>

          <div className="rounded-xl bg-[#1a1714] text-[#f3e9d2] border-2 border-[#1a1714] p-3.5 mb-6 text-left font-pub-mono text-xs break-words">
            {this.state.errorMessage}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className="btn-print px-6 py-3 rounded-xl bg-[#d97706] hover:bg-[#c56a05] text-[#1a1714] text-lg font-bold inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              {this.props.backLabel || 'Torna Indietro'}
            </button>

            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="btn-print px-5 py-3 rounded-xl bg-[#ebe0c5] text-[#1a1714] text-base font-bold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Riprova
            </button>
          </div>
        </div>
      </div>
    );
  }
}
