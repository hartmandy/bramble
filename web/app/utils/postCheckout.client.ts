export const POST_CHECKOUT_SESSION_KEY = "bramble_post_checkout";

export function markPostCheckoutPending(): void {
  if (typeof window !== "undefined") {
    sessionStorage.setItem(POST_CHECKOUT_SESSION_KEY, "1");
  }
}

export function clearPostCheckoutPending(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(POST_CHECKOUT_SESSION_KEY);
  }
}

export function isPostCheckoutPending(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return sessionStorage.getItem(POST_CHECKOUT_SESSION_KEY) === "1";
}
