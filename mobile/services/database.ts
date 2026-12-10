import {
  addDoc,
  authInstance,
  collection,
  db,
  deleteDoc,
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
  updateDoc,
  where,
} from "../firebase.config";
import {
  Animal,
  AnimalLog,
  Center,
  CenterAnimal,
  CenterAnimalLog,
  CenterDocument,
  ChatMessage,
  FosterPost,
  ScheduleEvent,
  ShiftRequest,
  User,
  UserStats,
} from "../types/database";
import {
  addAnimalToStorage,
  addLogToStorage,
  generateId,
  getAnimalsFromStorage,
  getLogsFromStorage,
  setOfflineMode,
} from "./localStorage";

/** Avoid offline fallback noise when Firestore fails because auth was cleared mid-request. */
function shouldUseOfflineFallback(error: unknown): boolean {
  if (!authInstance.currentUser) {
    return false;
  }
  return true;
}

// Helper function to convert Firestore data to our types
const convertTimestamp = (data: any) => {
  const converted = { ...data };
  Object.keys(converted).forEach((key) => {
    if (converted[key] && typeof converted[key].toDate === "function") {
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

// Debug function to help identify center animals without primary caretakers
export const getCenterAnimalsWithoutCaretaker = async (
  centerId: string
): Promise<
  Array<{
    id: string;
    name: string;
    species: string;
    createdAt: any;
  }>
> => {
  const q = query(
    collection(db, "centerAnimals"),
    where("centerId", "==", centerId),
    where("status", "==", "in_care")
  );

  const querySnapshot = await getDocs(q);
  const animalsWithoutCaretaker: Array<{
    id: string;
    name: string;
    species: string;
    createdAt: any;
  }> = [];

  querySnapshot.docs.forEach((docSnap: any) => {
    const data = docSnap.data();
    if (!data.primaryCaretaker) {
      animalsWithoutCaretaker.push({
        id: docSnap.id,
        name: data.name,
        species: data.species,
        createdAt: data.createdAt,
      });
    }
  });

  return animalsWithoutCaretaker;
};

// Function to assign a primary caretaker to a center animal
export const assignPrimaryCaretaker = async (
  animalId: string,
  userId: string
) => {
  const docRef = doc(db, "centerAnimals", animalId);
  await updateDoc(docRef, {
    primaryCaretaker: userId,
    updatedAt: new Date(),
  });
};

// Bulk migration function to assign primary caretakers to unassigned animals
export const assignPrimaryCaretakerToUnassignedAnimals = async (
  centerId: string,
  defaultUserId: string
) => {
  const unassigned = await getCenterAnimalsWithoutCaretaker(centerId);
  let updated = 0;

  for (const animal of unassigned) {
    try {
      await assignPrimaryCaretaker(animal.id, defaultUserId);
      updated++;
    } catch (error) {
      console.error(
        `Failed to assign caretaker to animal ${animal.name}:`,
        error
      );
    }
  }

  return { total: unassigned.length, updated };
};

export const getCenterUsers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) => convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as User
  );
};

export const getUserAnimalCounts = async (
  userId: string
): Promise<{ personal: number; center: number }> => {
  try {
    // Get personal animals count
    let personalCount = 0;
    try {
      const personalQuery = query(
        collection(db, "animals"),
        where("userId", "==", userId),
        where("status", "==", "in_care")
      );
      const personalSnapshot = await getDocs(personalQuery);
      personalCount = personalSnapshot.size;
    } catch (error) {
      // Expected to fail for other users due to security rules
    }

    // Get center animals count (where user ID matches primaryCaretaker field)
    let centerCount = 0;
    try {
      const centerQuery = query(
        collection(db, "centerAnimals"),
        where("primaryCaretaker", "==", userId),
        where("status", "==", "in_care")
      );
      const centerSnapshot = await getDocs(centerQuery);
      centerCount = centerSnapshot.size;
    } catch (error) {
      // Silently fail
    }

    return {
      personal: personalCount,
      center: centerCount,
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

  try {
    // Try Firebase first
    const createPromise = addDoc(collection(db, "animals"), {
      ...animalData,
      createdAt: now,
      updatedAt: now,
    });

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Animal creation timeout after 15 seconds")),
        15000
      )
    );

    const docRef = (await Promise.race([createPromise, timeoutPromise])) as any;

    // Increment user's lifetime stats for new animals (ignore errors if permissions denied)
    if (animalData.userId) {
      try {
        await incrementUserAnimalStats(animalData.userId, true);
      } catch (statsError) {
        // Silently fail - stats are optional
        console.log("Could not update user stats (permissions)");
      }

      // Track care statistics by species and month (ignore errors if permissions denied)
      if (animalData.species) {
        try {
          await trackAnimalCareStart(animalData.userId, animalData.species, false);
        } catch (careStatsError) {
          // Silently fail - care stats are optional
          console.log("Could not update care stats (permissions)");
        }
      }
    }

    // Clear offline mode on successful Firebase operation
    await setOfflineMode(false);

    return docRef.id;
  } catch (error) {
    if (!shouldUseOfflineFallback(error)) {
      throw error;
    }

    console.error(
      "Database service: Firebase failed, using local storage:",
      error
    );

    // Fallback to local storage
    await setOfflineMode(true);
    const animalId = generateId();
    const animal: Animal = {
      id: animalId,
      ...animalData,
      createdAt: now,
      updatedAt: now,
    };

    await addAnimalToStorage(animalData.userId, animal);
    return animalId;
  }
};

// Get a single animal by ID
export const getAnimal = async (
  animalId: string,
  userId?: string
): Promise<Animal | null> => {
  try {
    const docRef = doc(db, "animals", animalId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as Animal;
    }
    return null;
  } catch (error) {
    console.error("Error getting animal:", error);
    return null;
  }
};

export const getAnimals = async (
  userId: string,
  centerId?: string
): Promise<Animal[]> => {
  if (!authInstance.currentUser) {
    return [];
  }

  try {
    const q = query(collection(db, "animals"), where("userId", "==", userId));

    const fetchPromise = getDocs(q);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Get animals timeout after 10 seconds")),
        10000
      )
    );

    const querySnapshot = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as any;
    const allAnimals = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as Animal
    );

    // Filter out archived animals in JavaScript
    const animals = allAnimals.filter((animal: Animal) => animal.status !== "archived");

    animals.sort((a: Animal, b: Animal) => {
      const dateA =
        a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
      const dateB =
        b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
      return dateB.getTime() - dateA.getTime();
    });

    await setOfflineMode(false);

    return animals;
  } catch (error) {
    if (!shouldUseOfflineFallback(error)) {
      return [];
    }

    console.error(
      "Database service: Firebase failed, using local storage:",
      error
    );

    // Fallback to local storage
    await setOfflineMode(true);
    const animals = await getAnimalsFromStorage(userId);
    return animals;
  }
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
  // Get the animal data before deleting to track outcome
  const docRef = doc(db, "animals", animalId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const animalData = docSnap.data();
    console.log(`[deleteAnimal] Animal status before delete: ${animalData?.status}`);

    // If the animal has an outcome status (released, transferred, deceased), track it
    if (
      animalData?.status === "released" ||
      animalData?.status === "transferred" ||
      animalData?.status === "deceased"
    ) {
      console.log(`[deleteAnimal] Tracking outcome for animal ${animalId}`);
      // Track the outcome before deletion
      await trackAnimalOutcome(
        animalData?.userId || "",
        animalData.status as "released" | "transferred" | "deceased",
        animalData?.species || "unknown",
        false // Personal animal
      );
    } else {
      console.log(`[deleteAnimal] Not tracking outcome - status is: ${animalData?.status}`);
    }
  } else {
    console.log(`[deleteAnimal] Animal document doesn't exist: ${animalId}`);
  }

  // Now delete the animal
  await deleteDoc(docRef);
  console.log(`[deleteAnimal] Animal deleted: ${animalId}`);
};

