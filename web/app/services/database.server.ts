import { adminDb } from "../config/firebase.server";
import { FieldValue } from "firebase-admin/firestore";
import type { Animal, AnimalLog, CenterAnimal, CenterAnimalLog, CenterDocument, ChatMessage, FosterComment, FosterPost, ScheduleEvent, User } from "../types/database";

// Helper to convert Firestore Timestamps to Dates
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
export const createUser = async (
  userId: string,
  userData: Omit<User, "id" | "createdAt">
): Promise<void> => {
  await adminDb.collection("users").doc(userId).set({
    ...userData,
    createdAt: new Date(),
  });
};

export const getUser = async (userId: string): Promise<User | null> => {
  const docSnap = await adminDb.collection("users").doc(userId).get();

  if (docSnap.exists) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as User;
  }
  return null;
};

export const updateUser = async (
  userId: string,
  userData: Partial<User>
): Promise<void> => {
  await adminDb.collection("users").doc(userId).update(userData);
};

// Animal operations
export const getAnimals = async (userId: string): Promise<Animal[]> => {
  const snapshot = await adminDb
    .collection("animals")
    .where("userId", "==", userId)
    .get();

  const allAnimals = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as Animal
  );

  // Filter out archived animals
  const animals = allAnimals.filter((animal) => animal.status !== "archived");

  animals.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

export const createAnimal = async (
  animalData: Omit<Animal, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
  const now = new Date();
  const docRef = await adminDb.collection("animals").add({
    ...animalData,
    createdAt: now,
    updatedAt: now,
  });

  // Increment user stats and track species
  if (animalData.userId) {
    try {
      await incrementUserAnimalStats(animalData.userId, true);

      // Track by species (personal animal)
      if (animalData.species) {
        await trackAnimalCareStart(animalData.userId, animalData.species, false);
      }
    } catch (statsError) {
      console.error("Could not update stats:", statsError);
      // Don't fail the animal creation if stats fail
    }
  }

  return docRef.id;
};

export const updateAnimal = async (
  animalId: string,
  animalData: Partial<Animal>
): Promise<void> => {
  await adminDb
    .collection("animals")
    .doc(animalId)
    .update({
      ...animalData,
    });
};

// Animal Log operations
export const getAnimalLogs = async (
  animalId: string,
  userId: string
): Promise<AnimalLog[]> => {
  const snapshot = await adminDb
    .collection("animalLogs")
    .where("animalId", "==", animalId)
    .where("userId", "==", userId)
    .get();

  const logs = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as AnimalLog
  );

  // Sort by date descending, then time descending
  logs.sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date : new Date(a.date);
    const dateB = b.date instanceof Date ? b.date : new Date(b.date);
    const dateCompare = dateB.getTime() - dateA.getTime();
    if (dateCompare !== 0) return dateCompare;

    const timeA = a.time instanceof Date ? a.time : new Date(a.time);
    const timeB = b.time instanceof Date ? b.time : new Date(b.time);
    return timeB.getTime() - timeA.getTime();
  });

  return logs;
};

