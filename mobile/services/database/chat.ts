import {
  addDoc,
  collection,
  db,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "../../firebase.config";
import {
  ChatMessage,
  User,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// Chat Message operations
export const createChatMessage = async (
  messageData: Omit<ChatMessage, "id" | "createdAt">
) => {
  const docRef = await addDoc(collection(db, "chatMessages"), {
    ...messageData,
    createdAt: new Date(),
  });

  // Create notifications for mentioned users
  if (
    messageData.mentions &&
    messageData.mentions.length > 0 &&
    messageData.text
  ) {
    const { createMentionNotifications } = await import("../notifications");
    await createMentionNotifications({
      text: messageData.text,
      sourceId: docRef.id,
      sourceType: "chat",
      type: "chat_mention",
      createdBy: messageData.userId,
      createdByName: messageData.userName,
      centerId: messageData.centerId,
    });
  }

  return docRef.id;
};

// Get center members for mentions
export const getCenterMembers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      ({
        id: docSnap.id,
        ...docSnap.data(),
      } as User)
  );
};

export const getChatMessages = async (
  centerId: string
): Promise<ChatMessage[]> => {
  const q = query(
    collection(db, "chatMessages"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const querySnapshot = await getDocs(q);
  const messages = querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ChatMessage
  );

  return messages;
};

// Real-time chat message listener
export const subscribeToChatMessages = (
  centerId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError?: (error: Error) => void
) => {
  const q = query(
    collection(db, "chatMessages"),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map(
        (docSnap: any) =>
          convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ChatMessage
      );
      onMessages(messages);
    },
    onError
  );
};
