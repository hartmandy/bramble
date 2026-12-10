import { storage } from "../firebase.config";

const storageInstance = storage();

export const uploadImage = async (
  uri: string,
  path: string
): Promise<string> => {
  try {
    const storageRef = storageInstance.ref(path);

    const uploadPromise = storageRef.putFile(uri);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Upload timeout after 30 seconds")),
        30000
      )
    );

    const result = await Promise.race([uploadPromise, timeoutPromise]);

    if (result && typeof result === "object") {
      const downloadURL = await storageRef.getDownloadURL();
      return downloadURL;
    }

    throw new Error("Upload did not complete successfully.");
  } catch (error) {
    console.error("Error uploading image:", error);
    throw error;
  }
};

export const deleteImage = async (path: string): Promise<void> => {
  try {
    const storageRef = storageInstance.ref(path);
    await storageRef.delete();
  } catch (error) {
    console.error("Error deleting image:", error);
    throw error;
  }
};

export const generatePersonalAnimalPath = (
  userId: string,
  filename?: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `users/${userId}/animals/${timestamp}_${randomId}.${extension}`;
};

// Generate path for center animal photos
export const generateCenterAnimalPath = (
  centerId: string,
  filename?: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `centers/${centerId}/animals/${timestamp}_${randomId}.${extension}`;
};

// Generate path for foster post images (public)
export const generateFosterPostPath = (filename?: string): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `public/foster-animals/${timestamp}_${randomId}.${extension}`;
};

// Generate path for chat images
export const generateChatImagePath = (
  centerId: string,
  filename?: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `centers/${centerId}/chat/${timestamp}_${randomId}.${extension}`;
};

// Generate path for center documents
export const generateCenterDocumentPath = (
  centerId: string,
  filename: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename.split(".").pop();
  const cleanName = filename.replace(/[^a-zA-Z0-9.-]/g, "_");

  return `centers/${centerId}/documents/${timestamp}_${randomId}_${cleanName}`;
};

// Upload document (supports both images and PDFs)
export const uploadDocument = async (
  uri: string,
  path: string
): Promise<string> => {
  try {
    const storageRef = storageInstance.ref(path);

    const uploadPromise = storageRef.putFile(uri);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Document upload timeout after 60 seconds")),
        60000
      )
    );

    await Promise.race([uploadPromise, timeoutPromise]);

    const downloadURL = await storageRef.getDownloadURL();
    return downloadURL;
  } catch (error) {
    console.error("Error uploading document:", error);
    throw error;
  }
};

export const generateImagePath = (
  userId: string,
  type: "animals" | "logs",
  filename?: string
): string => {
  return generatePersonalAnimalPath(userId, filename);
};

// Generate path for personal animal log observation photos
export const generatePersonalAnimalLogPhotoPath = (
  userId: string,
  animalId: string,
  filename?: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `users/${userId}/animals/${animalId}/logs/${timestamp}_${randomId}.${extension}`;
};

// Generate path for center animal log observation photos
export const generateCenterAnimalLogPhotoPath = (
  centerId: string,
  animalId: string,
  filename?: string
): string => {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2);
  const extension = filename ? filename.split(".").pop() : "jpg";

  return `centers/${centerId}/animals/${animalId}/logs/${timestamp}_${randomId}.${extension}`;
};
