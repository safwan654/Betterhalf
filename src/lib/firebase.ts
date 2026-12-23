import { initializeApp, getApps } from "firebase/app";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import { firebaseConfig } from "@/lib/firebase-config";

// Initialize once, even when hot reloading
const existing = getApps()[0];
const app = existing ?? initializeApp(firebaseConfig);
// Leave out undefined optional fields instead of rejecting the whole save
const db = existing ? getFirestore(app) : initializeFirestore(app, { ignoreUndefinedProperties: true });

export { app, db };
