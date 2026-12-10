// Utility functions for tracking last visit times to pages
// Used to reset badge counts when users visit pages

const STORAGE_KEYS = {
  FOSTER_BOARD: 'lastVisit_fosterBoard',
  CHAT: 'lastVisit_chat',
} as const;

type PageKey = keyof typeof STORAGE_KEYS;

// Get last visit timestamp for a page
export function getLastVisit(page: PageKey): Date | null {
  if (typeof window === 'undefined') return null;

  const stored = localStorage.getItem(STORAGE_KEYS[page]);
  if (!stored) return null;

  try {
    return new Date(stored);
  } catch {
    return null;
  }
}

// Update last visit timestamp for a page
export function updateLastVisit(page: PageKey): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(STORAGE_KEYS[page], new Date().toISOString());
}

// Get last visit timestamp from cookie (for server-side)
export function getLastVisitFromCookie(page: PageKey, cookieHeader: string | null): Date | null {
  if (!cookieHeader) return null;

  const cookieName = `lastVisit_${page}`;
  const cookies = cookieHeader.split(';').map(c => c.trim());
  const cookie = cookies.find(c => c.startsWith(`${cookieName}=`));

  if (!cookie) return null;

  try {
    const value = cookie.split('=')[1];
    return new Date(decodeURIComponent(value));
  } catch {
    return null;
  }
}

// Set last visit in cookie (for server-side)
export function setLastVisitCookie(page: PageKey): string {
  const cookieName = `lastVisit_${page}`;
  const value = new Date().toISOString();
  // Set cookie to expire in 30 days
  const maxAge = 60 * 60 * 24 * 30;
  return `${cookieName}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
}
