import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  increment,
} from "firebase/firestore";
import { db } from "../config/firebase";
import type {
  User,
  Center,
  Animal,
  AnimalLog,
  CenterAnimal,
  CenterAnimalLog,
  FosterPost,
  FosterComment,
  ChatMessage,
  ScheduleEvent,
  ShiftRequest,
  CenterDocument,
  UserStats,
} from "../types/database";

// Helper function to convert Firestore data to our types
const convertTimestamp = (data: any) => {
  const converted = { ...data };
  Object.keys(converted).forEach((key) => {
    if (converted[key] instanceof Timestamp) {
      converted[key] = converted[key].toDate();
    }
  });
  return converted;
};

// User operations
export const createUser = async (userData: Omit<User, "createdAt">) => {
  const { id, ...data } = userData;
  const docRef = doc(db, "users", id);
  try {
    await setDoc(docRef, {
      ...data,
      createdAt: new Date(),
    });
    return id;
  } catch (error) {
    console.error("Database service: Error creating user:", error);
    throw error;
  }
};

export const getUser = async (userId: string): Promise<User | null> => {
  const docRef = doc(db, "users", userId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as User;
  }
  return null;
};

export const updateUser = async (userId: string, userData: Partial<User>) => {
  const docRef = doc(db, "users", userId);
  await updateDoc(docRef, userData);
};

// Alias for subscription updates
export const updateUserSubscription = updateUser;

export const getCenterUsers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as User
  );
};

export const getUserAnimalCounts = async (
  userId: string
): Promise<{ personal: number; center: number }> => {
  try {
    const [personalAnimals, centerAnimals] = await Promise.all([
      getDocs(
        query(
          collection(db, "animals"),
          where("userId", "==", userId),
          where("status", "==", "in_care")
        )
      ),
      getDocs(
        query(
          collection(db, "centerAnimals"),
          where("userId", "==", userId),
          where("status", "==", "in_care")
        )
      ),
    ]);

    return {
      personal: personalAnimals.size,
      center: centerAnimals.size,
    };
  } catch (error) {
    console.error("Error getting user animal counts:", error);
    return { personal: 0, center: 0 };
  }
};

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

// Animal operations
export const createAnimal = async (
  animalData: Omit<Animal, "id" | "createdAt" | "updatedAt">
) => {
  const now = new Date();
  const docRef = await addDoc(collection(db, "animals"), {
    ...animalData,
    createdAt: now,
    updatedAt: now,
  });

  if (animalData.userId) {
    await incrementUserAnimalStats(animalData.userId, true);
  }

  return docRef.id;
};

export const getAnimal = async (animalId: string): Promise<Animal | null> => {
  const docRef = doc(db, "animals", animalId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as Animal;
  }
  return null;
};

