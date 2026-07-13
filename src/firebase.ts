import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  deleteDoc, 
  doc, 
  updateDoc,
  limit
} from "firebase/firestore";
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User
} from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

// Initialize the Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with the specific custom database ID provided in the config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");

// Initialize Firebase Authentication
export const auth = getAuth(app);

/**
 * Ensures the user is signed in (anonymously) to track their personal search history
 * and bookmarked reports securely.
 */
export const initializeUserSession = (): Promise<User> => {
  return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        unsubscribe();
        resolve(user);
      } else {
        try {
          const credentials = await signInAnonymously(auth);
          unsubscribe();
          resolve(credentials.user);
        } catch (error) {
          console.error("Firebase Anonymous Auth failed:", error);
          reject(error);
        }
      }
    });
  });
};

/**
 * Initiates Google Sign-In with popup
 */
export const signInWithGoogle = async (): Promise<User> => {
  const provider = new GoogleAuthProvider();
  // Always set custom parameters if needed, but default works perfectly
  const credentials = await signInWithPopup(auth, provider);
  return credentials.user;
};

/**
 * Signs the user out of Firebase
 */
export const logoutUser = async (): Promise<void> => {
  await signOut(auth);
};
