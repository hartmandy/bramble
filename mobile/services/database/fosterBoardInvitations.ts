import {
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  convertTimestamp,
} from "./shared";

// ======================
// FOSTER BOARD INVITATION FUNCTIONS
// ======================

export const getFosterBoardInvitations = async (
  centerId: string
): Promise<any[]> => {
  try {
    const q = query(
      collection(db, "fosterBoardInvitations"),
      where("centerId", "==", centerId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() })
    );
  } catch (error) {
    console.error("Error getting foster board invitations:", error);
    throw error;
  }
};

export const getFosterBoardInvitationById = async (
  invitationId: string
): Promise<any | null> => {
  try {
    const docRef = doc(db, "fosterBoardInvitations", invitationId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return convertTimestamp({ id: docSnap.id, ...docSnap.data() });
  } catch (error) {
    console.error("Error getting foster board invitation by ID:", error);
    throw error;
  }
};

export const getFosterBoardInvitationByCode = async (
  code: string
): Promise<any | null> => {
  try {
    const q = query(
      collection(db, "fosterBoardInvitations"),
      where("code", "==", code.toUpperCase())
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return null;
    }

    const docSnap = querySnapshot.docs[0];
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() });
  } catch (error) {
    console.error("Error getting foster board invitation by code:", error);
    throw error;
  }
};

export const useFosterBoardInvitation = async (
  invitationId: string,
  userId: string
): Promise<void> => {
  try {
    await updateDoc(doc(db, "fosterBoardInvitations", invitationId), {
      used: true,
      usedBy: userId,
      usedAt: new Date(),
    });
  } catch (error) {
    console.error("Error using foster board invitation:", error);
    throw error;
  }
};

export const deleteFosterBoardInvitation = async (
  invitationId: string
): Promise<void> => {
  try {
    await deleteDoc(doc(db, "fosterBoardInvitations", invitationId));
  } catch (error) {
    console.error("Error deleting foster board invitation:", error);
    throw error;
  }
};
