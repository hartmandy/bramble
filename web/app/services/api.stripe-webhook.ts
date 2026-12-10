import type { Route } from "./+types/api.stripe-webhook";
import Stripe from "stripe";
import { adminDb } from "~/config/firebase.server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-10-29.clover",
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function action({ request }: Route.ActionArgs) {
  const payload = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig) {
    return Response.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed:`, err.message);
    return Response.json({ error: err.message }, { status: 400 });
  }

  // Handle the event
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        // Get the subscription
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        );

        const userId = session.metadata?.userId;
        const subscriptionType =
          session.metadata?.subscriptionType || "individual";
        const platform = session.metadata?.platform || "web";

        if (userId) {
          // Update user in Firestore using admin SDK
          await adminDb.collection("users").doc(userId).update({
            subscriptionStatus: "active",
            subscriptionPlatform: platform,
            stripeCustomerId: session.customer,
            stripeSubscriptionId: subscription.id,
            isPrimaryAccount: true,
          });

          console.log(`Updated subscription for user ${userId} to active`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          await adminDb.collection("users").doc(userId).update({
            subscriptionStatus:
              subscription.status === "active" ? "active" : "inactive",
          });

          console.log(
            `Updated subscription status for user ${userId}: ${subscription.status}`
          );
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          await adminDb.collection("users").doc(userId).update({
            subscriptionStatus: "inactive",
          });

          console.log(`Subscription deleted for user ${userId}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return Response.json({ received: true });
  } catch (error: any) {
    console.error("Error processing webhook:", error);
    return Response.json(
      { error: error.message || "Webhook processing failed" },
      { status: 500 }
    );
  }
}
