import { db, collection, doc, getDoc, getDocs, setDoc, query, where } from '../firebase.config';
import { Notification, User } from '../types/database';

// Regex to detect @mentions in text
const MENTION_REGEX = /@(\w+(?:\s+\w+)?)/g;

// Parse mentions from text and return array of mentioned usernames
export const parseMentions = (text: string): string[] => {
  const mentions = text.match(MENTION_REGEX);
  if (!mentions) return [];
  
  // Remove @ symbol and return unique mentions
  return [...new Set(mentions.map(m => m.substring(1)))];
};

// Find user IDs from usernames/names
export const findUsersByNames = async (names: string[], centerId?: string): Promise<{ [name: string]: string }> => {
  const userMap: { [name: string]: string } = {};

  for (const name of names) {
    // First try exact name match
    let q;
    if (centerId) {
      // If center context, only search within center users
      q = query(
        collection(db, 'users'),
        where('name', '==', name),
        where('centerId', '==', centerId)
      );
    } else {
      q = query(
        collection(db, 'users'),
        where('name', '==', name)
      );
    }

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      userMap[name] = snapshot.docs[0].id;
    } else {
      // Try lowercase match or partial match
      const allUsersQuery = centerId
        ? query(collection(db, 'users'), where('centerId', '==', centerId))
        : collection(db, 'users');

      const allUsersSnapshot = await getDocs(allUsersQuery);

      for (const userDoc of allUsersSnapshot.docs) {
        const userData = userDoc.data() as User;
        if (userData.name.toLowerCase() === name.toLowerCase() ||
            userData.name.toLowerCase().includes(name.toLowerCase()) ||
            name.toLowerCase().includes(userData.name.toLowerCase())) {
          userMap[name] = userDoc.id;
          break;
        }
      }
    }
  }

  return userMap;
};

// Create notifications for mentioned users
export const createMentionNotifications = async (params: {
  text: string;
  sourceId: string;
  sourceType: 'chat' | 'animalLog' | 'centerAnimalLog' | 'fosterComment';
  type: 'chat_mention' | 'care_log_mention' | 'foster_comment_mention';
  createdBy: string;
  createdByName: string;
  centerId?: string;
  animalId?: string;
  centerAnimalId?: string;
  fosterPostId?: string;
  animalName?: string;
}): Promise<string[]> => {
  const mentionedNames = parseMentions(params.text);
  if (mentionedNames.length === 0) return [];

  const userMap = await findUsersByNames(mentionedNames, params.centerId);
  const mentionedUserIds = Object.values(userMap);

  // Create notifications for each mentioned user
  const notificationPromises = mentionedUserIds.map(async (userId) => {
    if (userId === params.createdBy) return; // Don't notify self

    // Get user's notification preferences
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    const userData = userDoc.data() as User;

    // Check if user has this type of notification enabled
    if (params.type === 'chat_mention' && userData?.notificationSettings?.chatMentions === false) return;
    if (params.type === 'care_log_mention' && userData?.notificationSettings?.careLogs === false) return;
    if (params.type === 'foster_comment_mention' && userData?.notificationSettings?.fosterMentions === false) return;

    const notificationRef = doc(collection(db, 'notifications'));
    const notificationId = notificationRef.id;

    let message = '';
    switch (params.type) {
      case 'chat_mention':
        // Show first 50 characters of the message with the sender's name
        const chatPreview = params.text.length > 50
          ? params.text.substring(0, 50) + '...'
          : params.text;
        message = `${params.createdByName}: ${chatPreview}`;
        break;
      case 'care_log_mention':
        message = `${params.createdByName} mentioned you in ${params.animalName || 'an animal'}'s care log`;
        break;
      case 'foster_comment_mention':
        message = `${params.createdByName} mentioned you in a foster post comment`;
        break;
    }

    const notification: any = {
      id: notificationId,
      userId,
      type: params.type,
      sourceId: params.sourceId,
      sourceType: params.sourceType,
      message,
      createdBy: params.createdBy,
      createdByName: params.createdByName,
      read: false,
      createdAt: new Date(),
    };

    // Only add optional fields if they have values
    if (params.animalId) notification.animalId = params.animalId;
    if (params.centerAnimalId) notification.centerAnimalId = params.centerAnimalId;
    if (params.fosterPostId) notification.fosterPostId = params.fosterPostId;
    if (params.centerId) notification.centerId = params.centerId;

    await setDoc(notificationRef, notification);
  });

  await Promise.all(notificationPromises);
  return mentionedUserIds;
};