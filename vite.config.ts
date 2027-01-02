// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const supabaseUrl = "https://bhjxuvoygobxzejmbyyv.supabase.co";
const supabasePublishableKey = "sb_publishable_50CbJzaJuXXdPp7MoUdZUQ_CLSoEq5i";

export default defineConfig({
  // The browser bundle needs these public values at build time. Wrangler vars alone
  // are only available to the Worker runtime and are not exposed to browser JavaScript.
  vite: {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(supabasePublishableKey),
    },
  },
  // Keep the Supabase public runtime configuration in Nitro's generated Wrangler config.
  // These are public project settings, not service-role credentials.
  nitro: {
    cloudflare: {
      wrangler: {
        vars: {
          SUPABASE_URL: supabaseUrl,
          SUPABASE_PUBLISHABLE_KEY: supabasePublishableKey,
        },
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
