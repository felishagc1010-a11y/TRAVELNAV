import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react-vendor";
          if (/node_modules\/(react-router|@remix-run)\//.test(id)) return "router-vendor";
          if (/node_modules\/(recharts|d3-)/.test(id)) return "charts-vendor";
          if (/node_modules\/(bootstrap|bootstrap-icons)\//.test(id)) return "ui-vendor";
          return undefined;
        }
      }
    }
  }
});
