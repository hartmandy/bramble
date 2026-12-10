import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createCenterDocument } from "@/services/database";
import { generateCenterDocumentPath, uploadDocument } from "@/services/storage";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router, Stack } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function UploadDocumentScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [title, setTitle] = useState("");
  const [selectedFile, setSelectedFile] =
    useState<DocumentPicker.DocumentPickerResult | null>(null);
  const [uploading, setUploading] = useState(false);

  const isAdmin = user?.role === "admin";
  const centerId = user?.centerId;

  if (!isAdmin || !centerId) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Upload Document",
            headerStyle: { backgroundColor: colors.tint },
            headerTintColor: "#FFFFFF",
          }}
        />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Only center administrators can upload documents
          </Text>
        </View>
      </View>
    );
  }

  const handleFilePicker = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        setSelectedFile(result);

        if (!title.trim()) {
          const nameWithoutExtension = file.name.replace(/\.[^/.]+$/, "");
          setTitle(nameWithoutExtension);
        }
      }
    } catch (error) {
      console.error("Error picking document:", error);
      Alert.alert("Error", "Failed to select document");
    }
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }

    if (!selectedFile || selectedFile.canceled || !selectedFile.assets[0]) {
      Alert.alert("Error", "Please select a document");
      return;
    }

    const file = selectedFile.assets[0];
    setUploading(true);

    try {
      const storagePath = generateCenterDocumentPath(centerId, file.name);

      const downloadUrl = await uploadDocument(file.uri, storagePath);

      const fileType = file.mimeType?.includes("pdf") ? "pdf" : "image";

      await createCenterDocument({
        centerId,
        title: title.trim(),
        fileName: file.name,
        fileUrl: downloadUrl,
        fileType,
        fileSize: file.size || 0,
        uploadedBy: user.id,
        uploadedByName: user.name,
      });

      Alert.alert("Success", "Document uploaded successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error uploading document:", error);
      Alert.alert("Error", "Failed to upload document");
    } finally {
      setUploading(false);
    }
  };

  const getFileTypeIcon = () => {
    if (!selectedFile || selectedFile.canceled) return "document-outline";

    const file = selectedFile.assets[0];
    if (file.mimeType?.includes("pdf")) {
      return "document-text";
    }
    return "image";
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: "Upload Document",
          headerStyle: { backgroundColor: colors.tint },
          headerTintColor: "#FFFFFF",
        }}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Title Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Document Details
          </Text>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Title *</Text>
            <TextInput
              style={[
                styles.textInput,
                { color: colors.text, borderColor: colors.border },
              ]}
              value={title}
              onChangeText={setTitle}
              placeholder="Enter document title"
              placeholderTextColor={colors.tabIconDefault}
              maxLength={100}
            />
          </View>
        </View>

        {/* File Selection */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Select File
          </Text>

          <TouchableOpacity
            style={[styles.fileButton, { borderColor: colors.border }]}
            onPress={handleFilePicker}
          >
            <View style={styles.fileButtonContent}>
              <Ionicons
                name={getFileTypeIcon() as any}
                size={32}
                color={colors.tint}
              />
              <View style={styles.fileText}>
                <Text style={[styles.fileButtonTitle, { color: colors.text }]}>
                  {selectedFile && !selectedFile.canceled
                    ? selectedFile.assets[0].name
                    : "Choose Document"}
                </Text>
                <Text
                  style={[
                    styles.fileButtonSubtitle,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  {selectedFile && !selectedFile.canceled
                    ? `${((selectedFile.assets[0].size || 0) / 1024 / 1024).toFixed(2)} MB`
                    : "Images and PDFs supported"}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.tabIconDefault}
            />
          </TouchableOpacity>
        </View>

        {/* Upload Button */}
        <TouchableOpacity
          style={[
            styles.uploadButton,
            { backgroundColor: colors.tint },
            (!title.trim() ||
              !selectedFile ||
              selectedFile.canceled ||
              uploading) &&
              styles.uploadButtonDisabled,
          ]}
          onPress={handleUpload}
          disabled={
            !title.trim() || !selectedFile || selectedFile.canceled || uploading
          }
        >
          <Text style={styles.uploadButtonText}>
            {uploading ? "Uploading..." : "Upload Document"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  section: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  fileButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
  },
  fileButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  fileText: {
    flex: 1,
  },
  fileButtonTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
  },
  fileButtonSubtitle: {
    fontSize: 12,
  },
  uploadButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
