import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app/App";
import "./styles/foundation.css";

const updateServiceWorker = registerSW({
  onNeedRefresh() {
    if (window.confirm("A Fixpunkt update is ready. Reload now?")) void updateServiceWorker(true);
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