// Center Animal operations
export const createCenterAnimal = async (
  animalData: Omit<CenterAnimal, "id" | "createdAt" | "updatedAt">
) => {
  const now = new Date();

  // Filter out undefined values to prevent Firestore errors
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await addDoc(collection(db, "centerAnimals"), {
    ...cleanedData,
    createdAt: now,
    updatedAt: now,
  });

  // Increment stats for primary caretaker if assigned (ignore errors if permissions denied)
  if (animalData.primaryCaretaker) {
    try {
      await incrementUserAnimalStats(animalData.primaryCaretaker, false);
    } catch (statsError) {
      // Silently fail - stats are optional
      console.log("Could not update user stats (permissions)");
    }

    // Track care statistics by species and month (ignore errors if permissions denied)
    if (animalData.species) {
      try {
        await trackAnimalCareStart(animalData.primaryCaretaker, animalData.species, true);
      } catch (careStatsError) {
        // Silently fail - care stats are optional
        console.log("Could not update care stats (permissions)");
      }
    }
  }

  return docRef.id;
};

// Get a single center animal by ID
export const getCenterAnimal = async (
  centerAnimalId: string
): Promise<CenterAnimal | null> => {
  try {
    const docRef = doc(db, "centerAnimals", centerAnimalId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return convertTimestamp({
        id: docSnap.id,
        ...docSnap.data(),
      }) as CenterAnimal;
    }
    return null;
  } catch (error) {
    console.error("Error getting center animal:", error);
    return null;
  }
};

