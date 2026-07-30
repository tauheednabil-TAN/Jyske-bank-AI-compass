import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted rather than a Google Fonts CDN call, so the app has no
// third-party network dependency at runtime. Subsets carry unicode-range, so a
// DA/EN visitor only ever downloads the ~48 kB latin file.
import "@fontsource-variable/inter";
import "./index.css";
import App from "./App.tsx";

const container = document.getElementById("root");
if (!container) throw new Error("Root element #root not found");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
