import { styles } from "@/components/center-animals/CenterAnimalDetail.styles";
import { CenterAnimal } from "@/types/database";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

type CenterAnimalDeleteModalProps = {
  showDeleteModal: boolean;
  setShowDeleteModal: (visible: boolean) => void;
  animal: CenterAnimal;
  colors: ThemeColors;
  handleDelete: () => void;
};

/** Confirmation modal shown before permanently deleting a center animal. */
export function CenterAnimalDeleteModal({
  showDeleteModal,
  setShowDeleteModal,
  animal,
  colors,
  handleDelete,
}: CenterAnimalDeleteModalProps) {
  return (
    <Modal
      visible={showDeleteModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowDeleteModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            { backgroundColor: colors.background },
          ]}
        >
          <View style={styles.modalHeader}>
            <Ionicons name="warning" size={48} color="#F44336" />
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Delete Animal Record
            </Text>
          </View>

          <Text style={[styles.modalText, { color: colors.text }]}>
            Are you sure you want to permanently delete {animal.name}'s
            record?
          </Text>

          <Text style={[styles.modalWarning, { color: "#F44336" }]}>
            This action cannot be undone and will delete all care logs.
          </Text>

          <Text
            style={[styles.modalNote, { color: colors.tabIconDefault }]}
          >
            Note: Consider using "Transferred", "Released", or "Deceased"
            status instead of deleting.
          </Text>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[
                styles.modalButton,
                { backgroundColor: colors.border },
              ]}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text
                style={[styles.modalButtonText, { color: colors.text }]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: "#F44336" }]}
              onPress={handleDelete}
            >
              <Text style={[styles.modalButtonText, { color: "white" }]}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
