import {
  authInstance,
} from "../../firebase.config";

/** Avoid offline fallback noise when Firestore fails because auth was cleared mid-request. */
export function shouldUseOfflineFallback(error: unknown): boolean {
  if (!authInstance.currentUser) {
    return false;
  }
  return true;
}

// Helper function to convert Firestore data to our types
export const convertTimestamp = (data: any) => {
  const converted = { ...data };
  Object.keys(converted).forEach((key) => {
    if (converted[key] && typeof converted[key].toDate === "function") {
      converted[key] = converted[key].toDate();
    }
  });
  return converted;
};

