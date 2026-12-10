import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    tailwindcss(),
    reactRouter(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
  ],
  ssr: {
    // Keep firebase-admin external so credentials read process.env at runtime on Vercel
    external: ["firebase-admin"],
  },
  optimizeDeps: {
    // firebase-admin is server-only; pre-bundling it for the client causes broken chunks
    exclude: ["firebase-admin"],
    include: [
      "firebase/app",
      "firebase/auth",
      "firebase/firestore",
      "firebase/storage",
    ],
  },
});
