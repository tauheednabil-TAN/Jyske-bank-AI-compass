import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the built bundle also works from a sub-path
  // (GitHub Pages project sites, the AI Studio preview iframe).
  base: "./",
  plugins: [react(), tailwindcss()],
  server: {
    // 0.0.0.0:3000 and a permissive host check are what Google AI Studio's own
    // preview iframe expects when it proxies to this dev server. A CLI flag
    // (e.g. `vite --port 5174 --strictPort`) still overrides these, so this does
    // not change behaviour for anyone launching the server explicitly.
    //
    // Deliberately NOT here: a `define` block inlining `process.env.GEMINI_API_KEY`
    // into the build. That would defeat Vite's VITE_-prefix safety boundary for
    // exactly the env var name /dotnet documents for its own server-side secret
    // — see DECISIONS.md and the comment in src/lib/apiKey.ts.
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