export const getCenterAnimals = async (
  centerId: string
): Promise<CenterAnimal[]> => {
  try {
    const q = query(
      collection(db, "centerAnimals"),
      where("centerId", "==", centerId)
    );

    const fetchPromise = getDocs(q);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Get center animals timeout after 10 seconds")),
        10000
      )
    );

    const querySnapshot = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as any;

    const allAnimals = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as CenterAnimal
    );

    // Filter out archived animals in JavaScript
    const animals = allAnimals.filter((animal: CenterAnimal) => animal.status !== "archived");

    // Sort by createdAt descending in JavaScript
    animals.sort((a: CenterAnimal, b: CenterAnimal) => {
      const dateA =
        a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
      const dateB =
        b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
      return dateB.getTime() - dateA.getTime();
    });

    return animals;
  } catch (error) {
    console.error("Error loading center animals:", error);
    // Return empty array instead of throwing to prevent app crashes
    // The UI will show the error message to the user
    throw new Error("Failed to load animal data");
  }
};

export const updateCenterAnimal = async (
  animalId: string,
  animalData: Partial<CenterAnimal>
) => {
  const docRef = doc(db, "centerAnimals", animalId);

  // Filter out undefined values to prevent Firestore errors
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  await updateDoc(docRef, {
    ...cleanedData,
    updatedAt: new Date(),
  });
};

export const deleteCenterAnimal = async (animalId: string) => {
  // Get the animal data before deleting to track outcome
  const docRef = doc(db, "centerAnimals", animalId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const animalData = docSnap.data();

    // If the animal has an outcome status (released, transferred, deceased), track it
    if (
      animalData?.status === "released" ||
      animalData?.status === "transferred" ||
      animalData?.status === "deceased"
    ) {
      // Track the outcome before deletion - use primaryCaretaker as the userId
      await trackAnimalOutcome(
        animalData?.primaryCaretaker || "",
        animalData.status as "released" | "transferred" | "deceased",
        animalData?.species || "unknown",
        true // Center animal
      );
    }
  }

  // Now delete the animal
  await deleteDoc(docRef);
};

// Archive Animal operations
export const archiveAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
) => {
  const docRef = doc(db, "animals", animalId);

  // Get current status before archiving
  const docSnap = await getDoc(docRef);
  const currentStatus = docSnap.exists() ? (docSnap.data()?.status || "in_care") : "in_care";

  await updateDoc(docRef, {
    status: "archived",
    outcomeStatus: currentStatus, // Preserve the outcome (released, transferred, deceased, etc.)
    archivedAt: new Date(),
    archivedBy: userId,
    photosRetained: keepPhotos,
    updatedAt: new Date(),
  });
};

export const archiveCenterAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
) => {
  const docRef = doc(db, "centerAnimals", animalId);

  // Get current status before archiving
  const docSnap = await getDoc(docRef);
  const currentStatus = docSnap.exists() ? (docSnap.data()?.status || "in_care") : "in_care";

  await updateDoc(docRef, {
    status: "archived",
    outcomeStatus: currentStatus, // Preserve the outcome (released, transferred, deceased, etc.)
    archivedAt: new Date(),
    archivedBy: userId,
    photosRetained: keepPhotos,
    updatedAt: new Date(),
  });
};

