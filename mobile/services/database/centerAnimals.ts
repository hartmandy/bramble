import {
  addDoc,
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
  CenterAnimal,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";
import {
  incrementUserAnimalStats,
  trackAnimalOutcome,
} from "./stats";
import {
  trackAnimalCareStart,
} from "./careStats";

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
    }

    // Track care statistics by species and month (ignore errors if permissions denied)
    if (animalData.species) {
      try {
        await trackAnimalCareStart(animalData.primaryCaretaker, animalData.species, true);
      } catch (careStatsError) {
        // Silently fail - care stats are optional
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
