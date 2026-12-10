import {
  addDoc,
  collection,
  db,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  FosterPost,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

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
