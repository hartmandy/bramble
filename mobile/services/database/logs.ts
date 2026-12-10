import {
  addDoc,
  authInstance,
  collection,
  db,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  AnimalLog,
  CenterAnimalLog,
} from "../../types/database";
import {
  addLogToStorage,
  generateId,
  getLogsFromStorage,
} from "../localStorage";
import {
  convertTimestamp,
  shouldUseOfflineFallback,
} from "./shared";
import {
  getUser,
} from "./users";
import {
  getAnimal,
} from "./animals";
import {
  getCenterAnimal,
} from "./centerAnimals";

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
        const { createMentionNotifications } = await import("../notifications");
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
      const { createMentionNotifications } = await import("../notifications");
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
