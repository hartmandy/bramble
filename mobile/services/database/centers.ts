import {
  addDoc,
  collection,
  db,
  doc,
  getDoc,
} from "../../firebase.config";
import {
  Center,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// Center operations
export const createCenter = async (
  centerData: Omit<Center, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "centers"), {
    ...centerData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getCenter = async (centerId: string): Promise<Center | null> => {
  const docRef = doc(db, "centers", centerId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as Center;
  }
  return null;
};
