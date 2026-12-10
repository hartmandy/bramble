import React, { createContext, useContext, useEffect, useState } from "react";
import {
  db,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  writeBatch,
  updateDoc,
  doc,
} from "../firebase.config";
import { useAuth } from "./AuthContext";

interface BadgeContextType {
  chatUnreadCount: number;
  scheduleUnreadCount: number;
  fosterUnreadCount: number;
  animalsUnreadCount: number;
  totalUnreadCount: number;
  notificationsEnabled: boolean;
  setChatUnreadCount: (count: number) => void;
  setScheduleUnreadCount: (count: number) => void;
  setFosterUnreadCount: (count: number) => void;
  setAnimalsUnreadCount: (count: number) => void;
  markChatAsRead: () => void;
  markScheduleAsRead: () => void;
  markFosterAsRead: () => void;
  markAnimalsAsRead: () => void;
  markNotificationAsRead: (notificationId: string) => void;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

export const useBadge = () => {
  const context = useContext(BadgeContext);
  if (!context) {
    throw new Error("useBadge must be used within a BadgeProvider");
  }
  return context;
};

export const BadgeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [scheduleUnreadCount, setScheduleUnreadCount] = useState(0);
  const [fosterUnreadCount, setFosterUnreadCount] = useState(0);
  const [animalsUnreadCount, setAnimalsUnreadCount] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Track unread notifications from the notifications collection
  useEffect(() => {
    if (!user) return;

    // Check if notifications collection is accessible
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.id),
      where("read", "==", false),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot) return;

        let chatCount = 0;
        let fosterCount = 0;
        let animalsCount = 0;

        snapshot.docs.forEach((docSnap) => {
          const notification = docSnap.data();
          switch (notification.type) {
            case "chat_mention":
              chatCount++;
              break;
            case "foster_comment_mention":
            case "new_foster_post":
              fosterCount++;
              break;
            case "care_log_mention":
              animalsCount++;
              break;
          }
        });

        setChatUnreadCount(chatCount);
        setFosterUnreadCount(fosterCount);
        setAnimalsUnreadCount(animalsCount);
        setNotificationsEnabled(true);
      },
      (error) => {
        console.error(
          "Notifications not accessible - badges disabled:",
          error
        );
        setChatUnreadCount(0);
        setFosterUnreadCount(0);
        setAnimalsUnreadCount(0);
        setNotificationsEnabled(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const q = query(
      collection(db, "scheduleEvents"),
      where("userId", "==", user.id),
      where("date", ">=", today),
      where("date", "<", tomorrow)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot) {
          // Filter out completed events
          const uncompletedEvents = snapshot.docs.filter((docSnap: any) => {
            const event = docSnap.data();
            return !event.completed;
          });

          setScheduleUnreadCount(uncompletedEvents.length);
        }
      },
      (error) => {
        console.error("Error listening to schedule events:", error);
        setScheduleUnreadCount(0);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const markChatAsRead = async () => {
    if (!user || !notificationsEnabled) {
      setChatUnreadCount(0);
      return;
    }

    try {
      const q = query(
        collection(db, "notifications"),
        where("userId", "==", user.id),
        where("type", "==", "chat_mention"),
        where("read", "==", false)
      );

      const snapshot = await getDocs(q);
      const batch = writeBatch(db);

      snapshot.docs.forEach((docSnapshot) => {
        batch.update(docSnapshot.ref, { read: true, readAt: new Date() });
      });

      await batch.commit();
      setChatUnreadCount(0);
    } catch (error) {
      console.error("Error marking chat notifications as read:", error);
      setChatUnreadCount(0);
    }
  };

  const markScheduleAsRead = () => {
    setScheduleUnreadCount(0);
  };

  const markFosterAsRead = async () => {
    if (!user || !notificationsEnabled) {
      setFosterUnreadCount(0);
      return;
    }

    try {
      const mentionsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.id),
        where("type", "==", "foster_comment_mention"),
        where("read", "==", false)
      );

      const postsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.id),
        where("type", "==", "new_foster_post"),
        where("read", "==", false)
      );

      const [mentionsSnapshot, postsSnapshot] = await Promise.all([
        getDocs(mentionsQuery),
        getDocs(postsQuery),
      ]);

      const batch = writeBatch(db);

      mentionsSnapshot.docs.forEach((docSnapshot) => {
        batch.update(docSnapshot.ref, { read: true, readAt: new Date() });
      });

      postsSnapshot.docs.forEach((docSnapshot) => {
        batch.update(docSnapshot.ref, { read: true, readAt: new Date() });
      });

      await batch.commit();
      setFosterUnreadCount(0);
    } catch (error) {
      console.error("Error marking foster notifications as read:", error);
      setFosterUnreadCount(0);
    }
  };

  const markAnimalsAsRead = async () => {
    if (!user || !notificationsEnabled) {
      setAnimalsUnreadCount(0);
      return;
    }

    try {
      const q = query(
        collection(db, "notifications"),
        where("userId", "==", user.id),
        where("type", "==", "care_log_mention"),
        where("read", "==", false)
      );

      const snapshot = await getDocs(q);
      const batch = writeBatch(db);

      snapshot.docs.forEach((docSnapshot) => {
        batch.update(docSnapshot.ref, { read: true, readAt: new Date() });
      });

      await batch.commit();
      setAnimalsUnreadCount(0);
    } catch (error) {
      console.error("Error marking animal notifications as read:", error);
      setAnimalsUnreadCount(0);
    }
  };

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, "notifications", notificationId), {
        read: true,
        readAt: new Date(),
      });
    } catch (error) {
      console.error("Error marking individual notification as read:", error);
    }
  };

  const totalUnreadCount =
    chatUnreadCount +
    scheduleUnreadCount +
    fosterUnreadCount +
    animalsUnreadCount;

  const value = {
    chatUnreadCount,
    scheduleUnreadCount,
    fosterUnreadCount,
    animalsUnreadCount,
    totalUnreadCount,
    notificationsEnabled,
    setChatUnreadCount,
    setScheduleUnreadCount,
    setFosterUnreadCount,
    setAnimalsUnreadCount,
    markChatAsRead,
    markScheduleAsRead,
    markFosterAsRead,
    markAnimalsAsRead,
    markNotificationAsRead,
  };

  return (
    <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>
  );
};
