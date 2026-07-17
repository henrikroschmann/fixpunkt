import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ command }) => ({
  // GitHub Pages serves this repository below /fixpunkt/; local Vite stays at root.
  base: command === "serve" ? "/" : "/fixpunkt/",
  plugins: [react(), VitePWA({
    registerType: "prompt",
    manifest: {
      name: "Fixpunkt",
      short_name: "Fixpunkt",
      description: "A calm local Markdown reader.",
      theme_color: "#080808",
      background_color: "#080808",
      display: "standalone",
      icons: [
        { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        { src: "maskable-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      ],
    },
    // Relative to the service worker scope, so Pages deployments work under /fixpunkt/.
    workbox: { navigateFallback: "index.html" },
  })],
  test: {
    environment: "jsdom",
    setupFiles: "./src/tests/setup.ts",
  },
}));
