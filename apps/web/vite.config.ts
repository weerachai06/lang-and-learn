import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // New enough to keep light-dark() as written instead of a media-query imitation of it.
  build: { cssTarget: ["chrome123", "firefox120", "safari17.5"] },
});