export const getAnimals = async (userId: string): Promise<Animal[]> => {
  const q = query(collection(db, "animals"), where("userId", "==", userId));

  const querySnapshot = await getDocs(q);
  const allAnimals = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as Animal
  );

  // Filter out archived animals
  const animals = allAnimals.filter((animal) => animal.status !== "archived");

  animals.sort((a, b) => {
    const dateA =
      a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB =
      b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

export const updateAnimal = async (
  animalId: string,
  animalData: Partial<Animal>
) => {
  const docRef = doc(db, "animals", animalId);
  await updateDoc(docRef, {
    ...animalData,
    updatedAt: new Date(),
  });
};

export const deleteAnimal = async (animalId: string) => {
  await deleteDoc(doc(db, "animals", animalId));
};

// Archive a personal animal
export const archiveAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
) => {
  const docRef = doc(db, "animals", animalId);
  await updateDoc(docRef, {
    status: "archived",
    archivedAt: new Date(),
    archivedBy: userId,
    photosRetained: keepPhotos,
    updatedAt: new Date(),
  });
};

// Get archived personal animals
export const getArchivedAnimals = async (
  userId: string
): Promise<Animal[]> => {
  const q = query(
    collection(db, "animals"),
    where("userId", "==", userId),
    where("status", "==", "archived")
  );

  const querySnapshot = await getDocs(q);
  const animals = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as Animal
  );

  // Sort by archivedAt descending (most recently archived first)
  animals.sort((a, b) => {
    const dateA =
      a.archivedAt instanceof Date ? a.archivedAt : new Date(a.archivedAt || 0);
    const dateB =
      b.archivedAt instanceof Date ? b.archivedAt : new Date(b.archivedAt || 0);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

// Center Animal operations
export const createCenterAnimal = async (
  animalData: Omit<CenterAnimal, "id" | "createdAt" | "updatedAt">
) => {
  const now = new Date();
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await addDoc(collection(db, "centerAnimals"), {
    ...cleanedData,
    createdAt: now,
    updatedAt: now,
  });

  if (animalData.primaryCaretaker) {
    await incrementUserAnimalStats(animalData.primaryCaretaker, false);
  }

  return docRef.id;
};

export const getCenterAnimal = async (
  centerAnimalId: string
): Promise<CenterAnimal | null> => {
  const docRef = doc(db, "centerAnimals", centerAnimalId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({
      id: docSnap.id,
      ...docSnap.data(),
    }) as CenterAnimal;
  }
  return null;
};

export const getCenterAnimals = async (
  centerId: string
): Promise<CenterAnimal[]> => {
  const q = query(
    collection(db, "centerAnimals"),
    where("centerId", "==", centerId)
  );

  const querySnapshot = await getDocs(q);
  const allAnimals = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterAnimal
  );

  // Filter out archived animals
  const animals = allAnimals.filter((animal) => animal.status !== "archived");

  animals.sort((a, b) => {
    const dateA =
      a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB =
      b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

export const updateCenterAnimal = async (
  animalId: string,
  animalData: Partial<CenterAnimal>
) => {
  const docRef = doc(db, "centerAnimals", animalId);
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  await updateDoc(docRef, {
    ...cleanedData,
    updatedAt: new Date(),
  });
};

export const deleteCenterAnimal = async (animalId: string) => {
  await deleteDoc(doc(db, "centerAnimals", animalId));
};

// Archive a center animal
export const archiveCenterAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
) => {
  const docRef = doc(db, "centerAnimals", animalId);
  await updateDoc(docRef, {
    status: "archived",
    archivedAt: new Date(),
    archivedBy: userId,
    photosRetained: keepPhotos,
    updatedAt: new Date(),
  });
};

// Get archived center animals
export const getArchivedCenterAnimals = async (
  centerId: string
): Promise<CenterAnimal[]> => {
  const q = query(
    collection(db, "centerAnimals"),
    where("centerId", "==", centerId),
    where("status", "==", "archived")
  );

  const querySnapshot = await getDocs(q);
  const animals = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterAnimal
  );

  // Sort by archivedAt descending (most recently archived first)
  animals.sort((a, b) => {
    const dateA =
      a.archivedAt instanceof Date ? a.archivedAt : new Date(a.archivedAt || 0);
    const dateB =
      b.archivedAt instanceof Date ? b.archivedAt : new Date(b.archivedAt || 0);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

// Animal Log operations
export const createAnimalLog = async (
  logData: Omit<AnimalLog, "id" | "createdAt">
) => {
  const cleanedData = Object.entries(logData).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {} as any);

  const docRef = await addDoc(collection(db, "animalLogs"), {
    ...cleanedData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const getAnimalLogs = async (
  animalId: string,
  userId?: string
): Promise<AnimalLog[]> => {
  let q;
  if (userId) {
    q = query(
      collection(db, "animalLogs"),
      where("animalId", "==", animalId),
      where("userId", "==", userId)
    );
  } else {
    q = query(collection(db, "animalLogs"), where("animalId", "==", animalId));
  }

  const querySnapshot = await getDocs(q);
  let logs = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as AnimalLog
  );

  logs = logs.sort((a, b) => {
    const dateCompare = b.date.getTime() - a.date.getTime();
    if (dateCompare !== 0) return dateCompare;
    return b.time.getTime() - a.time.getTime();
  });

  return logs;
};

export const updateAnimalLog = async (
  logId: string,
  updates: Partial<Omit<AnimalLog, "id" | "createdAt">>
) => {
  const docRef = doc(db, "animalLogs", logId);
  await updateDoc(docRef, updates);
};

// Center Animal Log operations
export const createCenterAnimalLog = async (
  logData: Omit<CenterAnimalLog, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "centerAnimalLogs"), {
    ...logData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const updateCenterAnimalLog = async (
  logId: string,
  logData: Partial<CenterAnimalLog>
) => {
  const docRef = doc(db, "centerAnimalLogs", logId);
  await updateDoc(docRef, logData);
};

export const getCenterAnimalLogs = async (
  centerAnimalId: string
): Promise<CenterAnimalLog[]> => {
  const q = query(
    collection(db, "centerAnimalLogs"),
    where("centerAnimalId", "==", centerAnimalId),
    orderBy("date", "desc"),
    orderBy("time", "desc")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterAnimalLog
  );
};

// Foster Post operations
export const createFosterPost = async (
  postData: Omit<FosterPost, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "fosterPosts"), {
    ...postData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getFosterPosts = async (
  centerId: string
): Promise<FosterPost[]> => {
  const q = query(
    collection(db, "fosterPosts"),
    where("centerId", "==", centerId)
  );

  const querySnapshot = await getDocs(q);
  const posts = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );

  posts.sort((a, b) => {
    const dateA =
      a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB =
      b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return posts;
};

export const getFosterPost = async (
  postId: string
): Promise<FosterPost | null> => {
  const docRef = doc(db, "fosterPosts", postId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({
      id: docSnap.id,
      ...docSnap.data(),
    }) as FosterPost;
  }
  return null;
};

export const getFosterPostsForMultipleCenters = async (
  centerIds: string[]
): Promise<FosterPost[]> => {
  if (centerIds.length === 0) return [];

  const q = query(
    collection(db, "fosterPosts"),
    where("centerId", "in", centerIds)
  );

  const querySnapshot = await getDocs(q);
  const posts = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );

  posts.sort((a, b) => {
    const dateA =
      a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB =
      b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return posts;
};

export const getAllFosterPosts = async (): Promise<FosterPost[]> => {
  const q = query(collection(db, "fosterPosts"));

  const querySnapshot = await getDocs(q);
  const posts = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );

  posts.sort((a, b) => {
    const dateA =
      a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB =
      b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return posts;
};

export const updateFosterPost = async (
  postId: string,
  postData: Partial<FosterPost>
) => {
  const docRef = doc(db, "fosterPosts", postId);
  await updateDoc(docRef, postData);
};

export const updateFosterPostStatus = async (
  postId: string,
  status: "calling" | "transporting" | "done",
  userId: string,
  userName: string
) => {
  const updateData: Partial<FosterPost> = {
    status,
    statusUpdatedBy: userId,
    statusUpdatedByName: userName,
    statusUpdatedAt: new Date(),
  };

  // Set scheduledDeletion for done posts (48 hours from now)
  if (status === "done") {
    const deletionDate = new Date();
    deletionDate.setDate(deletionDate.getDate() + 2);
    updateData.scheduledDeletion = deletionDate;
  }

  await updateFosterPost(postId, updateData);
};

export const deleteFosterPost = async (postId: string) => {
  await deleteDoc(doc(db, "fosterPosts", postId));
};

// Foster Comment operations
export const createFosterComment = async (
  commentData: Omit<FosterComment, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "fosterComments"), {
    ...commentData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getFosterComments = async (
  postId: string
): Promise<FosterComment[]> => {
  const q = query(
    collection(db, "fosterComments"),
    where("postId", "==", postId),
    orderBy("createdAt", "asc")
  );

  const querySnapshot = await getDocs(q);
  const comments = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterComment
  );

  return comments;
};

export const deleteFosterComment = async (commentId: string) => {
  await deleteDoc(doc(db, "fosterComments", commentId));
};

// Chat Message operations
export const createChatMessage = async (
  messageData: Omit<ChatMessage, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "chatMessages"), {
    ...messageData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const getCenterMembers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (doc) =>
      ({
        id: doc.id,
        ...doc.data(),
      }) as User
  );
};

export const getChatMessages = async (
  centerId: string
): Promise<ChatMessage[]> => {
  const q = query(
    collection(db, "chatMessages"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const querySnapshot = await getDocs(q);
  const messages = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as ChatMessage
  );

  return messages;
};

// Schedule Event operations
export const createScheduleEvent = async (
  eventData: Omit<ScheduleEvent, "id" | "createdAt">
) => {
  const cleanedData = Object.entries(eventData).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {} as any);

  const docRef = await addDoc(collection(db, "scheduleEvents"), {
    ...cleanedData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getScheduleEvents = async (
  userId: string
): Promise<ScheduleEvent[]> => {
  const q = query(
    collection(db, "scheduleEvents"),
    where("userId", "==", userId)
  );

  const querySnapshot = await getDocs(q);
  const events = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as ScheduleEvent
  );

  return events.sort((a, b) => {
    const dateCompare = a.date.getTime() - b.date.getTime();
    if (dateCompare !== 0) return dateCompare;
    return a.time.getTime() - b.time.getTime();
  });
};

export const getCenterScheduleEvents = async (
  centerId: string
): Promise<ScheduleEvent[]> => {
  const q = query(
    collection(db, "scheduleEvents"),
    where("centerId", "==", centerId)
  );

  const querySnapshot = await getDocs(q);
  const events = querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as ScheduleEvent
  );

  return events.sort((a, b) => {
    const dateCompare = a.date.getTime() - b.date.getTime();
    if (dateCompare !== 0) return dateCompare;
    return a.time.getTime() - b.time.getTime();
  });
};

export const updateScheduleEvent = async (
  eventId: string,
  eventData: Partial<ScheduleEvent>
) => {
  const docRef = doc(db, "scheduleEvents", eventId);
  await updateDoc(docRef, eventData);
};

export const deleteScheduleEvent = async (eventId: string) => {
  await deleteDoc(doc(db, "scheduleEvents", eventId));
};

// User Stats operations
export const getUserStats = async (
  userId: string
): Promise<UserStats | null> => {
  try {
    const docRef = doc(db, "userStats", userId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      const initialStats: UserStats = {
        id: userId,
        userId: userId,
        lifetimeAnimalsHelped: 0,
        lifetimePersonalAnimals: 0,
        lifetimeCenterAnimals: 0,
        lastUpdated: new Date(),
      };

      await setDoc(docRef, initialStats);
      return initialStats;
    }

    return { id: docSnap.id, ...docSnap.data() } as UserStats;
  } catch (error) {
    console.error("Error getting user stats:", error);
    return null;
  }
};

export const incrementUserAnimalStats = async (
  userId: string,
  isPersonalAnimal: boolean
) => {
  try {
    const statsRef = doc(db, "userStats", userId);
    const stats = await getUserStats(userId);

    if (stats) {
      const updates: any = {
        lifetimeAnimalsHelped: increment(1),
        lastUpdated: new Date(),
      };

      if (isPersonalAnimal) {
        updates.lifetimePersonalAnimals = increment(1);
      } else {
        updates.lifetimeCenterAnimals = increment(1);
      }

      await updateDoc(statsRef, updates);
    }
  } catch (error) {
    console.error("Error incrementing user stats:", error);
  }
};

// Center Document operations
export const getCenterDocuments = async (
  centerId: string
): Promise<CenterDocument[]> => {
  const q = query(
    collection(db, "centerDocuments"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(
    (doc) =>
      ({
        id: doc.id,
        ...convertTimestamp(doc.data()),
      }) as CenterDocument
  );
};

export const createCenterDocument = async (
  documentData: Omit<CenterDocument, "id" | "createdAt">
): Promise<string> => {
  const docRef = await addDoc(collection(db, "centerDocuments"), {
    ...documentData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const deleteCenterDocument = async (
  documentId: string
): Promise<void> => {
  await deleteDoc(doc(db, "centerDocuments", documentId));
};

// Team Invitation operations
export const getInvitations = async (centerId: string) => {
  const q = query(
    collection(db, "invitations"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) =>
    convertTimestamp({ id: doc.id, ...doc.data() })
  );
};

export const createInvitation = async (
  centerId: string,
  centerName: string,
  role: "rehabber" | "volunteer",
  createdBy: string,
  email?: string
) => {
  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const docRef = await addDoc(collection(db, "invitations"), {
    centerId,
    centerName,
    role,
    email,
    code,
    createdBy,
    createdAt: now,
    expiresAt,
    used: false,
  });

  return docRef.id;
};

export const deleteInvitation = async (invitationId: string) => {
  await deleteDoc(doc(db, "invitations", invitationId));
};

// Foster Board Invitation operations
export const getFosterBoardInvitations = async (centerId: string) => {
  const q = query(
    collection(db, "fosterBoardInvitations"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) =>
    convertTimestamp({ id: doc.id, ...doc.data() })
  );
};

export const createFosterBoardInvitation = async (
  centerId: string,
  centerName: string,
  createdBy: string,
  invitedEmail?: string
) => {
  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

  const docRef = await addDoc(collection(db, "fosterBoardInvitations"), {
    centerId,
    centerName,
    invitedEmail,
    type: "foster_access",
    code,
    createdBy,
    createdAt: now,
    expiresAt,
    used: false,
  });

  return docRef.id;
};

export const deleteFosterBoardInvitation = async (invitationId: string) => {
  await deleteDoc(doc(db, "fosterBoardInvitations", invitationId));
};

export const cleanupExpiredInvitations = async () => {
  const now = new Date();

  // Cleanup team invitations
  const teamInvitationsQuery = query(
    collection(db, "invitations"),
    where("expiresAt", "<", now),
    where("used", "==", false)
  );
  const teamInvitationsSnapshot = await getDocs(teamInvitationsQuery);
  const teamDeletePromises = teamInvitationsSnapshot.docs.map((doc) =>
    deleteDoc(doc.ref)
  );

  // Cleanup foster board invitations
  const fosterInvitationsQuery = query(
    collection(db, "fosterBoardInvitations"),
    where("expiresAt", "<", now),
    where("used", "==", false)
  );
  const fosterInvitationsSnapshot = await getDocs(fosterInvitationsQuery);
  const fosterDeletePromises = fosterInvitationsSnapshot.docs.map((doc) =>
    deleteDoc(doc.ref)
  );

  await Promise.all([...teamDeletePromises, ...fosterDeletePromises]);
};
