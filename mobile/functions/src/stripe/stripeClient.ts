/**
 * Stripe SDK singleton.
 *
 * apiVersion is pinned to a known version so behavior doesn't drift when Stripe
 * ships breaking changes. Bump deliberately when you upgrade the SDK.
 */

import Stripe from "stripe";
import { STRIPE_SECRET_KEY } from "./config";

let cached: Stripe | null = null;

export function getStripe(): Stripe {
  if (cached) return cached;
  cached = new Stripe(STRIPE_SECRET_KEY.value(), {
    apiVersion: "2025-08-27.basil",
    typescript: true,
  });
  return cached;
}
