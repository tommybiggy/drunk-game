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
  apiKey: 'AIzaSyCHNbPYLPufh_yi62bZsxo2EfnFZmkAna4',
  authDomain: 'drunk-game-9e2e0.firebaseapp.com',
  databaseURL: 'https://drunk-game-9e2e0-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'drunk-game-9e2e0',
  storageBucket: 'drunk-game-9e2e0.firebasestorage.app',
  messagingSenderId: '229522182126',
  appId: '1:229522182126:web:eccac55f41b4bd3f70c8ff',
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
