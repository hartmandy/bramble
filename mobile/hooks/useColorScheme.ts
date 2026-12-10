import { useTheme } from '@/contexts/ThemeContext';

export const useColorScheme = (): 'light' | 'dark' => {
  const { activeTheme } = useTheme();
  return activeTheme;
};
