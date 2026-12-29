import { initializeApp, getApps } from 'firebase/app';
import { getDatabase } from 'firebase/database';

/**
 * ============================================================================
 * CONFIGURAZIONE FIREBASE REALTIME DATABASE
 * ============================================================================
 * Sostituisci i placeholder qui sotto con le chiavi del tuo progetto Firebase:
 * Firebase Console -> Impostazioni Progetto -> Le tue app (Web) -> firebaseConfig
 * Assicurati inoltre di aver attivato "Realtime Database" nel menu Build.
 */
export const firebaseConfig = {
  apiKey: 'INSERISCI_LA_TUA_API_KEY',
  authDomain: 'INSERISCI_IL_TUO_AUTH_DOMAIN',
  databaseURL: 'https://INSERISCI-IL-TUO-PROGETTO-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'INSERISCI_IL_TUO_PROJECT_ID',
  storageBucket: 'INSERISCI_IL_TUO_STORAGE_BUCKET',
  messagingSenderId: 'INSERISCI_IL_TUO_MESSAGING_SENDER_ID',
  appId: 'INSERISCI_LA_TUA_APP_ID',
};

/**
 * Verifica se le chiavi Firebase reali sono state configurate.
 * Finché restano i placeholder, l'app mostra un banner elegante e attiva la
 * sincronizzazione locale tra schede del browser per permetterti di testare subito.
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes('INSERISCI') &&
    firebaseConfig.databaseURL &&
    !firebaseConfig.databaseURL.includes('INSERISCI') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.includes('INSERISCI')
);

let app = null;
let database = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  database = getDatabase(app);
}

export { app, database };
