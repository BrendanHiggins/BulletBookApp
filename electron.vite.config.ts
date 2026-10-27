import { defineConfig } from "electron-vite";
import solid from "vite-plugin-solid";
import { resolve } from "path";

export default defineConfig({
  main: {
    build: {
      outDir: "out-electron/main",
      rollupOptions: { input: { index: resolve(__dirname, "electron/main.ts") } },
    },
  },
  preload: {
    build: {
      outDir: "out-electron/preload",
      rollupOptions: { input: { index: resolve(__dirname, "electron/preload.ts") } },
    },
  },
  renderer: {
    root: resolve(__dirname, "renderer"),
    resolve: {
      alias: {
        "@": resolve(__dirname, "renderer/src"),
        "@shared": resolve(__dirname, "shared"),
      },
    },
    plugins: [solid()],
    css: { postcss: resolve(__dirname) },
    build: {
      outDir: resolve(__dirname, "out-electron/renderer"),
      rollupOptions: { input: { index: resolve(__dirname, "renderer/index.html") } },
    },
  },
});