// Get archived animals
export const getArchivedAnimals = async (
  userId: string
): Promise<Animal[]> => {
  try {
    const q = query(
      collection(db, "animals"),
      where("userId", "==", userId),
      where("status", "==", "archived")
    );

    const querySnapshot = await getDocs(q);
    const animals = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as Animal
    );

    // Sort by archivedAt descending (most recently archived first)
    animals.sort((a: Animal, b: Animal) => {
      const dateA = a.archivedAt instanceof Date ? a.archivedAt : new Date(a.archivedAt || 0);
      const dateB = b.archivedAt instanceof Date ? b.archivedAt : new Date(b.archivedAt || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return animals;
  } catch (error) {
    console.error("Error loading archived animals:", error);
    return [];
  }
};

export const getArchivedCenterAnimals = async (
  centerId: string
): Promise<CenterAnimal[]> => {
  try {
    const q = query(
      collection(db, "centerAnimals"),
      where("centerId", "==", centerId),
      where("status", "==", "archived")
    );

    const querySnapshot = await getDocs(q);
    const animals = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as CenterAnimal
    );

    // Sort by archivedAt descending (most recently archived first)
    animals.sort((a: CenterAnimal, b: CenterAnimal) => {
      const dateA = a.archivedAt instanceof Date ? a.archivedAt : new Date(a.archivedAt || 0);
      const dateB = b.archivedAt instanceof Date ? b.archivedAt : new Date(b.archivedAt || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return animals;
  } catch (error) {
    console.error("Error loading archived center animals:", error);
    return [];
  }
};

// Animal Log operations
export const createAnimalLog = async (
  logData: Omit<AnimalLog, "id" | "createdAt">
) => {
  try {
    // Remove undefined fields (Firestore doesn't accept undefined values)
    const cleanedData = Object.entries(logData).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {} as any);

    const createPromise = addDoc(collection(db, "animalLogs"), {
      ...cleanedData,
      createdAt: new Date(),
    });

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Create log timeout after 10 seconds")),
        10000
      )
    );

    const docRef = (await Promise.race([createPromise, timeoutPromise])) as any;

    // Create notifications for mentioned users in notes
    if (logData.mentions && logData.mentions.length > 0 && logData.notes) {
      // Get animal info for notification message
      const animal = await getAnimal(logData.animalId, logData.userId);
      const user = await getUser(logData.userId);

      if (animal && user) {
        const { createMentionNotifications } = await import("./notifications");
        await createMentionNotifications({
          text: logData.notes,
          sourceId: docRef.id,
          sourceType: "animalLog",
          type: "care_log_mention",
          createdBy: logData.userId,
          createdByName: user.name,
          animalId: logData.animalId,
          animalName: animal.name,
        });
      }
    }

    return docRef.id;
  } catch (error) {
    if (!shouldUseOfflineFallback(error)) {
      throw error;
    }

    console.error(
      "Database service: Firebase failed, using local storage:",
      error
    );

    // Fallback to local storage
    const logId = generateId();
    const log: AnimalLog = {
      id: logId,
      ...logData,
      createdAt: new Date(),
    };

    await addLogToStorage(logData.animalId, log);
    return logId;
  }
};

export const getAnimalLogs = async (
  animalId: string,
  userId?: string
): Promise<AnimalLog[]> => {
  if (!authInstance.currentUser) {
    return [];
  }

  try {
    let q;
    if (userId) {
      // Filter by both animalId and userId to match security rules
      q = query(
        collection(db, "animalLogs"),
        where("animalId", "==", animalId),
        where("userId", "==", userId)
      );
    } else {
      // Fallback to animalId only (may fail with permissions)
      q = query(
        collection(db, "animalLogs"),
        where("animalId", "==", animalId)
      );
    }

    const fetchPromise = getDocs(q);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Get animal logs timeout after 8 seconds")),
        8000
      )
    );

    const querySnapshot = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as any;
    let logs = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as AnimalLog
    );

    // Sort manually since we removed orderBy to avoid index issues
    logs = logs.sort((a: AnimalLog, b: AnimalLog) => {
      const dateCompare = b.date.getTime() - a.date.getTime();
      if (dateCompare !== 0) return dateCompare;
      return b.time.getTime() - a.time.getTime();
    });

    return logs;
  } catch (error) {
    if (!shouldUseOfflineFallback(error)) {
      return [];
    }

    console.error(
      "Database service: Firebase failed, using local storage:",
      error
    );

    // Fallback to local storage
    const logs = await getLogsFromStorage(animalId);
    return logs;
  }
};

export const updateAnimalLog = async (
  logId: string,
  updates: Partial<Omit<AnimalLog, "id" | "createdAt">>
) => {
  try {
    const docRef = doc(db, "animalLogs", logId);
    await updateDoc(docRef, updates);
    return true;
  } catch (error) {
    console.error("Database service: Failed to update log:", error);
    throw error;
  }
};

