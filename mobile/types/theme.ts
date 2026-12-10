import { Colors } from "@/constants/Colors";

/** The resolved color palette for the active theme (`Colors[colorScheme]`). */
export type ThemeColors = (typeof Colors)[keyof typeof Colors];
