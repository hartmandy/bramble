import { redirect } from "react-router";
import type { Route } from "./+types/_index";
import { getUserFromSession } from "~/utils/session.server";
import { getUser } from "~/services/database.server";
import { VideoLibrary } from "./components/VideoLibrary";
import { FAQSection } from "./components/FAQSection";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Help & Resources - Bramble" },
    { name: "description", content: "FAQs and video tutorials for Bramble" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  return { user };
}

export default function Help({ loaderData }: Route.ComponentProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Help & Resources</h1>
        <p className="text-muted-foreground mt-2">
          Learn how to use Bramble with our video tutorials and frequently asked questions
        </p>
      </div>

      <VideoLibrary />

      <FAQSection />
    </div>
  );
}
