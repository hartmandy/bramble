import {
  addDoc,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  convertTimestamp,
} from "./shared";

// ======================
// INVITATION FUNCTIONS
// ======================

export const generateInvitationCode = (): string => {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
};

export const createInvitation = async (
  centerId: string,
  centerName: string,
  role: "rehabber" | "volunteer",
  createdBy: string,
  email?: string
): Promise<string> => {
  try {
    const code = generateInvitationCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

    const invitation = {
      centerId,
      centerName,
      role,
      email: email || null,
      code,
      createdBy,
      createdAt: new Date(),
      expiresAt,
      used: false,
      usedBy: null,
    };

    const docRef = await addDoc(collection(db, "invitations"), invitation);
    return docRef.id;
  } catch (error) {
    console.error("Error creating invitation:", error);
    throw error;
  }
};

export const createFosterBoardInvitation = async (
  centerId: string,
  centerName: string,
  createdBy: string,
  email?: string,
  invitedUserId?: string
): Promise<string> => {
  try {
    const code = generateInvitationCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // Expires in 30 days (longer for foster board access)

    const invitation = {
      centerId,
      centerName,
      invitedUserId: invitedUserId || null,
      invitedEmail: email || null,
      type: "foster_access" as const,
      code,
      createdBy,
      createdAt: new Date(),
      expiresAt,
      used: false,
      usedBy: null,
    };

    const docRef = await addDoc(
      collection(db, "fosterBoardInvitations"),
      invitation
    );
    return docRef.id;
  } catch (error) {
    console.error("Error creating foster board invitation:", error);
    throw error;
  }
};

export const getInvitations = async (centerId: string): Promise<any[]> => {
  try {
    const q = query(
      collection(db, "invitations"),
      where("centerId", "==", centerId),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() })
    );
  } catch (error) {
    console.error("Error getting invitations:", error);
    throw error;
  }
};

export const getInvitationById = async (
  invitationId: string
): Promise<any | null> => {
  try {
    const docRef = doc(db, "invitations", invitationId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return convertTimestamp({ id: docSnap.id, ...docSnap.data() });
    }
    return null;
  } catch (error) {
    console.error("Error getting invitation by id:", error);
    throw error;
  }
};

export const getInvitationByCode = async (
  code: string
): Promise<any | null> => {
  try {
    const q = query(
      collection(db, "invitations"),
      where("code", "==", code.toUpperCase())
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return null;
    }

    const docSnap = querySnapshot.docs[0];
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() });
  } catch (error) {
    console.error("Error getting invitation by code:", error);
    throw error;
  }
};

export const useInvitation = async (
  invitationId: string,
  userId: string
): Promise<void> => {
  try {
    await updateDoc(doc(db, "invitations", invitationId), {
      used: true,
      usedBy: userId,
      usedAt: new Date(),
    });
  } catch (error) {
    console.error("Error using invitation:", error);
    throw error;
  }
};

export const deleteInvitation = async (invitationId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, "invitations", invitationId));
  } catch (error) {
    console.error("Error deleting invitation:", error);
    throw error;
  }
};

export const cleanupExpiredInvitations = async (): Promise<number> => {
  try {
    const now = new Date();

    // Clean up team invitations
    const teamInvitationsQuery = query(
      collection(db, "invitations"),
      where("expiresAt", "<=", now)
    );

    // Clean up foster board invitations
    const fosterInvitationsQuery = query(
      collection(db, "fosterBoardInvitations"),
      where("expiresAt", "<=", now)
    );

    const [teamSnapshot, fosterSnapshot] = await Promise.all([
      getDocs(teamInvitationsQuery),
      getDocs(fosterInvitationsQuery),
    ]);

    let deletedCount = 0;

    // Delete expired team invitations
    for (const docSnapshot of teamSnapshot.docs) {
      await deleteDoc(doc(db, "invitations", docSnapshot.id));
      deletedCount++;
    }

    // Delete expired foster board invitations
    for (const docSnapshot of fosterSnapshot.docs) {
      await deleteDoc(doc(db, "fosterBoardInvitations", docSnapshot.id));
      deletedCount++;
    }


    return deletedCount;
  } catch (error: any) {
    // Don't log permission-denied errors as they're expected for non-admin users
    if (error?.code !== 'firestore/permission-denied') {
      console.error("Error cleaning up expired invitations:", error);
    }
    return 0;
  }
};
