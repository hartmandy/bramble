import { db, collection, doc, getDoc, getDocs, setDoc, updateDoc, addDoc, query, where, FieldValue } from '../firebase.config';
import { Invitation, User, Center, FosterBoardInvitation } from '../types/database';

// Generate a unique invitation code
const generateInviteCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Create an invitation
export const createInvitation = async (
  centerId: string,
  centerName: string,
  role: 'rehabber' | 'volunteer',
  createdBy: string,
  email?: string
): Promise<Invitation> => {
  const code = generateInviteCode();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiry

  const invitation: Omit<Invitation, 'id'> = {
    centerId,
    centerName,
    role,
    email,
    code,
    createdBy,
    createdAt: new Date(),
    expiresAt,
    used: false,
  };

  const docRef = await addDoc(collection(db, 'invitations'), invitation);
  return { id: docRef.id, ...invitation };
};

// Get invitation by code
export const getInvitationByCode = async (code: string): Promise<Invitation | null> => {
  const q = query(
    collection(db, 'invitations'),
    where('code', '==', code)
  );
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    return null;
  }

  const docSnap = querySnapshot.docs[0];
  return { id: docSnap.id, ...docSnap.data() } as Invitation;
};

// Use an invitation during signup
export const useInvitation = async (invitationId: string, userId: string): Promise<void> => {
  const docRef = doc(db, 'invitations', invitationId);
  await updateDoc(docRef, {
    used: true,
    usedBy: userId,
  });
};

// Get all invitations for a center
export const getCenterInvitations = async (centerId: string): Promise<Invitation[]> => {
  const q = query(
    collection(db, 'invitations'),
    where('centerId', '==', centerId)
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Invitation));
};

// Create a center when admin signs up
export const createCenter = async (
  name: string,
  adminUserId: string,
  additionalInfo?: {
    address?: string;
    phoneNumber?: string;
    email?: string;
  }
): Promise<Center> => {
  const center: Omit<Center, 'id'> = {
    name,
    adminUserId,
    ...additionalInfo,
    createdAt: new Date(),
    subscriptionStatus: 'active',
  };

  const docRef = await addDoc(collection(db, 'centers'), center);
  return { id: docRef.id, ...center };
};

// Get center by ID
export const getCenter = async (centerId: string): Promise<Center | null> => {
  const docRef = doc(db, 'centers', centerId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return { id: docSnap.id, ...docSnap.data() } as Center;
};

// Get all users in a center
export const getCenterUsers = async (centerId: string): Promise<User[]> => {
  const q = query(
    collection(db, 'users'),
    where('centerId', '==', centerId)
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate(),
  } as User));
};

// Update user role (admin only)
export const updateUserRole = async (
  userId: string,
  role: 'admin' | 'rehabber' | 'volunteer'
): Promise<void> => {
  const docRef = doc(db, 'users', userId);
  await updateDoc(docRef, { role });
};

// Remove user from center (admin only)
export const removeUserFromCenter = async (userId: string): Promise<void> => {
  const docRef = doc(db, 'users', userId);
  await updateDoc(docRef, {
    centerId: null,
    role: null,
  });
};

// Foster Board Invitation Functions

// Create a foster board invitation for individual rehabbers
export const createFosterBoardInvitation = async (
  centerId: string,
  centerName: string,
  createdBy: string,
  invitedEmail?: string,
  invitedUserId?: string
): Promise<FosterBoardInvitation> => {
  const code = generateInviteCode();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 90); // 90 days expiry for foster board invites

  const invitation: Omit<FosterBoardInvitation, 'id'> = {
    centerId,
    centerName,
    invitedEmail,
    invitedUserId,
    type: 'foster_access',
    code,
    createdBy,
    createdAt: new Date(),
    expiresAt,
    used: false,
  };

  const docRef = await addDoc(collection(db, 'fosterBoardInvitations'), invitation);
  return { id: docRef.id, ...invitation };
};

// Get foster board invitation by code
export const getFosterBoardInvitationByCode = async (code: string): Promise<FosterBoardInvitation | null> => {
  const q = query(
    collection(db, 'fosterBoardInvitations'),
    where('code', '==', code)
  );
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    return null;
  }

  const docSnap = querySnapshot.docs[0];
  return { id: docSnap.id, ...docSnap.data() } as FosterBoardInvitation;
};

// Accept a foster board invitation
export const acceptFosterBoardInvitation = async (
  invitationId: string,
  userId: string
): Promise<string> => {
  const inviteDocRef = doc(db, 'fosterBoardInvitations', invitationId);
  const inviteDoc = await getDoc(inviteDocRef);

  if (!inviteDoc.exists()) {
    throw new Error('Invitation not found');
  }

  const invitation = inviteDoc.data() as FosterBoardInvitation;

  // Check if invitation is expired
  const expiresAt = invitation.expiresAt instanceof Date ? invitation.expiresAt : (invitation.expiresAt as any).toDate();
  if (expiresAt < new Date()) {
    throw new Error('Invitation has expired');
  }

  // Check if invitation is already used
  if (invitation.used) {
    throw new Error('Invitation has already been used');
  }

  // Mark invitation as used
  await updateDoc(inviteDocRef, {
    used: true,
    usedBy: userId,
    usedAt: new Date(),
  });

  // Add center to user's associatedCenterIds
  const userDocRef = doc(db, 'users', userId);
  await updateDoc(userDocRef, {
    associatedCenterIds: FieldValue.arrayUnion(invitation.centerId),
  });

  return invitation.centerId;
};

// Get all foster board invitations for a center
export const getCenterFosterBoardInvitations = async (centerId: string): Promise<FosterBoardInvitation[]> => {
  const q = query(
    collection(db, 'fosterBoardInvitations'),
    where('centerId', '==', centerId)
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as FosterBoardInvitation));
};

// Remove individual rehabber's access to a center's foster board
export const removeFosterBoardAccess = async (userId: string, centerId: string): Promise<void> => {
  const userDocRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    throw new Error('User not found');
  }

  const userData = userDoc.data() as User;
  const updatedCenterIds = (userData.associatedCenterIds || []).filter(id => id !== centerId);

  await updateDoc(userDocRef, {
    associatedCenterIds: updatedCenterIds,
  });
};

// Get all individual rehabbers with access to a center's foster board
export const getCenterFosterBoardMembers = async (centerId: string): Promise<User[]> => {
  const q = query(
    collection(db, 'users'),
    where('associatedCenterIds', 'array-contains', centerId),
    where('subscriptionType', '==', 'individual')
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate(),
  } as User));
};