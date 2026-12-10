import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";
import { env } from "~/utils/env.server";

function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw;
}

interface ServiceAccountCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function credentialEnvStatus(): string {
  return [
    `FIREBASE_PROJECT_ID=${env("FIREBASE_PROJECT_ID") ? "set" : "missing"}`,
    `FIREBASE_CLIENT_EMAIL=${env("FIREBASE_CLIENT_EMAIL") ? "set" : "missing"}`,
    `FIREBASE_PRIVATE_KEY=${env("FIREBASE_PRIVATE_KEY") ? "set" : "missing"}`,
    `FIREBASE_SERVICE_ACCOUNT_JSON=${env("FIREBASE_SERVICE_ACCOUNT_JSON") ? "set" : "missing"}`,
  ].join(", ");
}

function loadServiceAccountCredentials(): ServiceAccountCredentials {
  const jsonRaw = env("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (jsonRaw) {
    try {
      const parsed = JSON.parse(jsonRaw) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      const projectId = parsed.project_id?.trim();
      const clientEmail = parsed.client_email?.trim();
      const privateKey = parsed.private_key?.trim();

      if (projectId && clientEmail && privateKey) {
        return {
          projectId,
          clientEmail,
          privateKey: normalizePrivateKey(privateKey),
        };
      }

      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON is set but missing project_id, client_email, or private_key."
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes("FIREBASE_SERVICE_ACCOUNT_JSON")) {
        throw error;
      }
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the full service account key file from Firebase."
      );
    }
  }

  const projectId = env("FIREBASE_PROJECT_ID");
  const clientEmail = env("FIREBASE_CLIENT_EMAIL");
  const privateKeyRaw = env("FIREBASE_PRIVATE_KEY");

  if (!projectId || !clientEmail || !privateKeyRaw) {
    throw new Error(
      `Missing Firebase Admin credentials (${credentialEnvStatus()}). ` +
        "Set FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY + FIREBASE_PROJECT_ID, " +
        "or set FIREBASE_SERVICE_ACCOUNT_JSON to the full service account JSON. " +
        "In Vercel: enable for Production and redeploy after saving."
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey: normalizePrivateKey(privateKeyRaw),
  };
}

let adminApp: App | undefined;

function getAdminApp(): App {
  if (adminApp) {
    return adminApp;
  }

  if (getApps().length > 0) {
    adminApp = getApp();
    return adminApp;
  }

  const credentials = loadServiceAccountCredentials();

  adminApp = initializeApp({
    credential: cert({
      projectId: credentials.projectId,
      clientEmail: credentials.clientEmail,
      privateKey: credentials.privateKey,
    }),
    storageBucket: env("FIREBASE_STORAGE_BUCKET"),
  });

  return adminApp;
}

function lazyService<T extends object>(factory: () => T): T {
  let instance: T | undefined;

  return new Proxy({} as T, {
    get(_target, prop, receiver) {
      if (!instance) {
        instance = factory();
      }
      const value = Reflect.get(instance, prop, receiver);
      return typeof value === "function"
        ? (value as (...args: unknown[]) => unknown).bind(instance)
        : value;
    },
  });
}

/** Initialized on first use so Vercel runtime env vars are available. */
export const adminAuth = lazyService<Auth>(() => getAuth(getAdminApp()));
export const adminDb = lazyService<Firestore>(() => getFirestore(getAdminApp()));
export const adminStorage = lazyService<Storage>(() => getStorage(getAdminApp()));
