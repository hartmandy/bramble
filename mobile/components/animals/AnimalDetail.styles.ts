import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  animalCard: {
    margin: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  animalImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
  },
  carePlanCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  carePlanHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  carePlanTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  carePlanText: {
    fontSize: 15,
    lineHeight: 22,
  },
  animalInfo: {
    gap: 8,
  },
  animalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  animalNameSection: {
    flex: 1,
  },
  animalName: {
    fontSize: 24,
    fontWeight: "bold",
  },
  animalSpecies: {
    fontSize: 18,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
  },
  dateText: {
    fontSize: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoText: {
    fontSize: 14,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  medicalNotesContainer: {
    gap: 4,
  },
  medicalNotes: {
    fontSize: 14,
    lineHeight: 20,
  },
  addLogButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addLogButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  logsSection: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  logsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  viewAllText: {
    fontSize: 16,
    fontWeight: "500",
  },
  emptyLogs: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyLogsText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyLogsSubtext: {
    fontSize: 14,
    textAlign: "center",
  },
  logsLoadingContainer: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  logsLoadingText: {
    fontSize: 14,
  },
  logCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  logHeaderLeft: {
    flexDirection: "row",
    gap: 12,
  },
  logDate: {
    fontSize: 14,
    fontWeight: "600",
  },
  logTime: {
    fontSize: 14,
  },
  logDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  logDetail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  logDetailText: {
    fontSize: 14,
  },
  logNotes: {
    fontSize: 14,
    fontStyle: "italic",
  },
  logCarePlan: {
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 4,
  },
  logPhotosRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  logPhotosText: {
    fontSize: 12,
    fontWeight: "500",
  },
  viewAllButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  actionModalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 40,
    maxHeight: "70%",
  },
  actionModalHeader: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
    marginBottom: 8,
  },
  actionModalTitle: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  actionMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 16,
  },
  actionMenuText: {
    fontSize: 16,
  },
  actionMenuCancel: {
    justifyContent: "center",
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 20,
  },
});
