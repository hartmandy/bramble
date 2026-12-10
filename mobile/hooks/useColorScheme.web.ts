import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Force dark mode across entire app (web version)
 */
export function useColorScheme() {
  return 'dark';
}