export const createAnimalLog = async (
  logData: Omit<AnimalLog, "id" | "createdAt">
): Promise<string> => {
  const cleanedData = Object.fromEntries(
    Object.entries(logData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await adminDb.collection("animalLogs").add({
    ...cleanedData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const updateAnimalLog = async (
  logId: string,
  updates: Partial<Omit<AnimalLog, "id" | "createdAt">>
): Promise<void> => {
  await adminDb.collection("animalLogs").doc(logId).update(updates);
};

export const deleteAnimal = async (animalId: string): Promise<void> => {
  await adminDb.collection("animals").doc(animalId).delete();
};

// Archive a personal animal
export const archiveAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
): Promise<void> => {
  await adminDb.collection("animals").doc(animalId).update({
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
  const snapshot = await adminDb
    .collection("animals")
    .where("userId", "==", userId)
    .where("status", "==", "archived")
    .get();

  const animals = snapshot.docs.map(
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
export const getCenterAnimals = async (centerId: string): Promise<CenterAnimal[]> => {
  const snapshot = await adminDb
    .collection("centerAnimals")
    .where("centerId", "==", centerId)
    .get();

  const allAnimals = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterAnimal
  );

  // Filter out archived animals
  const animals = allAnimals.filter((animal) => animal.status !== "archived");

  animals.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return animals;
};

export const createCenterAnimal = async (
  animalData: Omit<CenterAnimal, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
  const now = new Date();
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await adminDb.collection("centerAnimals").add({
    ...cleanedData,
    createdAt: now,
    updatedAt: now,
  });

  // Increment user stats and track species
  if (animalData.primaryCaretaker) {
    try {
      await incrementUserAnimalStats(animalData.primaryCaretaker, false);

      // Track by species (center animal)
      if (animalData.species) {
        await trackAnimalCareStart(animalData.primaryCaretaker, animalData.species, true);
      }
    } catch (statsError) {
      console.error("Could not update stats:", statsError);
      // Don't fail the animal creation if stats fail
    }
  }

  return docRef.id;
};

export const updateCenterAnimal = async (
  animalId: string,
  animalData: Partial<CenterAnimal>
): Promise<void> => {
  const cleanedData = Object.fromEntries(
    Object.entries(animalData).filter(([_, value]) => value !== undefined)
  );

  await adminDb
    .collection("centerAnimals")
    .doc(animalId)
    .update({
      ...cleanedData,
    });
};

// Center Animal Log operations
export const getCenterAnimalLogs = async (
  centerAnimalId: string
): Promise<CenterAnimalLog[]> => {
  const snapshot = await adminDb
    .collection("centerAnimalLogs")
    .where("centerAnimalId", "==", centerAnimalId)
    .get();

  const logs = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterAnimalLog
  );

  // Sort by date descending, then time descending
  logs.sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date : new Date(a.date);
    const dateB = b.date instanceof Date ? b.date : new Date(b.date);
    const dateCompare = dateB.getTime() - dateA.getTime();
    if (dateCompare !== 0) return dateCompare;

    const timeA = a.time instanceof Date ? a.time : new Date(a.time);
    const timeB = b.time instanceof Date ? b.time : new Date(b.time);
    return timeB.getTime() - timeA.getTime();
  });

  return logs;
};

export const createCenterAnimalLog = async (
  logData: Omit<CenterAnimalLog, "id" | "createdAt">
): Promise<string> => {
  const cleanedData = Object.fromEntries(
    Object.entries(logData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await adminDb.collection("centerAnimalLogs").add({
    ...cleanedData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const updateCenterAnimalLog = async (
  logId: string,
  updates: Partial<Omit<CenterAnimalLog, "id" | "createdAt">>
): Promise<void> => {
  await adminDb.collection("centerAnimalLogs").doc(logId).update(updates);
};

export const deleteCenterAnimal = async (animalId: string): Promise<void> => {
  await adminDb.collection("centerAnimals").doc(animalId).delete();
};

// Archive a center animal
export const archiveCenterAnimal = async (
  animalId: string,
  userId: string,
  keepPhotos: boolean = true
): Promise<void> => {
  await adminDb.collection("centerAnimals").doc(animalId).update({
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
  const snapshot = await adminDb
    .collection("centerAnimals")
    .where("centerId", "==", centerId)
    .where("status", "==", "archived")
    .get();

  const animals = snapshot.docs.map(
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

// User Stats operations
export const getUserStats = async (userId: string) => {
  const docSnap = await adminDb.collection("userStats").doc(userId).get();

  if (!docSnap.exists) {
    const initialStats = {
      userId: userId,
      lifetimeAnimalsHelped: 0,
      lifetimePersonalAnimals: 0,
      lifetimeCenterAnimals: 0,
      lastUpdated: new Date(),
    };

    await adminDb.collection("userStats").doc(userId).set(initialStats);
    return convertTimestamp({ id: userId, ...initialStats });
  }

  return convertTimestamp({ id: docSnap.id, ...docSnap.data() });
};

const incrementUserAnimalStats = async (userId: string, isPersonalAnimal: boolean) => {
  try {
    await getUserStats(userId);

    const updates: any = {
      lifetimeAnimalsHelped: FieldValue.increment(1),
      lastUpdated: new Date(),
    };

    if (isPersonalAnimal) {
      updates.lifetimePersonalAnimals = FieldValue.increment(1);
    } else {
      updates.lifetimeCenterAnimals = FieldValue.increment(1);
    }

    await adminDb.collection("userStats").doc(userId).update(updates);
  } catch (error) {
    console.error("Error incrementing user stats:", error);
  }
};

// Track animal care by species and month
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
    const statsRef = adminDb.collection("userCareStats").doc(docId);

    const docSnap = await statsRef.get();

    if (!docSnap.exists) {
      await statsRef.set({
        userId,
        species: species.toLowerCase(),
        year,
        month,
        count: 1,
        isCenter,
        lastUpdated: new Date(),
      });
    } else {
      await statsRef.update({
        count: FieldValue.increment(1),
        lastUpdated: new Date(),
      });
    }
  } catch (error) {
    console.error("Error tracking animal care start:", error);
    // Don't throw - we don't want to block animal creation if stats tracking fails
  }
};

// Get aggregated care statistics
export const getUserCareStats = async (
  userId: string
): Promise<{
  personal: {
    thisMonth: { [species: string]: number };
    thisYear: { [species: string]: number };
    lifetime: { [species: string]: number };
    outcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
  };
  center: {
    thisMonth: { [species: string]: number };
    thisYear: { [species: string]: number };
    lifetime: { [species: string]: number };
    outcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
  };
}> => {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Query all stats for this user
    const statsSnapshot = await adminDb
      .collection("userCareStats")
      .where("userId", "==", userId)
      .get();

    const personalThisMonth: { [species: string]: number } = {};
    const personalThisYear: { [species: string]: number } = {};
    const personalLifetime: { [species: string]: number } = {};

    const centerThisMonth: { [species: string]: number } = {};
    const centerThisYear: { [species: string]: number } = {};
    const centerLifetime: { [species: string]: number } = {};

    statsSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const species = data.species;
      const count = data.count || 0;
      const year = data.year;
      const month = data.month;
      const isCenter = data.isCenter || false;

      if (isCenter) {
        // Center animal stats
        centerLifetime[species] = (centerLifetime[species] || 0) + count;
        if (year === currentYear) {
          centerThisYear[species] = (centerThisYear[species] || 0) + count;
          if (month === currentMonth) {
            centerThisMonth[species] = (centerThisMonth[species] || 0) + count;
          }
        }
      } else {
        // Personal animal stats
        personalLifetime[species] = (personalLifetime[species] || 0) + count;
        if (year === currentYear) {
          personalThisYear[species] = (personalThisYear[species] || 0) + count;
          if (month === currentMonth) {
            personalThisMonth[species] = (personalThisMonth[species] || 0) + count;
          }
        }
      }
    });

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

    // 1. Query userOutcomes collection (deleted animals)
    try {
      const userOutcomesSnapshot = await adminDb
        .collection("userOutcomes")
        .where("userId", "==", userId)
        .get();

      userOutcomesSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const isCenter = data.isCenter || false;
        const targetOutcomes = isCenter ? centerOutcomes : personalOutcomes;

        if (data.outcome === "released") targetOutcomes.released++;
        else if (data.outcome === "transferred") targetOutcomes.transferred++;
        else if (data.outcome === "deceased") targetOutcomes.deceased++;
      });
    } catch {
      // Missing collections or restricted access just mean nothing to count.
    }

    // 2. Query personal animals (not deleted) - check outcomeStatus or status
    const personalAnimalsSnapshot = await adminDb
      .collection("animals")
      .where("userId", "==", userId)
      .get();

    personalAnimalsSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      // Check outcomeStatus first (for archived animals), then fall back to status
      const statusToCheck = data.outcomeStatus || data.status;

      if (statusToCheck === "released") personalOutcomes.released++;
      else if (statusToCheck === "transferred") personalOutcomes.transferred++;
      else if (statusToCheck === "deceased") personalOutcomes.deceased++;
    });

    // 3. Query center animals where user is primary caretaker - check outcomeStatus or status
    try {
      const centerAnimalsSnapshot = await adminDb
        .collection("centerAnimals")
        .where("primaryCaretaker", "==", userId)
        .get();

      centerAnimalsSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Check outcomeStatus first (for archived animals), then fall back to status
        const statusToCheck = data.outcomeStatus || data.status;

        if (statusToCheck === "released") centerOutcomes.released++;
        else if (statusToCheck === "transferred") centerOutcomes.transferred++;
        else if (statusToCheck === "deceased") centerOutcomes.deceased++;
      });
    } catch {
      // Missing collections or restricted access just mean nothing to count.
    }

    return {
      personal: {
        thisMonth: personalThisMonth,
        thisYear: personalThisYear,
        lifetime: personalLifetime,
        outcomes: personalOutcomes,
      },
      center: {
        thisMonth: centerThisMonth,
        thisYear: centerThisYear,
        lifetime: centerLifetime,
        outcomes: centerOutcomes,
      },
    };
  } catch (error) {
    console.error("Error getting user care stats:", error);
    return {
      personal: {
        thisMonth: {},
        thisYear: {},
        lifetime: {},
        outcomes: {
          released: 0,
          transferred: 0,
          deceased: 0,
        },
      },
      center: {
        thisMonth: {},
        thisYear: {},
        lifetime: {},
        outcomes: {
          released: 0,
          transferred: 0,
          deceased: 0,
        },
      },
    };
  }
};

// Schedule Event operations
export const getScheduleEvents = async (userId: string): Promise<ScheduleEvent[]> => {
  const snapshot = await adminDb
    .collection("scheduleEvents")
    .where("userId", "==", userId)
    .get();

  const events = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as ScheduleEvent
  );

  // Sort by date ascending, then time ascending
  events.sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date : new Date(a.date);
    const dateB = b.date instanceof Date ? b.date : new Date(b.date);
    const dateCompare = dateA.getTime() - dateB.getTime();
    if (dateCompare !== 0) return dateCompare;

    const timeA = a.time instanceof Date ? a.time : new Date(a.time);
    const timeB = b.time instanceof Date ? b.time : new Date(b.time);
    return timeA.getTime() - timeB.getTime();
  });

  return events;
};

