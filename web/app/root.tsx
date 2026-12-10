import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { env } from "~/utils/env.server";

export async function loader() {
  // Provide Firebase config to client without using VITE_ env vars
  const firebaseConfig = {
    apiKey: env("FIREBASE_API_KEY"),
    authDomain: env("FIREBASE_AUTH_DOMAIN"),
    projectId: env("FIREBASE_PROJECT_ID"),
    storageBucket: env("FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: env("FIREBASE_MESSAGING_SENDER_ID"),
    appId: env("FIREBASE_APP_ID"),
  };

  return {
    firebaseConfig,
    revenueCatWebApiKey:
      env("REVENUECAT_WEB_API_KEY") || env("REVENUECAT_API_KEY") || "",
  };
}

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Averia+Serif+Libre:ital,wght@0,300;0,400;0,700;1,300;1,400;1,700&family=Source+Serif+Pro:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700&display=swap",
  },
];

import { AuthProvider } from "~/contexts/AuthContext";
import { RevenueCatProvider } from "~/contexts/RevenueCatContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Animal rehabilitation management application" />
        <meta name="theme-color" content="#545A50" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="Bramble" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/png" href="/bramble.png" />
        <link rel="apple-touch-icon" href="/bramble.png" />
        <Meta />
        <Links />
      </head>
      <body>
        {data ? (
          <>
            <script
              dangerouslySetInnerHTML={{
                __html: `window.__FIREBASE_CONFIG__ = ${JSON.stringify(data.firebaseConfig)};`,
              }}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.__REVENUECAT_CONFIG__ = ${JSON.stringify({
                  apiKey: data.revenueCatWebApiKey,
                })};`,
              }}
            />
          </>
        ) : null}
        <AuthProvider>
          <RevenueCatProvider>{children}</RevenueCatProvider>
        </AuthProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
