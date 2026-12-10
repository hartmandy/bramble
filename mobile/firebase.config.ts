// Import modular SDK functions (v22+)
import { getApp } from "@react-native-firebase/app";
import auth, {
  createUserWithEmailAndPassword as createUserModular,
  getAuth,
  onAuthStateChanged as onAuthStateChangedModular,
  signInWithEmailAndPassword as signInModular,
  signOut as signOutModular,
} from "@react-native-firebase/auth";
import functions, {
  getFunctions,
  httpsCallable,
} from "@react-native-firebase/functions";
import firestore, {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldValue,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import storage from "@react-native-firebase/storage";

let firebaseApp;

try {
  firebaseApp = getApp();
} catch {
  // No app registered yet: React Native Firebase initializes from the native config files.
}

export const db = firestore();
export const authInstance = getAuth();
export const storageInstance = storage();
export const functionsInstance = getFunctions();

export {
  createUserModular as createUserWithEmailAndPassword,
  onAuthStateChangedModular as onAuthStateChanged,
  signInModular as signInWithEmailAndPassword,
  signOutModular as signOut,
};

export {
  addDoc,
  auth,
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldValue,
  firestore,
  functions,
  getDoc,
  getDocs,
  httpsCallable,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  storage,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
};

export default firebaseApp;
