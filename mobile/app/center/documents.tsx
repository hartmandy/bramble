import JuniperAdBanner from "@/components/JuniperAdBanner";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { deleteCenterDocument, getCenterDocuments } from "@/services/database";
import { CenterDocument } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import { router, Stack } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function CenterDocumentsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const [documents, setDocuments] = useState<CenterDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadingMessage, setDownloadingMessage] = useState(
    "Downloading document...",
  );

  const isAdmin = user?.role === "admin";

  const loadDocuments = async () => {
    if (!user?.centerId) return;

    try {
      const docs = await getCenterDocuments(user.centerId);
      setDocuments(docs);
    } catch (error) {
      console.error("Error loading documents:", error);
      Alert.alert("Error", "Failed to load documents");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDocuments();
  };

  const handleDownload = async (document: CenterDocument) => {
    try {
      setDownloadingMessage("Downloading document...");
      setDownloading(true);

      const fileUri = FileSystem.documentDirectory + document.fileName;
      const downloadResult = await FileSystem.downloadAsync(
        document.fileUrl,
        fileUri,
      );

      setDownloading(false);

      if (downloadResult.status === 200) {
        Alert.alert(
          "Success",
          "Document downloaded successfully to " + document.fileName,
        );
      } else {
        Alert.alert("Error", "Failed to download document");
      }
    } catch (error) {
      console.error("Error downloading document:", error);
      Alert.alert("Error", "Failed to download document");
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async (document: CenterDocument) => {
    try {
      setDownloadingMessage("Preparing to share...");
      setDownloading(true);

      const fileUri = FileSystem.documentDirectory + document.fileName;
      const downloadResult = await FileSystem.downloadAsync(
        document.fileUrl,
        fileUri,
      );

      if (downloadResult.status === 200) {
        const isAvailable = await Sharing.isAvailableAsync();
        setDownloading(false);

        if (isAvailable) {
          await Sharing.shareAsync(downloadResult.uri, {
            mimeType:
              document.fileType === "pdf" ? "application/pdf" : "image/*",
            dialogTitle: `Share ${document.title}`,
          });
        } else {
          Alert.alert("Error", "Sharing is not available on this device");
        }
      } else {
        setDownloading(false);
        Alert.alert("Error", "Failed to prepare document for sharing");
      }
    } catch (error) {
      console.error("Error sharing document:", error);
      setDownloading(false);
      Alert.alert("Error", "Failed to share document");
    }
  };

  const handleDelete = (document: CenterDocument) => {
    Alert.alert(
      "Delete Document",
      `Are you sure you want to delete "${document.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCenterDocument(document.id);
              setDocuments((prev) =>
                prev.filter((doc) => doc.id !== document.id),
              );
              Alert.alert("Success", "Document deleted");
            } catch (error) {
              console.error("Error deleting document:", error);
              Alert.alert("Error", "Failed to delete document");
            }
          },
        },
      ],
    );
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType === "pdf") {
      return "document-text";
    }
    return "image";
  };

  const renderDocument = ({ item }: { item: CenterDocument }) => (
    <View
      style={[
        styles.documentCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.documentContent}>
        <View style={styles.documentHeader}>
          <View style={styles.documentInfo}>
            <View
              style={[styles.fileIcon, { backgroundColor: colors.tint + "20" }]}
            >
              <Ionicons
                name={getFileIcon(item.fileType) as any}
                size={24}
                color={colors.tint}
              />
            </View>
            <View style={styles.documentDetails}>
              <Text style={[styles.documentTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text
                style={[styles.documentMeta, { color: colors.tabIconDefault }]}
              >
                {item.fileName} • {formatFileSize(item.fileSize)}
              </Text>
              <Text
                style={[styles.documentMeta, { color: colors.tabIconDefault }]}
              >
                Uploaded by {item.uploadedByName} on{" "}
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>

          {isAdmin && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(item)}
            >
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.documentActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={() => handleDownload(item)}
          >
            <Ionicons name="download-outline" size={16} color="white" />
            <Text style={styles.actionButtonText}>Download</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.accent }]}
            onPress={() => handleShare(item)}
          >
            <Ionicons name="share-outline" size={16} color="white" />
            <Text style={styles.actionButtonText}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (!user?.centerId) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Documents",
            headerStyle: { backgroundColor: colors.tint },
            headerTintColor: "#FFFFFF",
          }}
        />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Only center users can access documents
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Modal
        visible={downloading}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDownloading(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background },
            ]}
          >
            <ActivityIndicator size="large" color={colors.tint} />
            <Text style={[styles.modalText, { color: colors.text }]}>
              {downloadingMessage}
            </Text>
          </View>
        </View>
      </Modal>

      <Stack.Screen
        options={{
          title: "Center Documents",
          headerBackTitle: "Profile",
          headerStyle: { backgroundColor: colors.tint },
          headerTintColor: "#FFFFFF",
          headerRight: () =>
            isAdmin ? (
              <TouchableOpacity
                onPress={() => router.push("/center/documents/upload")}
                style={styles.headerButton}
              >
                <Ionicons name="add" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null,
        }}
      />

      <FlatList
        data={documents}
        renderItem={renderDocument}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.centered}>
              <Text style={[styles.loadingText, { color: colors.text }]}>
                Loading documents...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons
                name="document-outline"
                size={48}
                color={colors.tabIconDefault}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No Documents
              </Text>
              <Text
                style={[
                  styles.emptyDescription,
                  { color: colors.tabIconDefault },
                ]}
              >
                {isAdmin
                  ? "Tap the + button to upload your first document"
                  : "No documents have been uploaded yet"}
              </Text>
            </View>
          )
        }
        ListFooterComponent={<JuniperAdBanner />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  loadingText: {
    fontSize: 16,
  },
  headerButton: {
    padding: 8,
  },
  listContent: {
    padding: 16,
  },
  documentCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  documentContent: {
    gap: 16,
  },
  documentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  documentInfo: {
    flexDirection: "row",
    flex: 1,
    gap: 12,
  },
  fileIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  documentDetails: {
    flex: 1,
  },
  documentTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  documentMeta: {
    fontSize: 12,
    lineHeight: 16,
  },
  deleteButton: {
    padding: 8,
  },
  documentActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    gap: 16,
    minWidth: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
