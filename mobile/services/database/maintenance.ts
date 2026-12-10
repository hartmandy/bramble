import {
  collection,
  db,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  deleteAnimal,
} from "./animals";
import {
  deleteCenterAnimal,
} from "./centerAnimals";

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


    return deletedCount;
  } catch (error) {
    console.error("Error during scheduled cleanup:", error);
    return 0;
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
