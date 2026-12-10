import { styles } from "@/components/animals/AnimalDetail.styles";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

type AnimalActionModalProps = {
  showActionModal: boolean;
  setShowActionModal: (visible: boolean) => void;
  colors: ThemeColors;
  exportToPDF: () => void;
  exportToCSV: () => void;
  showTransferOptions: () => void;
  confirmStatusUpdate: (status: "transferred" | "deceased" | "released") => void;
  confirmArchive: () => void;
  handleDelete: () => void;
};

/** Action menu modal (used on Android) for the personal animal detail screen. */
export function AnimalActionModal({
  showActionModal,
  setShowActionModal,
  colors,
  exportToPDF,
  exportToCSV,
  showTransferOptions,
  confirmStatusUpdate,
  confirmArchive,
  handleDelete,
}: AnimalActionModalProps) {
  return (
    <Modal
      visible={showActionModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowActionModal(false)}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowActionModal(false)}
      >
        <View
          style={[
            styles.actionModalContent,
            { backgroundColor: colors.background },
          ]}
        >
          <View style={styles.actionModalHeader}>
            <Text style={[styles.actionModalTitle, { color: colors.text }]}>
              Animal Actions
            </Text>
          </View>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              exportToPDF();
            }}
          >
            <Ionicons
              name="document-text-outline"
              size={20}
              color={colors.text}
            />
            <Text style={[styles.actionMenuText, { color: colors.text }]}>
              Export PDF
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              exportToCSV();
            }}
          >
            <Ionicons
              name="download-outline"
              size={20}
              color={colors.text}
            />
            <Text style={[styles.actionMenuText, { color: colors.text }]}>
              Export CSV
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              showTransferOptions();
            }}
          >
            <Ionicons
              name="arrow-forward-outline"
              size={20}
              color={colors.text}
            />
            <Text style={[styles.actionMenuText, { color: colors.text }]}>
              Transfer Animal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              confirmStatusUpdate("released");
            }}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#4CAF50"
            />
            <Text style={[styles.actionMenuText, { color: "#4CAF50" }]}>
              Mark as Released
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              confirmStatusUpdate("deceased");
            }}
          >
            <Ionicons
              name="close-circle-outline"
              size={20}
              color="#F44336"
            />
            <Text style={[styles.actionMenuText, { color: "#F44336" }]}>
              Mark as Deceased
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              confirmArchive();
            }}
          >
            <Ionicons
              name="archive-outline"
              size={20}
              color={colors.text}
            />
            <Text style={[styles.actionMenuText, { color: colors.text }]}>
              Archive Animal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionMenuItem}
            onPress={() => {
              setShowActionModal(false);
              handleDelete();
            }}
          >
            <Ionicons name="trash-outline" size={20} color="#F44336" />
            <Text style={[styles.actionMenuText, { color: "#F44336" }]}>
              Delete Animal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionMenuItem, styles.actionMenuCancel]}
            onPress={() => setShowActionModal(false)}
          >
            <Text style={[styles.actionMenuText, { color: colors.text }]}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}
