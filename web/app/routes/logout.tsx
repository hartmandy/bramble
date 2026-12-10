import { redirect } from "react-router";
import type { Route } from "./+types/logout";
import { createLogoutCookieHeader } from "../utils/session.server";

export async function loader({ request }: Route.LoaderArgs) {
  return redirect("/", {
    headers: {
      "Set-Cookie": createLogoutCookieHeader(),
    },
  });
}

export default function Logout() {
  return null;
}
