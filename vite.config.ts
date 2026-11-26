import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf-8"));

export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  build: {
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "vanpanel.js" },
    rollupOptions: { external: [] },
  },
  test: { environment: "happy-dom" },
});
