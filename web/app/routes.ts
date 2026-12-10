import {
  type RouteConfig,
  index,
  route,
  layout,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("signup", "routes/signup.tsx"),
  // Center-only invitation flow — disabled for individual-only launch; uncomment to re-enable
  // route("accept-invitation", "routes/accept-invitation.tsx"),
  route("logout", "routes/logout.tsx"),
  route("help", "routes/help.tsx"),
  route("subscribe", "routes/subscribe.tsx"),
  route("checkout-success", "routes/checkout-success.tsx"),
  route("api/get-animal-logs", "routes/api.get-animal-logs.ts"),
  route("api/firebase-config", "routes/api.firebase-config.ts"),
  route("api/stripe-webhook", "services/api.stripe-webhook.ts"),
  route("api/billing-portal", "routes/api.billing-portal.ts"),
  layout("components/dashboard-layout.tsx", [
    route("dashboard", "routes/dashboard/_index.tsx"),
    route("dashboard/animals/:id", "routes/dashboard/animals/$id.tsx"),
    route("dashboard/animals/:id/log", "routes/dashboard/animals/$id.log.tsx"),
    // Center-only routes — disabled for individual-only launch; uncomment to re-enable
    // route(
    //   "dashboard/center-animals/:id",
    //   "routes/dashboard/center-animals/$id.tsx",
    // ),
    // route(
    //   "dashboard/center-animals/:id/log",
    //   "routes/dashboard/center-animals/$id.log.tsx",
    // ),
    route("dashboard/schedule", "routes/dashboard/schedule/_index.tsx"),
    // route("dashboard/docs", "routes/dashboard/docs/_index.tsx"),
    // route("dashboard/in-need", "routes/dashboard/in-need/_index.tsx"),
    // route("dashboard/in-need/create", "routes/dashboard/in-need/create.tsx"),
    // route("dashboard/in-need/:id", "routes/dashboard/in-need/$id.tsx"),
    // route("dashboard/chat", "routes/dashboard/chat/_index.tsx"),
    route("dashboard/profile", "routes/dashboard/profile/_index.tsx"),
    route("dashboard/help", "routes/dashboard/help/_index.tsx"),
    // route("dashboard/admin", "routes/dashboard/admin/_index.tsx"),
    // route(
    //   "dashboard/admin/invitations",
    //   "routes/dashboard/admin/admin.invitations.tsx",
    // ),
    // route(
    //   "dashboard/admin/foster-invitations",
    //   "routes/dashboard/admin/admin.foster-invitations.tsx",
    // ),
  ]),
] satisfies RouteConfig;
