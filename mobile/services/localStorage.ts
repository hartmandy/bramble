import AsyncStorage from "@react-native-async-storage/async-storage";
import { Animal, AnimalLog } from "../types/database";

// Keys for AsyncStorage
const ANIMALS_KEY = "animals";
const LOGS_KEY = "animalLogs";

// Local storage operations for animals
export const getAnimalsFromStorage = async (
  userId: string
): Promise<Animal[]> => {
  try {
    const animalsJson = await AsyncStorage.getItem(`${ANIMALS_KEY}_${userId}`);
    if (!animalsJson) return [];

    const animals = JSON.parse(animalsJson);
    // Convert date strings back to Date objects
    return animals.map((animal: any) => ({
      ...animal,
      createdAt: new Date(animal.createdAt),
      updatedAt: new Date(animal.updatedAt),
      scheduledDeletion: animal.scheduledDeletion
        ? new Date(animal.scheduledDeletion)
        : undefined,
    }));
  } catch (error) {
    console.error("Error getting animals from storage:", error);
    return [];
  }
};

export const saveAnimalsToStorage = async (
  userId: string,
  animals: Animal[]
): Promise<void> => {
  try {
    const animalsJson = JSON.stringify(animals);
    await AsyncStorage.setItem(`${ANIMALS_KEY}_${userId}`, animalsJson);
  } catch (error) {
    console.error("Error saving animals to storage:", error);
  }
};

export const addAnimalToStorage = async (
  userId: string,
  animal: Animal
): Promise<void> => {
  try {
    const existingAnimals = await getAnimalsFromStorage(userId);
    const updatedAnimals = [animal, ...existingAnimals];
    await saveAnimalsToStorage(userId, updatedAnimals);
  } catch (error) {
    console.error("Error adding animal to storage:", error);
    throw error;
  }
};

export const updateAnimalInStorage = async (
  userId: string,
  animalId: string,
  updates: Partial<Animal>
): Promise<void> => {
  try {
    const existingAnimals = await getAnimalsFromStorage(userId);
    const updatedAnimals = existingAnimals.map((animal) =>
      animal.id === animalId
        ? { ...animal, ...updates, updatedAt: new Date() }
        : animal
    );
    await saveAnimalsToStorage(userId, updatedAnimals);
  } catch (error) {
    console.error("Error updating animal in storage:", error);
    throw error;
  }
};

export const deleteAnimalFromStorage = async (
  userId: string,
  animalId: string
): Promise<void> => {
  try {
    const existingAnimals = await getAnimalsFromStorage(userId);
    const updatedAnimals = existingAnimals.filter(
      (animal) => animal.id !== animalId
    );
    await saveAnimalsToStorage(userId, updatedAnimals);
  } catch (error) {
    console.error("Error deleting animal from storage:", error);
    throw error;
  }
};

// Local storage operations for logs
export const getLogsFromStorage = async (
  animalId: string
): Promise<AnimalLog[]> => {
  try {
    const logsJson = await AsyncStorage.getItem(`${LOGS_KEY}_${animalId}`);
    if (!logsJson) return [];

    const logs = JSON.parse(logsJson);
    // Convert date strings back to Date objects
    return logs.map((log: any) => ({
      ...log,
      date: new Date(log.date),
      time: new Date(log.time),
      createdAt: new Date(log.createdAt),
    }));
  } catch (error) {
    console.error("Error getting logs from storage:", error);
    return [];
  }
};

export const saveLogsToStorage = async (
  animalId: string,
  logs: AnimalLog[]
): Promise<void> => {
  try {
    const logsJson = JSON.stringify(logs);
    await AsyncStorage.setItem(`${LOGS_KEY}_${animalId}`, logsJson);
  } catch (error) {
    console.error("Error saving logs to storage:", error);
  }
};

export const addLogToStorage = async (
  animalId: string,
  log: AnimalLog
): Promise<void> => {
  try {
    const existingLogs = await getLogsFromStorage(animalId);
    const updatedLogs = [log, ...existingLogs].sort((a, b) => {
      // Sort by date desc, then time desc
      const dateCompare = b.date.getTime() - a.date.getTime();
      if (dateCompare !== 0) return dateCompare;
      return b.time.getTime() - a.time.getTime();
    });
    await saveLogsToStorage(animalId, updatedLogs);
  } catch (error) {
    console.error("Error adding log to storage:", error);
    throw error;
  }
};

// Generate unique IDs for offline mode
export const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Check if we're in offline mode
export const isOfflineMode = async (): Promise<boolean> => {
  const offlineMode = await AsyncStorage.getItem("offline_mode");
  return offlineMode === "true";
};

export const setOfflineMode = async (offline: boolean): Promise<void> => {
  await AsyncStorage.setItem("offline_mode", offline ? "true" : "false");
};

export const clearOfflineMode = async (): Promise<void> => {
  await AsyncStorage.removeItem("offline_mode");
};
