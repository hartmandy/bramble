import {
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  Animal,
  CenterAnimal,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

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
