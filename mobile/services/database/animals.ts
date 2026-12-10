import {
  addDoc,
  authInstance,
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
  Animal,
} from "../../types/database";
import {
  addAnimalToStorage,
  generateId,
  getAnimalsFromStorage,
  setOfflineMode,
} from "../localStorage";
import {
  convertTimestamp,
  shouldUseOfflineFallback,
} from "./shared";
import {
  incrementUserAnimalStats,
  trackAnimalOutcome,
} from "./stats";
import {
  trackAnimalCareStart,
} from "./careStats";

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
      }

      // Track care statistics by species and month (ignore errors if permissions denied)
      if (animalData.species) {
        try {
          await trackAnimalCareStart(animalData.userId, animalData.species, false);
        } catch (careStatsError) {
          // Silently fail - care stats are optional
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

    // If the animal has an outcome status (released, transferred, deceased), track it
    if (
      animalData?.status === "released" ||
      animalData?.status === "transferred" ||
      animalData?.status === "deceased"
    ) {
      // Track the outcome before deletion
      await trackAnimalOutcome(
        animalData?.userId || "",
        animalData.status as "released" | "transferred" | "deceased",
        animalData?.species || "unknown",
        false // Personal animal
      );
    }
  }

  // Now delete the animal
  await deleteDoc(docRef);
};
