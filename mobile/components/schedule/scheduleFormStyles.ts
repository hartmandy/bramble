import { TextStyle } from "react-native";

/** Style keys the shared schedule form sections read from the screen's StyleSheet. */
export type ScheduleFormStyles = Record<
  | "inputGroup"
  | "label"
  | "input"
  | "textArea"
  | "pickerButton"
  | "pickerContent"
  | "pickerText"
  | "switchRow"
  | "intervalRow"
  | "intervalInput"
  | "clearButton"
  | "clearButtonText",
  TextStyle
>;
