import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme as useDeviceColorScheme } from "react-native";

type ThemeMode = "light" | "dark" | "auto";
type ActiveTheme = "light" | "dark";

interface ThemeContextType {
  themeMode: ThemeMode;
  activeTheme: ActiveTheme;
  isLoading: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "bramble_theme_mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const deviceColorScheme = useDeviceColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("auto");
  const [activeTheme, setActiveTheme] = useState<ActiveTheme>(
    deviceColorScheme ?? "light"
  );
  const [isLoading, setIsLoading] = useState(true);

  // Load saved theme preference
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "auto") {
          setThemeModeState(savedTheme);
          // Immediately set the active theme based on loaded preference
          if (savedTheme === "auto") {
            setActiveTheme(deviceColorScheme ?? "light");
          } else {
            setActiveTheme(savedTheme);
          }
        }
      } catch (error) {
        console.error("Error loading theme:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadTheme();
  }, [deviceColorScheme]);

  // Update active theme when mode or device theme changes
  useEffect(() => {
    if (themeMode === "auto") {
      setActiveTheme(deviceColorScheme ?? "light");
    } else {
      setActiveTheme(themeMode);
    }
  }, [themeMode, deviceColorScheme]);

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      console.error("Error saving theme:", error);
    }
  };

  const toggleTheme = async () => {
    const newMode = activeTheme === "light" ? "dark" : "light";
    await setThemeMode(newMode);
  };

  return (
    <ThemeContext.Provider
      value={{ themeMode, activeTheme, isLoading, setThemeMode, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
