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
  loadingText: {
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  animalCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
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
  animalName: {
    fontSize: 24,
    fontWeight: "bold",
  },
  animalSpecies: {
    fontSize: 18,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 16,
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
    marginTop: 8,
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
    marginBottom: 20,
  },
  logsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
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
    fontSize: 16,
    fontWeight: "500",
  },
  logTime: {
    fontSize: 14,
  },
  logDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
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
  logCaretaker: {
    fontSize: 12,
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
  emptyLogs: {
    alignItems: "center",
    padding: 40,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 12,
    textAlign: "center",
  },
  modalText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 12,
  },
  modalWarning: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
    fontWeight: "500",
  },
  modalNote: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 24,
    fontStyle: "italic",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  logsLoadingContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  logsLoadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});