export const createScheduleEvent = async (
  eventData: Omit<ScheduleEvent, "id" | "createdAt">
): Promise<string> => {
  const cleanedData = Object.fromEntries(
    Object.entries(eventData).filter(([_, value]) => value !== undefined)
  );

  const docRef = await adminDb.collection("scheduleEvents").add({
    ...cleanedData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const updateScheduleEvent = async (
  eventId: string,
  eventData: Partial<ScheduleEvent>
): Promise<void> => {
  const cleanedData = Object.fromEntries(
    Object.entries(eventData).filter(([_, value]) => value !== undefined)
  );

  await adminDb
    .collection("scheduleEvents")
    .doc(eventId)
    .update(cleanedData);
};

export const deleteScheduleEvent = async (eventId: string): Promise<void> => {
  await adminDb.collection("scheduleEvents").doc(eventId).delete();
};

// Center Document operations
export const getCenterDocuments = async (centerId: string): Promise<CenterDocument[]> => {
  const snapshot = await adminDb
    .collection("centerDocuments")
    .where("centerId", "==", centerId)
    .get();

  const documents = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as CenterDocument
  );

  // Sort by createdAt descending
  documents.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return documents;
};

export const createCenterDocument = async (
  documentData: Omit<CenterDocument, "id" | "createdAt">
): Promise<string> => {
  const docRef = await adminDb.collection("centerDocuments").add({
    ...documentData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const deleteCenterDocument = async (documentId: string): Promise<void> => {
  await adminDb.collection("centerDocuments").doc(documentId).delete();
};

// Foster Post operations
export const createFosterPost = async (
  postData: Omit<FosterPost, "id" | "createdAt">
): Promise<string> => {
  const docRef = await adminDb.collection("fosterPosts").add({
    ...postData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getFosterPosts = async (centerId: string): Promise<FosterPost[]> => {
  const snapshot = await adminDb
    .collection("fosterPosts")
    .where("centerId", "==", centerId)
    .get();

  const posts = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );

  posts.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return posts;
};

export const getFosterPostsForMultipleCenters = async (centerIds: string[]): Promise<FosterPost[]> => {
  if (centerIds.length === 0) return [];

  // Firestore 'in' queries are limited to 10 items
  const chunks = [];
  for (let i = 0; i < centerIds.length; i += 10) {
    chunks.push(centerIds.slice(i, i + 10));
  }

  const allPosts: FosterPost[] = [];

  for (const chunk of chunks) {
    const snapshot = await adminDb
      .collection("fosterPosts")
      .where("centerId", "in", chunk)
      .get();

    const posts = snapshot.docs.map(
      (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
    );
    allPosts.push(...posts);
  }

  allPosts.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return allPosts;
};

export const getAllFosterPosts = async (): Promise<FosterPost[]> => {
  const snapshot = await adminDb.collection("fosterPosts").get();

  const posts = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );

  posts.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return posts;
};

export const updateFosterPostStatus = async (
  postId: string,
  status: "calling" | "transporting" | "done",
  userId: string,
  userName: string
): Promise<void> => {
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

  await adminDb.collection("fosterPosts").doc(postId).update(updateData);
};

export const getFosterPost = async (postId: string): Promise<FosterPost | null> => {
  const docSnap = await adminDb.collection("fosterPosts").doc(postId).get();

  if (docSnap.exists) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as FosterPost;
  }
  return null;
};

export const deleteFosterPost = async (postId: string): Promise<void> => {
  await adminDb.collection("fosterPosts").doc(postId).delete();
};

export const deleteExpiredFosterPosts = async (): Promise<number> => {
  const now = new Date();
  const snapshot = await adminDb
    .collection("fosterPosts")
    .where("scheduledDeletion", "<=", now)
    .get();

  let deletedCount = 0;
  const batch = adminDb.batch();

  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
    deletedCount++;
  });

  if (deletedCount > 0) {
    await batch.commit();
  }

  return deletedCount;
};

// One-time fix: Update existing completed posts to have 48-hour deletion from statusUpdatedAt
export const fixExistingCompletedPostDeletionDates = async (): Promise<number> => {
  const snapshot = await adminDb
    .collection("fosterPosts")
    .where("status", "==", "done")
    .get();

  let updatedCount = 0;
  const batch = adminDb.batch();

  snapshot.docs.forEach((doc) => {
    const data = doc.data();

    // Calculate new deletion date: 48 hours (2 days) from when it was marked complete
    const statusUpdatedAt = data.statusUpdatedAt?.toDate?.() || new Date(data.statusUpdatedAt || Date.now());
    const newDeletionDate = new Date(statusUpdatedAt);
    newDeletionDate.setDate(newDeletionDate.getDate() + 2);

    batch.update(doc.ref, { scheduledDeletion: newDeletionDate });
    updatedCount++;
  });

  if (updatedCount > 0) {
    await batch.commit();
  }

  return updatedCount;
};

// Foster Comment operations
export const getFosterComments = async (postId: string): Promise<FosterComment[]> => {
  const snapshot = await adminDb
    .collection("fosterComments")
    .where("postId", "==", postId)
    .get();

  const comments = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterComment
  );

  // Sort by createdAt ascending
  comments.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateA.getTime() - dateB.getTime();
  });

  return comments;
};

export const createFosterComment = async (
  commentData: Omit<FosterComment, "id" | "createdAt">
): Promise<string> => {
  const docRef = await adminDb.collection("fosterComments").add({
    ...commentData,
    createdAt: new Date(),
  });

  return docRef.id;
};

export const deleteFosterComment = async (commentId: string): Promise<void> => {
  await adminDb.collection("fosterComments").doc(commentId).delete();
};

// Admin operations
export const getCenterUsers = async (centerId: string): Promise<User[]> => {
  const snapshot = await adminDb
    .collection("users")
    .where("centerId", "==", centerId)
    .get();

  const users = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as User
  );

  // Sort by role then name
  users.sort((a, b) => {
    const roleOrder: Record<string, number> = { admin: 0, rehabber: 1, volunteer: 2 };
    const aRole = roleOrder[a.role || "volunteer"] ?? 2;
    const bRole = roleOrder[b.role || "volunteer"] ?? 2;

    if (aRole !== bRole) return aRole - bRole;
    return (a.name || "").localeCompare(b.name || "");
  });

  return users;
};