// Center Animal Log operations
export const createCenterAnimalLog = async (
  logData: Omit<CenterAnimalLog, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "centerAnimalLogs"), {
    ...logData,
    createdAt: new Date(),
  });

  // Create notifications for mentioned users in notes
  if (logData.mentions && logData.mentions.length > 0 && logData.notes) {
    // Get animal info for notification message
    const animal = await getCenterAnimal(logData.centerAnimalId);

    if (animal) {
      const { createMentionNotifications } = await import("./notifications");
      await createMentionNotifications({
        text: logData.notes,
        sourceId: docRef.id,
        sourceType: "centerAnimalLog",
        type: "care_log_mention",
        createdBy: logData.userId,
        createdByName: logData.userName || "A team member",
        centerId: logData.centerId,
        centerAnimalId: logData.centerAnimalId,
        animalName: animal.name,
      });
    }
  }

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
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as CenterAnimalLog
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
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as FosterPost
  );

  // Sort by createdAt descending in JavaScript
  posts.sort((a: FosterPost, b: FosterPost) => {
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

// Chat Message operations
export const createChatMessage = async (
  messageData: Omit<ChatMessage, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "chatMessages"), {
    ...messageData,
    createdAt: new Date(),
  });

  // Create notifications for mentioned users
  if (
    messageData.mentions &&
    messageData.mentions.length > 0 &&
    messageData.text
  ) {
    const { createMentionNotifications } = await import("./notifications");
    await createMentionNotifications({
      text: messageData.text,
      sourceId: docRef.id,
      sourceType: "chat",
      type: "chat_mention",
      createdBy: messageData.userId,
      createdByName: messageData.userName,
      centerId: messageData.centerId,
    });
  }

  return docRef.id;
};

// Get center members for mentions
export const getCenterMembers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      ({
        id: docSnap.id,
        ...docSnap.data(),
      } as User)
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
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ChatMessage
  );

  return messages;
};

// Real-time chat message listener
export const subscribeToChatMessages = (
  centerId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError?: (error: Error) => void
) => {
  const q = query(
    collection(db, "chatMessages"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map(
        (docSnap: any) =>
          convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ChatMessage
      );
      onMessages(messages);
    },
    onError
  );
};

