export const getStatusText = (status: string) => {
  switch (status) {
    case "in_care":
      return "In Care";
    case "transferred":
      return "Transferred";
    case "deceased":
      return "Deceased";
    case "released":
      return "Released";
    case "archived":
      return "ARCHIVED";
    default:
      return status;
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "in_care":
      return "text-bramble-foreground";
    case "transferred":
      return "text-orange-500";
    case "deceased":
      return "text-red-500";
    case "released":
      return "text-[#4CAF50]";
    case "archived":
      return "text-gray-500";
    default:
      return "text-foreground";
  }
};

export const getStatusBgColor = (status: string) => {
  switch (status) {
    case "in_care":
      return "bg-bramble-foreground";
    case "transferred":
      return "bg-orange-500";
    case "deceased":
      return "bg-red-500";
    case "released":
      return "bg-[#4CAF50]";
    case "archived":
      return "bg-gray-500";
    default:
      return "bg-foreground";
  }
};

export const getStatusLabel = (status: string) => {
  switch (status) {
    case "calling":
      return "CALLED";
    case "transporting":
      return "TRANSPORTING";
    case "done":
      return "IN CARE";
    case "active":
      return "NEEDS CARE";
    default:
      return status.toUpperCase();
  }
};
