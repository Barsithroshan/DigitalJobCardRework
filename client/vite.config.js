import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  base: "./",

  server: {
    host: "0.0.0.0",
    port: 5173,

    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true
      }
    }
  },

  build: {
    outDir: mode === "mobile" ? "mobile-dist" : "renderer-dist",
    emptyOutDir: true
  }
}));