import { defineConfig } from "vitest/config";
import solid from "vite-plugin-solid";
import { resolve } from "path";

export default defineConfig({
  plugins: [solid()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "renderer/src"),
      "@shared": resolve(__dirname, "shared"),
    },
  },
  test: {
    environment: "node",
    server: {
      deps: {
        inline: [/solid-js/, /lucide-solid/],
      },
    },
  },
});