// Schedule Event operations
export const createScheduleEvent = async (
  eventData: Omit<ScheduleEvent, "id" | "createdAt">
) => {
  // Filter out undefined values for Firebase, but keep null values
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
  try {
    const q = query(
      collection(db, "scheduleEvents"),
      where("userId", "==", userId)
    );

    const querySnapshot = await getDocs(q);
    const events = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ScheduleEvent
    );

    // Sort by date in JavaScript instead of Firestore to avoid index requirements
    return events.sort((a: ScheduleEvent, b: ScheduleEvent) => {
      const dateCompare = a.date.getTime() - b.date.getTime();
      if (dateCompare !== 0) return dateCompare;
      return a.time.getTime() - b.time.getTime();
    });
  } catch (error) {
    console.error("Error in getScheduleEvents:", error);
    throw error;
  }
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
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ScheduleEvent
  );

  // Sort by date and time in JavaScript
  return events.sort((a: ScheduleEvent, b: ScheduleEvent) => {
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
  // Get event to retrieve notification IDs
  const eventDoc = await getDoc(doc(db, "scheduleEvents", eventId));
  const eventData = eventDoc.data() as ScheduleEvent;

  // Cancel any scheduled notifications
  if (eventData?.notificationIds && eventData.notificationIds.length > 0) {
    const { cancelAllEventNotifications } = await import(
      "./scheduleNotifications"
    );
    await cancelAllEventNotifications(eventData.notificationIds);
  }

  await deleteDoc(doc(db, "scheduleEvents", eventId));
};

// Shift Request operations
export const createShiftRequest = async (
  requestData: Omit<ShiftRequest, "id" | "requestedAt">
) => {
  const docRef = await addDoc(collection(db, "shiftRequests"), {
    ...requestData,
    requestedAt: new Date(),
  });
  return docRef.id;
};

export const getShiftRequestsForShift = async (
  shiftId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("shiftId", "==", shiftId)
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const getShiftRequestsForCenter = async (
  centerId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("centerId", "==", centerId),
    where("status", "==", "pending")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const getUserShiftRequests = async (
  userId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("userId", "==", userId)
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const updateShiftRequest = async (
  requestId: string,
  updates: Partial<ShiftRequest>
) => {
  const docRef = doc(db, "shiftRequests", requestId);
  await updateDoc(docRef, updates);
};

export const deleteShiftRequest = async (requestId: string) => {
  await deleteDoc(doc(db, "shiftRequests", requestId));
};

export const migrateIncorrectAnimals = async (): Promise<number> => {
  let migratedCount = 0;

  try {
    const animalsQuery = query(
      collection(db, "animals"),
      where("centerId", "!=", null)
    );

    const animalsSnapshot = await getDocs(animalsQuery);

    for (const animalDoc of animalsSnapshot.docs) {
      const animalData = animalDoc.data();
      const animalId = animalDoc.id;

      // Remove centerId from personal animals - they should only have userId
      const cleanedData = { ...animalData };
      delete cleanedData.centerId;

      await updateDoc(doc(db, "animals", animalId), cleanedData);
      migratedCount++;
    }

    if (migratedCount > 0) {
    }

    return migratedCount;
  } catch (error) {
    console.error("Error during animal migration:", error);
    return 0;
  }
};

// Cleanup old chat messages (older than 30 days)
export const cleanupOldChatMessages = async (): Promise<number> => {
  let deletedCount = 0;

  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const q = query(
      collection(db, "chatMessages"),
      where("createdAt", "<", thirtyDaysAgo)
    );

    const snapshot = await getDocs(q);

    for (const messageDoc of snapshot.docs) {
      await deleteDoc(doc(db, "chatMessages", messageDoc.id));
      deletedCount++;
    }

    if (deletedCount > 0) {
    }

    return deletedCount;
  } catch (error) {
    console.error("Error during chat message cleanup:", error);
    return 0;
  }
};

// Cleanup function for animals scheduled for deletion
export const cleanupScheduledAnimals = async (): Promise<number> => {
  const now = new Date();
  let deletedCount = 0;

  try {
    // Query animals with scheduled deletion dates that have passed
    const animalsQuery = query(
      collection(db, "animals"),
      where("scheduledDeletion", "<=", now)
    );

    const animalsSnapshot = await getDocs(animalsQuery);

    for (const animalDoc of animalsSnapshot.docs) {
      const animalId = animalDoc.id;

      // Delete the animal and its logs
      await deleteAnimal(animalId);
      deletedCount++;
    }

    // Also clean up center animals
    const centerAnimalsQuery = query(
      collection(db, "centerAnimals"),
      where("scheduledDeletion", "<=", now)
    );

    const centerAnimalsSnapshot = await getDocs(centerAnimalsQuery);

    for (const animalDoc of centerAnimalsSnapshot.docs) {
      const animalId = animalDoc.id;

      await deleteCenterAnimal(animalId);
      deletedCount++;
    }

    if (deletedCount > 0) {
    }

    return deletedCount;
  } catch (error) {
    console.error("Error during scheduled cleanup:", error);
    return 0;
  }
};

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

    if (deletedCount > 0) {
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

// User Stats operations
export const getUserStats = async (
  userId: string
): Promise<UserStats | null> => {
  try {
    const docRef = doc(db, "userStats", userId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      // Create initial stats if they don't exist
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
  } catch (error: any) {
    // Don't log permission-denied errors as they're expected when admins view other users
    if (error?.code !== 'firestore/permission-denied') {
      console.error("Error getting user stats:", error);
    }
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

// Track animal outcome in a separate collection for permanent record
export const trackAnimalOutcome = async (
  userId: string,
  outcome: "released" | "transferred" | "deceased",
  species: string,
  isCenter: boolean = false
) => {
  try {
    if (!userId) {
      console.log("[trackAnimalOutcome] No userId provided");
      return;
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    // Create a unique ID for this outcome record
    const outcomeId = `${userId}_${outcome}_${Date.now()}`;

    console.log(`[trackAnimalOutcome] Tracking outcome: ${outcome} for species: ${species} by user: ${userId} (isCenter: ${isCenter})`);

    await setDoc(doc(db, "userOutcomes", outcomeId), {
      userId,
      outcome,
      species: species.toLowerCase(),
      isCenter, // Track whether this is a center animal
      year,
      month,
      timestamp: now,
    });

    console.log(`[trackAnimalOutcome] Successfully tracked outcome with ID: ${outcomeId}`);
  } catch (error) {
    console.error("Error tracking animal outcome:", error);
    // Don't throw - we don't want to block deletion if outcome tracking fails
  }
};

// Auto-cleanup function for expired animals
export const cleanupScheduledDeletions = async () => {
  try {
    const now = new Date();
    let deletedCount = 0;

    // Clean up personal animals
    const animalsQuery = query(
      collection(db, "animals"),
      where("scheduledDeletion", "<=", now)
    );

    const animalsSnapshot = await getDocs(animalsQuery);

    for (const animalDoc of animalsSnapshot.docs) {
      const animalId = animalDoc.id;

      // Delete the animal and its logs
      await deleteAnimal(animalId);
      deletedCount++;
    }

    // Also clean up center animals
    const centerAnimalsQuery = query(
      collection(db, "centerAnimals"),
      where("scheduledDeletion", "<=", now)
    );

    const centerAnimalsSnapshot = await getDocs(centerAnimalsQuery);

    for (const animalDoc of centerAnimalsSnapshot.docs) {
      const animalId = animalDoc.id;

      await deleteCenterAnimal(animalId);
      deletedCount++;
    }

    // Note: Foster posts cleanup is handled separately in the foster-posts screen
    // with proper centerId filtering to respect security rules

    return deletedCount;
  } catch (error) {
    console.error("Error cleaning up scheduled deletions:", error);
    return 0;
  }
};

// Invite code functionality has been removed to comply with App Store guidelines.
// All subscriptions must be processed through In-App Purchase (IAP).
// Team invitations (for joining centers) are still available via the Invitation system above.

// ============================================================================
// Care Statistics Tracking
// ============================================================================

/**
 * Track when a user starts caring for an animal
 * This increments the aggregate count for the user/species/month
 */
export const trackAnimalCareStart = async (
  userId: string,
  species: string,
  isCenter: boolean = false
): Promise<void> => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // 1-12

    // Document ID format: userId_species_year_month_type
    const type = isCenter ? "center" : "personal";
    const docId = `${userId}_${species.toLowerCase()}_${year}_${month}_${type}`;

    const statsRef = doc(db, "userCareStats", docId);

    // Use setDoc with merge to create or update
    await setDoc(
      statsRef,
      {
        userId,
        species: species.toLowerCase(),
        year,
        month,
        isCenter, // Track whether this is a center animal
        count: increment(1),
        lastUpdated: new Date(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error tracking animal care start:", error);
    // Don't throw - we don't want to block animal creation if stats tracking fails
  }
};

/**
 * Get care statistics for a user
 * Returns aggregated stats by time period and species
 */
export const getUserCareStats = async (
  userId: string
): Promise<{
  thisWeek: { [species: string]: number };
  thisMonth: { [species: string]: number };
  thisYear: { [species: string]: number };
  lifetime: { [species: string]: number };
  personalThisMonth: { [species: string]: number };
  personalThisYear: { [species: string]: number };
  personalLifetime: { [species: string]: number };
  centerThisMonth: { [species: string]: number };
  centerThisYear: { [species: string]: number };
  centerLifetime: { [species: string]: number };
  outcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
  personalOutcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
  centerOutcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
}> => {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Get first day of current week (Sunday)
    const firstDayOfWeek = new Date(now);
    firstDayOfWeek.setDate(now.getDate() - now.getDay());
    firstDayOfWeek.setHours(0, 0, 0, 0);

    // Query all stats for this user
    const statsQuery = query(
      collection(db, "userCareStats"),
      where("userId", "==", userId)
    );

    const querySnapshot = await getDocs(statsQuery);

    // Combined stats (for backward compatibility)
    const thisWeek: { [species: string]: number } = {};
    const thisMonth: { [species: string]: number } = {};
    const thisYear: { [species: string]: number } = {};
    const lifetime: { [species: string]: number } = {};

    // Separated personal stats
    const personalThisMonth: { [species: string]: number } = {};
    const personalThisYear: { [species: string]: number } = {};
    const personalLifetime: { [species: string]: number } = {};

    // Separated center stats
    const centerThisMonth: { [species: string]: number } = {};
    const centerThisYear: { [species: string]: number } = {};
    const centerLifetime: { [species: string]: number } = {};

    querySnapshot.forEach((docSnap: any) => {
      const data = docSnap.data();
      const species = data.species;
      const count = data.count || 0;
      const year = data.year;
      const month = data.month;
      const isCenter = data.isCenter || false;

      // Determine which category to update
      const lifetimeTarget = isCenter ? centerLifetime : personalLifetime;
      const yearTarget = isCenter ? centerThisYear : personalThisYear;
      const monthTarget = isCenter ? centerThisMonth : personalThisMonth;

      // Lifetime stats (all records)
      lifetime[species] = (lifetime[species] || 0) + count;
      lifetimeTarget[species] = (lifetimeTarget[species] || 0) + count;

      // This year stats
      if (year === currentYear) {
        thisYear[species] = (thisYear[species] || 0) + count;
        yearTarget[species] = (yearTarget[species] || 0) + count;

        // This month stats
        if (month === currentMonth) {
          thisMonth[species] = (thisMonth[species] || 0) + count;
          monthTarget[species] = (monthTarget[species] || 0) + count;

          // For "this week", we need to check if any animals were added this week
          // Since we only track by month, we'll approximate by using this month's data
          // This is a limitation of the monthly aggregation approach
          thisWeek[species] = (thisWeek[species] || 0) + count;
        }
      }
    });

    // Separate outcomes for personal and center animals
    const personalOutcomes = {
      released: 0,
      transferred: 0,
      deceased: 0,
    };

    const centerOutcomes = {
      released: 0,
      transferred: 0,
      deceased: 0,
    };

    // 1. Query the userOutcomes collection (tracks deleted animals)
    try {
      const outcomesQuery = query(
        collection(db, "userOutcomes"),
        where("userId", "==", userId)
      );

      const outcomesSnapshot = await getDocs(outcomesQuery);

      outcomesSnapshot.forEach((docSnap: any) => {
        const data = docSnap.data();
        const isCenter = data.isCenter || false;

        const targetOutcomes = isCenter ? centerOutcomes : personalOutcomes;

        if (data.outcome === "released") targetOutcomes.released++;
        else if (data.outcome === "transferred") targetOutcomes.transferred++;
        else if (data.outcome === "deceased") targetOutcomes.deceased++;
      });
    } catch (outcomesError) {
      console.log("Could not query userOutcomes (collection may not exist yet)");
    }

    // 2. Query personal animals - check both active status and archived outcomeStatus
    const personalAnimalsQuery = query(
      collection(db, "animals"),
      where("userId", "==", userId)
    );

    const personalAnimalsSnapshot = await getDocs(personalAnimalsQuery);

    personalAnimalsSnapshot.forEach((docSnap: any) => {
      const data = docSnap.data();

      // Check outcomeStatus first (for archived animals), then fall back to status
      const statusToCheck = data.outcomeStatus || data.status;

      if (statusToCheck === "released") personalOutcomes.released++;
      else if (statusToCheck === "transferred") personalOutcomes.transferred++;
      else if (statusToCheck === "deceased") personalOutcomes.deceased++;
    });

    // 3. Query center animals where this user is the primary caretaker
    try {
      const centerAnimalsQuery = query(
        collection(db, "centerAnimals"),
        where("primaryCaretaker", "==", userId)
      );

      const centerAnimalsSnapshot = await getDocs(centerAnimalsQuery);

      centerAnimalsSnapshot.forEach((docSnap: any) => {
        const data = docSnap.data();

        // Check outcomeStatus first (for archived animals), then fall back to status
        const statusToCheck = data.outcomeStatus || data.status;

        if (statusToCheck === "released") centerOutcomes.released++;
        else if (statusToCheck === "transferred") centerOutcomes.transferred++;
        else if (statusToCheck === "deceased") centerOutcomes.deceased++;
      });
    } catch (centerError) {
      // Silently fail if user doesn't have access to center animals
      console.log("Could not query center animals (may not have access)");
    }

    // Combined outcomes for backward compatibility
    const outcomes = {
      released: personalOutcomes.released + centerOutcomes.released,
      transferred: personalOutcomes.transferred + centerOutcomes.transferred,
      deceased: personalOutcomes.deceased + centerOutcomes.deceased,
    };

    return {
      thisWeek,
      thisMonth,
      thisYear,
      lifetime,
      personalThisMonth,
      personalThisYear,
      personalLifetime,
      centerThisMonth,
      centerThisYear,
      centerLifetime,
      outcomes, // Combined totals
      personalOutcomes, // Personal animals only
      centerOutcomes, // Center animals only
    };
  } catch (error) {
    console.error("Error getting user care stats:", error);
    return {
      thisWeek: {},
      thisMonth: {},
      thisYear: {},
      lifetime: {},
      personalThisMonth: {},
      personalThisYear: {},
      personalLifetime: {},
      centerThisMonth: {},
      centerThisYear: {},
      centerLifetime: {},
      outcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
      personalOutcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
      centerOutcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
    };
  }
};
