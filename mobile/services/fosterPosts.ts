import { db, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, query, where, orderBy } from "../firebase.config";
import { FosterComment, FosterPost } from "../types/database";
import { uploadImage, generateFosterPostPath } from "./storage";

// Helper function to convert Firestore data
const convertTimestamp = (data: any) => {
  const converted = { ...data };
  Object.keys(converted).forEach((key) => {
    if (converted[key] && typeof converted[key].toDate === 'function') {
      converted[key] = converted[key].toDate();
    }
  });
  return converted;
};

// Foster Posts CRUD
export const createFosterPost = async (
  postData: Omit<FosterPost, "id" | "createdAt">
): Promise<string> => {
  const docRef = await addDoc(collection(db, "fosterPosts"), {
    ...postData,
    createdAt: new Date(),
  });

  // Create notifications for all center members who have foster notifications enabled
  try {
    // Get all users from this center who have foster notifications enabled
    const usersQuery = query(
      collection(db, "users"),
      where("centerId", "==", postData.centerId)
    );
    const usersSnapshot = await getDocs(usersQuery);

    const notificationPromises = [];

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();

      // Skip the post creator and check notification preferences
      if (
        userDoc.id === postData.userId ||
        userData.notificationSettings?.fosterPosts === false
      ) {
        continue;
      }

      const notificationId = doc(collection(db, "notifications")).id;

      const notificationData: any = {
        id: notificationId,
        userId: userDoc.id,
        type: "new_foster_post",
        sourceId: docRef.id,
        sourceType: "fosterPost",
        message: `New foster animal posted: ${postData.animalName}`,
        createdBy: postData.userId,
        createdByName: postData.reporterName,
        read: false,
        createdAt: new Date(),
      };

      // Only add optional fields if they have values
      if (postData.centerId) notificationData.centerId = postData.centerId;
      if (docRef.id) notificationData.fosterPostId = docRef.id;

      // Try to create notification individually to avoid batch failures
      notificationPromises.push(
        setDoc(doc(db, "notifications", notificationId), notificationData)
      );
    }

    // Wait for all notifications to complete (successful or not)
    await Promise.allSettled(notificationPromises);
  } catch (error) {
    console.error("Error creating foster post notifications:", error);
    // Don't throw - notifications failing shouldn't prevent post creation
  }

  return docRef.id;
};

