import {
  addDoc,
  collection,
  db,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  CenterDocument,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// ======================
// CENTER DOCUMENT FUNCTIONS
// ======================

export const createCenterDocument = async (
  documentData: Omit<CenterDocument, "id" | "createdAt">
) => {
  try {
    const docRef = await addDoc(collection(db, "centerDocuments"), {
      ...documentData,
      createdAt: new Date(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error creating center document:", error);
    throw error;
  }
};

export const getCenterDocuments = async (
  centerId: string
): Promise<CenterDocument[]> => {
  try {
    const q = query(
      collection(db, "centerDocuments"),
      where("centerId", "==", centerId),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({
          id: docSnap.id,
          ...docSnap.data(),
        }) as CenterDocument
    );
  } catch (error) {
    console.error("Error getting center documents:", error);
    throw error;
  }
};

export const updateCenterDocument = async (
  documentId: string,
  updates: Partial<CenterDocument>
) => {
  try {
    const docRef = doc(db, "centerDocuments", documentId);
    await updateDoc(docRef, updates);
  } catch (error) {
    console.error("Error updating center document:", error);
    throw error;
  }
};

export const deleteCenterDocument = async (documentId: string) => {
  try {
    await deleteDoc(doc(db, "centerDocuments", documentId));
  } catch (error) {
    console.error("Error deleting center document:", error);
    throw error;
  }
};
