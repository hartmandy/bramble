import {
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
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
