import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // `npm run dev:api` serves the Worker (API and photos); Vite forwards to it.
  server: { port: 5175, proxy: {
    "/api": { target: "http://localhost:8787", changeOrigin: false },
    "/media": { target: "http://localhost:8787", changeOrigin: false },
  } },
});
