import { initializeApp, getApps } from "firebase/app";
import { getFirestore, initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA9QmuYJP1cKDLydQP9oajMk33JVwJt0q8",
  authDomain: "betterhalf-89554.firebaseapp.com",
  databaseURL: "https://betterhalf-89554-default-rtdb.firebaseio.com",
  projectId: "betterhalf-89554",
  storageBucket: "betterhalf-89554.firebasestorage.app",
  messagingSenderId: "270776255422",
  appId: "1:270776255422:web:0d473c22868808d537efef"
};

// Initialize once, even when hot reloading
const existing = getApps()[0];
const app = existing ?? initializeApp(firebaseConfig);
// Leave out undefined optional fields instead of rejecting the whole save
const db = existing ? getFirestore(app) : initializeFirestore(app, { ignoreUndefinedProperties: true });

export { app, db };