export const getFosterPosts = async (
  centerId: string
): Promise<FosterPost[]> => {
  const q = query(
    collection(db, "fosterPosts"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc")
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );
};

// Get foster posts for multiple centers (for individual rehabbers with access to multiple centers)
export const getFosterPostsForMultipleCenters = async (
  centerIds: string[]
): Promise<FosterPost[]> => {
  if (centerIds.length === 0) {
    return [];
  }

  const q = query(
    collection(db, "fosterPosts"),
    where("centerId", "in", centerIds),
    orderBy("createdAt", "desc")
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );
};

// Get all foster posts (for transport volunteers who need to see all posts)
export const getAllFosterPosts = async (): Promise<FosterPost[]> => {
  const q = query(
    collection(db, "fosterPosts"),
    orderBy("createdAt", "desc")
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterPost
  );
};

export const getFosterPost = async (
  postId: string
): Promise<FosterPost | null> => {
  try {
    const docRef = doc(db, "fosterPosts", postId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return convertTimestamp({
      id: docSnap.id,
      ...docSnap.data(),
    }) as FosterPost;
  } catch (error) {
    console.error("Error getting foster post:", error);
    // If direct access fails, try querying with postId
    // This works around permission issues with single document reads
    const q = query(
      collection(db, "fosterPosts"),
      where("__name__", "==", postId)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const docSnap = querySnapshot.docs[0];
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as FosterPost;
  }
};

export const updateFosterPost = async (
  postId: string,
  updates: Partial<FosterPost>
): Promise<void> => {
  const docRef = doc(db, "fosterPosts", postId);
  await updateDoc(docRef, updates);
};

export const deleteFosterPost = async (postId: string): Promise<void> => {
  const docRef = doc(db, "fosterPosts", postId);
  await deleteDoc(docRef);
};

// Foster Comments CRUD
export const createFosterComment = async (
  postId: string,
  centerId: string,
  userId: string,
  userName: string,
  text: string,
  imageFile?: { uri: string; name: string; type: string }
): Promise<string> => {
  let imageUrl: string | undefined;

  // Upload image if provided
  if (imageFile) {
    const imagePath = `public/foster-comments/${postId}/${userId}/${Date.now()}_${imageFile.name}`;
    imageUrl = await uploadImage(imageFile.uri, imagePath);
  }

  // Parse mentions from text
  const { parseMentions, findUsersByNames } = await import("./notifications");
  const mentionedNames = parseMentions(text);
  let mentions: string[] = [];

  if (mentionedNames.length > 0) {
    const userMap = await findUsersByNames(mentionedNames, centerId);
    mentions = Object.values(userMap);
  }

  const commentData: any = {
    postId,
    centerId,
    userId,
    userName,
    text,
    createdAt: new Date(),
  };

  // Only include imageUrl if it exists
  if (imageUrl) {
    commentData.imageUrl = imageUrl;
  }

  // Only include mentions if there are any
  if (mentions.length > 0) {
    commentData.mentions = mentions;
  }

  const docRef = await addDoc(collection(db, "fosterComments"), commentData);

  // Create notifications for mentioned users
  if (mentions.length > 0) {
    const { createMentionNotifications } = await import("./notifications");
    await createMentionNotifications({
      text,
      sourceId: docRef.id,
      sourceType: "fosterComment",
      type: "foster_comment_mention",
      createdBy: userId,
      createdByName: userName,
      centerId,
      fosterPostId: postId,
    });
  }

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

  return querySnapshot.docs.map(
    (doc) => convertTimestamp({ id: doc.id, ...doc.data() }) as FosterComment
  );
};

export const updateFosterComment = async (
  commentId: string,
  text: string
): Promise<void> => {
  const docRef = doc(db, "fosterComments", commentId);
  await updateDoc(docRef, { text });
};

export const deleteFosterComment = async (commentId: string): Promise<void> => {
  const docRef = doc(db, "fosterComments", commentId);
  await deleteDoc(docRef);
};

// Foster Post Status Updates (volunteers can update status fields)
export const updateFosterPostStatus = async (
  postId: string,
  status: "active" | "calling" | "transporting" | "done",
  statusUpdatedBy: string,
  statusUpdatedByName: string
): Promise<void> => {
  const updates: Partial<FosterPost> = {
    status,
    statusUpdatedBy,
    statusUpdatedByName,
    statusUpdatedAt: new Date(),
  };

  // If marking as done, schedule deletion for 48 hours later
  if (status === "done") {
    const deletionDate = new Date();
    deletionDate.setHours(deletionDate.getHours() + 48);
    updates.scheduledDeletion = deletionDate;
  }

  await updateFosterPost(postId, updates);
};

// Upload foster post image
export const uploadFosterPostImage = async (
  imageFile: { uri: string; name: string; type: string },
  animalName: string
): Promise<string> => {
  const imagePath = generateFosterPostPath(imageFile.name);
  return await uploadImage(imageFile.uri, imagePath);
};

// Cleanup function for foster posts scheduled for deletion
export const cleanupScheduledFosterPosts = async (centerIds?: string[]): Promise<number> => {
  const now = new Date();
  let deletedCount = 0;

  try {
    // If no centerIds provided, skip cleanup to avoid permission errors
    if (!centerIds || centerIds.length === 0) {
      return 0;
    }

    // Query foster posts with scheduled deletion dates that have passed
    // Filter by centerIds to respect security rules
    const postsQuery = query(
      collection(db, "fosterPosts"),
      where("scheduledDeletion", "<=", now),
      where("centerId", "in", centerIds)
    );
    const postsSnapshot = await getDocs(postsQuery);

    for (const postDoc of postsSnapshot.docs) {
      const postId = postDoc.id;

      // First delete all comments for this post
      const commentsQuery = query(
        collection(db, "fosterComments"),
        where("postId", "==", postId)
      );
      const commentsSnapshot = await getDocs(commentsQuery);

      // Delete all comments
      for (const commentDoc of commentsSnapshot.docs) {
        const commentRef = doc(db, "fosterComments", commentDoc.id);
        await deleteDoc(commentRef);
      }

      // Delete the foster post
      await deleteFosterPost(postId);
      deletedCount++;
    }

    if (deletedCount > 0) {
    }

    return deletedCount;
  } catch (error) {
    console.error("Error during foster post cleanup:", error);
    return 0;
  }
};
