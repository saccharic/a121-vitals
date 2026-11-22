import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const noticesFile = "THIRD_PARTY_NOTICES.md";

export default defineConfig({
  // Plotly's browser dependencies use the Node-style global name.
  define: { global: "globalThis" },
  plugins: [
    react(),
    {
      name: "supplement-third-party-notices",
      apply: "build",
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const notices = bundle[noticesFile];
          if (notices?.type !== "asset" || typeof notices.source !== "string") {
            this.error(`Vite did not generate ${noticesFile}`);
          }
          const supplement = new URL(
            "./src/supplemental-licenses.md",
            import.meta.url,
          );
          notices.source += `\n${readFileSync(supplement, "utf8")}`;
        },
      },
    },
  ],
  build: {
    license: { fileName: noticesFile },
    rolldownOptions: { output: { comments: { legal: true } } },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8000" },
  },
});
