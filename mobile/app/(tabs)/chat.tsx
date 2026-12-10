import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useBadge } from "@/contexts/BadgeContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createChatMessage,
  getCenterMembers,
  subscribeToChatMessages,
} from "@/services/database";
import { generateChatImagePath, uploadImage } from "@/services/storage";
import { ChatMessage, User } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface MessageItemProps {
  message: ChatMessage;
  isOwnMessage: boolean;
  colors: any;
  centerMembers: User[];
}

const renderMessageWithMentions = (
  text: string,
  isOwnMessage: boolean,
  colors: any,
  centerMembers: User[] = [],
) => {
  if (!text) return text;

  const memberNames = centerMembers.map((m) =>
    m.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  if (memberNames.length === 0) return text;

  const mentionRegex = new RegExp(`@(${memberNames.join("|")})(?=\\s|$)`, "gi");
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, match.index),
        isMention: false,
      });
    }
    parts.push({
      text: match[0],
      isMention: true,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      isMention: false,
    });
  }

  return parts.map((part, index) => {
    if (part.isMention) {
      return (
        <Text
          key={index}
          style={{
            color: isOwnMessage ? "#FFE5B4" : colors.tint,
            fontWeight: "600",
          }}
        >
          {part.text}
        </Text>
      );
    }
    return part.text;
  });
};

