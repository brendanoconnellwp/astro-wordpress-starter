import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
// import node from "@astrojs/node";

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
  // Uncomment for SSR / on-demand rendering:
  // adapter: node({ mode: "standalone" }),
  // output: "server",
});
