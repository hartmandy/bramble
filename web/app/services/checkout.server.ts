import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-10-29.clover",
});

function getBaseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:5173";
}

export async function createIndividualCheckoutSession(params: {
  userId: string;
  email: string;
}): Promise<string> {
  const priceId = process.env.STRIPE_INDIVIDUAL_MONTHLY_PRICE_ID;
  if (!priceId) {
    throw new Error("STRIPE_INDIVIDUAL_MONTHLY_PRICE_ID is not configured");
  }

  const baseUrl = getBaseUrl();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${baseUrl}/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/?canceled=true`,
    customer_email: params.email,
    metadata: {
      userId: params.userId,
      subscriptionType: "individual",
      platform: "web",
    },
    subscription_data: {
      metadata: {
        userId: params.userId,
        subscriptionType: "individual",
        platform: "web",
      },
    },
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL");
  }

  return session.url;
}

export async function createBillingPortalSession(params: {
  customerId: string;
}): Promise<string> {
  const baseUrl = getBaseUrl();

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: params.customerId,
    return_url: `${baseUrl}/dashboard/profile`,
  });

  return portalSession.url;
}