interface Invitation {
  id: string;
  centerId: string;
  centerName: string;
  role: "rehabber" | "volunteer";
  email?: string;
  code: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
}

export const getInvitations = async (centerId: string): Promise<Invitation[]> => {
  const snapshot = await adminDb
    .collection("invitations")
    .where("centerId", "==", centerId)
    .get();

  const invitations = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as Invitation
  );

  // Sort by createdAt descending
  invitations.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return invitations;
};

export const createInvitation = async (
  centerId: string,
  centerName: string,
  role: "rehabber" | "volunteer",
  createdBy: string,
  email?: string
): Promise<string> => {
  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const docRef = await adminDb.collection("invitations").add({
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

export const getInvitationByCode = async (code: string): Promise<Invitation | null> => {
  const snapshot = await adminDb
    .collection("invitations")
    .where("code", "==", code.toUpperCase())
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];
  return convertTimestamp({ id: doc.id, ...doc.data() }) as Invitation;
};

/**
 * Creates a new user's profile and joins them to the center their invitation is for.
 *
 * Everything that grants access (center, role) comes from the invitation as stored
 * in Firestore, never from the request, and the code is re-checked inside a
 * transaction so it can only be used once.
 */
export const redeemInvitationForNewUser = async (
  code: string,
  uid: string,
  authEmail: string | null,
  profile: { name: string; email: string; phoneNumber: string },
): Promise<{ centerId: string; centerName: string; role: string }> => {
  const found = await adminDb
    .collection("invitations")
    .where("code", "==", code.trim().toUpperCase())
    .limit(1)
    .get();
  if (found.empty) throw new Error("The invitation code you entered is not valid");
  const inviteRef = found.docs[0].ref;
  const userRef = adminDb.collection("users").doc(uid);

  return adminDb.runTransaction(async (tx) => {
    const [inviteSnap, userSnap] = await Promise.all([tx.get(inviteRef), tx.get(userRef)]);
    const invitation = inviteSnap.data();
    if (!invitation) throw new Error("The invitation code you entered is not valid");
    if (invitation.used) throw new Error("This invitation code has already been used");
    const expiresAt: Date | null = invitation.expiresAt?.toDate?.() ?? invitation.expiresAt ?? null;
    if (expiresAt && expiresAt < new Date()) throw new Error("This invitation code has expired");
    const invited = (invitation.email ?? "").trim().toLowerCase();
    if (invited && invited !== (authEmail ?? "").trim().toLowerCase()) {
      throw new Error("This invitation was sent to a different email address");
    }
    if (userSnap.exists) throw new Error("An account with this email already exists.");

    tx.set(userRef, {
      ...profile,
      title: [],
      role: invitation.role,
      subscriptionType: "center",
      subscriptionStatus: "active", // Covered by the center's subscription
      isPrimaryAccount: false,
      centerId: invitation.centerId,
      centerName: invitation.centerName,
      isAdmin: false,
      notificationSettings: { email: true, push: true, sms: false },
      createdAt: new Date(),
    });
    tx.update(inviteRef, { used: true, usedBy: uid, usedAt: new Date() });

    return { centerId: invitation.centerId, centerName: invitation.centerName, role: invitation.role };
  });
};

export const deleteInvitation = async (invitationId: string): Promise<void> => {
  await adminDb.collection("invitations").doc(invitationId).delete();
};

export const cleanupExpiredInvitations = async (): Promise<void> => {
  const now = new Date();

  // Only cleanup foster board invitations (team invitations cleanup requires index)
  const fosterInvitationsSnapshot = await adminDb
    .collection("fosterBoardInvitations")
    .where("expiresAt", "<", now)
    .where("used", "==", false)
    .get();

  const fosterDeletePromises = fosterInvitationsSnapshot.docs.map((doc) =>
    doc.ref.delete()
  );

  await Promise.all(fosterDeletePromises);
};

// Foster Board Invitation operations
interface FosterBoardInvitation {
  id: string;
  centerId: string;
  centerName: string;
  invitedEmail?: string;
  type: string;
  code: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedBy?: string;
  usedAt?: Date;
}

export const getFosterBoardInvitations = async (centerId: string): Promise<FosterBoardInvitation[]> => {
  const snapshot = await adminDb
    .collection("fosterBoardInvitations")
    .where("centerId", "==", centerId)
    .get();

  const invitations = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterBoardInvitation
  );

  // Sort by createdAt descending
  invitations.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
    const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  return invitations;
};

export const createFosterBoardInvitation = async (
  centerId: string,
  centerName: string,
  createdBy: string,
  invitedEmail?: string
): Promise<string> => {
  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

  const docRef = await adminDb.collection("fosterBoardInvitations").add({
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

export const deleteFosterBoardInvitation = async (invitationId: string): Promise<void> => {
  await adminDb.collection("fosterBoardInvitations").doc(invitationId).delete();
};

export const getUserAnimalCounts = async (userId: string): Promise<{ personal: number; center: number }> => {
  const [personalSnapshot, centerSnapshot] = await Promise.all([
    adminDb.collection("animals").where("userId", "==", userId).get(),
    adminDb.collection("centerAnimals").where("primaryCaretaker", "==", userId).get(),
  ]);

  return {
    personal: personalSnapshot.size,
    center: centerSnapshot.size,
  };
};

// Chat operations
export const getChatMessages = async (centerId: string, messageLimit: number = 100): Promise<ChatMessage[]> => {
  const snapshot = await adminDb
    .collection("chatMessages")
    .where("centerId", "==", centerId)
    .orderBy("createdAt", "desc")
    .limit(messageLimit)
    .get();

  return snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as ChatMessage
  );
};

export const createChatMessage = async (
  messageData: Omit<ChatMessage, "id" | "createdAt">
): Promise<string> => {
  const docRef = await adminDb.collection("chatMessages").add({
    ...messageData,
    createdAt: FieldValue.serverTimestamp(),
  });

  return docRef.id;
};

export const getCenterMembers = async (centerId: string): Promise<User[]> => {
  const snapshot = await adminDb
    .collection("users")
    .where("centerId", "==", centerId)
    .get();

  const users = snapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as User
  );

  // Sort by name
  users.sort((a, b) => a.name.localeCompare(b.name));

  return users;
};