const MessageItem = ({
  message,
  isOwnMessage,
  colors,
  centerMembers,
}: MessageItemProps) => {
  const formatTime = (date: Date) => {
    const messageDate = date instanceof Date ? date : new Date(date);
    return messageDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <View
      style={[
        styles.messageContainer,
        isOwnMessage
          ? styles.ownMessageContainer
          : styles.otherMessageContainer,
      ]}
    >
      <View
        style={[
          styles.messageBubble,
          isOwnMessage ? styles.ownMessageBubble : styles.otherMessageBubble,
          { backgroundColor: isOwnMessage ? colors.tint : colors.border },
        ]}
      >
        <View style={styles.messageHeader}>
          <Text
            style={[
              styles.userName,
              { color: isOwnMessage ? "#fff" : colors.text },
            ]}
          >
            {message.userName}
          </Text>
        </View>
        {message.imageUrl && (
          <Image
            source={{ uri: message.imageUrl }}
            style={styles.messageImage}
            contentFit="cover"
          />
        )}
        {message.text && (
          <Text
            style={[
              styles.messageText,
              { color: isOwnMessage ? "#fff" : colors.text },
            ]}
          >
            {renderMessageWithMentions(
              message.text,
              isOwnMessage,
              colors,
              centerMembers,
            )}
          </Text>
        )}
        <Text
          style={[
            styles.timeText,
            {
              color: isOwnMessage
                ? "rgba(255,255,255,0.7)"
                : colors.tabIconDefault,
            },
          ]}
        >
          {formatTime(message.createdAt)}
        </Text>
      </View>
    </View>
  );
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [centerMembers, setCenterMembers] = useState<User[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionSearch, setMentionSearch] = useState("");
  const [filteredMembers, setFilteredMembers] = useState<User[]>([]);
  const { user } = useAuth();
  const { markChatAsRead } = useBadge();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const flatListRef = useRef<FlatList>(null);
  const textInputRef = useRef<TextInput>(null);
  const centerMembersRef = useRef<User[]>([]);

  useEffect(() => {
    // Mark chat as read when screen is focused
    markChatAsRead();
  }, []);

  useEffect(() => {
    // Individual users don't have centerId, so they can't access chat
    if (!user?.centerId) {
      setLoading(false);
      return;
    }

    // Load center members for mentions
    getCenterMembers(user.centerId).then((members) => {
      const filteredMembers = members.filter((m) => m.id !== user.id); // Exclude self
      setCenterMembers(filteredMembers);
      centerMembersRef.current = filteredMembers;
    });

    // Subscribe to real-time chat messages
    const unsubscribe = subscribeToChatMessages(
      user.centerId,
      (chatMessages: ChatMessage[]) => {
        setMessages(chatMessages);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [user]);

  // Handle text input changes and detect mentions
  const handleTextChange = (text: string) => {
    setInputText(text);

    // Check if user is typing a mention
    const lastAtIndex = text.lastIndexOf("@");
    if (lastAtIndex !== -1) {
      const textAfterAt = text.substring(lastAtIndex + 1);
      const spaceIndex = textAfterAt.indexOf(" ");

      if (spaceIndex === -1) {
        // User is still typing the mention
        setMentionSearch(textAfterAt.toLowerCase());
        setShowMentions(true);

        // Filter members based on search
        const filtered = centerMembers.filter((member) =>
          member.name.toLowerCase().includes(textAfterAt.toLowerCase()),
        );
        setFilteredMembers(filtered);
      } else {
        setShowMentions(false);
      }
    } else {
      setShowMentions(false);
    }
  };

  // Handle mention selection
  const selectMention = (member: User) => {
    const lastAtIndex = inputText.lastIndexOf("@");
    const newText = inputText.substring(0, lastAtIndex) + `@${member.name} `;
    setInputText(newText);
    setShowMentions(false);
    textInputRef.current?.focus();
  };

  const pickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission needed",
          "Please allow access to your photo library to send images.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const sendMessage = useCallback(async () => {
    if (!user?.centerId || (!inputText.trim() && !selectedImage) || sending)
      return;

    setSending(true);
    const messageText = inputText.trim();
    const imageUri = selectedImage;
    setInputText("");
    setSelectedImage(null);
    Keyboard.dismiss();

    try {
      let imageUrl: string | undefined;

      // Upload image if selected
      if (imageUri) {
        const imagePath = generateChatImagePath(user.centerId);
        imageUrl = await uploadImage(imageUri, imagePath);
      }

      // Parse mentions from text
      const mentions: string[] = [];
      if (messageText) {
        // Find all @mentions in the text (only capture name, not text after)
        const mentionRegex = /@(\w+(?:\s+\w+)?)/g;
        let match;
        while ((match = mentionRegex.exec(messageText)) !== null) {
          const mentionedName = match[1].trim();
          // Find the user ID for this name
          const mentionedUser = centerMembers.find(
            (m) => m.name.toLowerCase() === mentionedName.toLowerCase(),
          );
          if (mentionedUser) {
            mentions.push(mentionedUser.id);
          }
        }
      }

      // Build message data, excluding undefined fields
      const messageData: any = {
        centerId: user.centerId,
        userId: user.id,
        userName: user.name || "Unknown User",
        userRole: user.role,
      };

      if (messageText) {
        messageData.text = messageText;
      }

      if (imageUrl) {
        messageData.imageUrl = imageUrl;
      }

      if (mentions.length > 0) {
        messageData.mentions = mentions;
      }

      await createChatMessage(messageData);
    } catch (error) {
      console.error("Error sending message:", error);
      Alert.alert("Error", "Failed to send message");
      setInputText(messageText); // Restore input on error
      setSelectedImage(imageUri); // Restore image on error
    } finally {
      setSending(false);
    }
  }, [user, inputText, selectedImage, sending, centerMembers]);

  // Show message for individual users who don't have access to chat
  if (!user?.centerId) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Chat</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons
            name="chatbubbles"
            size={64}
            color={colors.tabIconDefault}
          />
          <Text style={[styles.emptyText, { color: colors.text }]}>
            Chat is only available for center users
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {user.centerName || "Center"} Chat
          </Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {user.centerName || "Center"} Chat
        </Text>
      </View>

      <View style={styles.chatContent}>
        <FlatList
          ref={flatListRef}
          data={messages}
          inverted
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageItem
              message={item}
              isOwnMessage={item.userId === user.id}
              colors={colors}
              centerMembers={centerMembers}
            />
          )}
          contentContainerStyle={[
            styles.messagesList,
            messages.length === 0 && styles.emptyList,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyMessagesContainer}>
              <Text
                style={[
                  styles.emptyMessagesText,
                  { color: colors.tabIconDefault },
                ]}
              >
                No messages yet. Start the conversation!
              </Text>
            </View>
          }
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {showMentions && filteredMembers.length > 0 && (
          <View
            style={[
              styles.mentionsContainer,
              { backgroundColor: colors.background },
            ]}
          >
            <FlatList
              data={filteredMembers}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.mentionItem,
                    { borderBottomColor: colors.border },
                  ]}
                  onPress={() => selectMention(item)}
                >
                  <View
                    style={[
                      styles.mentionAvatar,
                      { backgroundColor: colors.tint },
                    ]}
                  >
                    <Text style={styles.mentionAvatarText}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.mentionName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.mentionRole,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      {item.role === "admin"
                        ? "Administrator"
                        : item.role === "rehabber"
                          ? "Rehabber"
                          : "Volunteer"}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              style={styles.mentionsList}
            />
          </View>
        )}
        {selectedImage && (
          <View
            style={[
              styles.selectedImageContainer,
              { backgroundColor: colors.background },
            ]}
          >
            <Image
              source={{ uri: selectedImage }}
              style={styles.selectedImage}
              contentFit="cover"
            />
            <TouchableOpacity
              onPress={() => setSelectedImage(null)}
              style={styles.removeImageButton}
            >
              <Ionicons name="close-circle" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        )}
        <View
          style={[
            styles.inputContainer,
            {
              borderTopColor: "rgba(255,255,255,0.1)",
              backgroundColor: colors.background,
            },
          ]}
        >
          <TouchableOpacity
            onPress={pickImage}
            style={styles.attachButton}
            disabled={sending}
          >
            <Ionicons
              name="image"
              size={24}
              color={sending ? colors.tabIconDefault : colors.tint}
            />
          </TouchableOpacity>
          <TextInput
            ref={textInputRef}
            style={[
              styles.textInput,
              {
                color: colors.text,
                backgroundColor: colorScheme === "dark" ? "#1c1c1e" : "#f2f2f7",
                borderColor:
                  colorScheme === "dark"
                    ? "rgba(255,255,255,0.2)"
                    : "rgba(0,0,0,0.2)",
              },
            ]}
            value={inputText}
            onChangeText={handleTextChange}
            placeholder="Type a message..."
            placeholderTextColor={colors.tabIconDefault}
            multiline
            maxLength={1000}
            editable={!sending}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />
          <TouchableOpacity
            onPress={sendMessage}
            disabled={(!inputText.trim() && !selectedImage) || sending}
            style={[
              styles.sendButton,
              ((!inputText.trim() && !selectedImage) || sending) &&
                styles.sendButtonDisabled,
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.tint} />
            ) : (
              <Ionicons
                name="send"
                size={24}
                color={
                  inputText.trim() || selectedImage
                    ? colors.tint
                    : colors.tabIconDefault
                }
              />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingTop: Platform.OS === "ios" ? 16 : 60,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
  },
  chatContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyText: {
    fontSize: 18,
    marginTop: 16,
    textAlign: "center",
  },
  messagesList: {
    padding: 16,
  },
  emptyList: {
    flex: 1,
  },
  emptyMessagesContainer: {
    paddingVertical: 100,
    justifyContent: "center",
    alignItems: "center",
    transform: [{ scaleY: -1 }],
  },
  emptyMessagesText: {
    fontSize: 16,
    textAlign: "center",
  },
  messageContainer: {
    marginVertical: 4,
  },
  ownMessageContainer: {
    alignItems: "flex-end",
  },
  otherMessageContainer: {
    alignItems: "flex-start",
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  ownMessageBubble: {
    borderBottomRightRadius: 5,
  },
  otherMessageBubble: {
    borderBottomLeftRadius: 5,
  },
  messageHeader: {
    marginBottom: 4,
  },
  userName: {
    fontSize: 14,
    fontWeight: "600",
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  timeText: {
    fontSize: 12,
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    paddingBottom: Platform.OS === "ios" ? 90 : 70,
    borderTopWidth: 1,
    alignItems: "flex-end",
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    borderRadius: 20,
    fontSize: 16,
    borderWidth: 1,
  },
  sendButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  attachButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 12,
    marginVertical: 8,
  },
  selectedImageContainer: {
    padding: 12,
    paddingBottom: 0,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  removeImageButton: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  mentionsContainer: {
    maxHeight: 200,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  mentionsList: {
    paddingVertical: 8,
  },
  mentionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
  },
  mentionAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  mentionAvatarText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  mentionName: {
    fontSize: 16,
    fontWeight: "500",
  },
  mentionRole: {
    fontSize: 14,
    marginTop: 2,
  },
});
