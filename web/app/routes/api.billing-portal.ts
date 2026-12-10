import type { Route } from "./+types/api.billing-portal";

export async function action({ request }: Route.ActionArgs) {
  const { getUserFromSession } = await import("~/utils/session.server");
  const { adminDb } = await import("~/config/firebase.server");
  const { createBillingPortalSession } = await import(
    "~/services/checkout.server"
  );

  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const userDoc = await adminDb.collection("users").doc(sessionUser.uid).get();
  const customerId = userDoc.data()?.stripeCustomerId;

  if (!customerId) {
    return Response.json(
      { error: "No Stripe customer on file" },
      { status: 400 }
    );
  }

  try {
    const url = await createBillingPortalSession({ customerId });
    return Response.json({ url });
  } catch (error: any) {
    console.error("Failed to create billing portal session:", error);
    return Response.json(
      { error: error.message || "Failed to open billing portal" },
      { status: 500 }
    );
  }
}
