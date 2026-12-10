import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const config = defineConfig({
	// Keep app dependencies separate from temporary Vite previews.
	cacheDir: "node_modules/.vite/familiar",
	plugins: [
		devtools(),
		tailwindcss(),
		tanstackStart(),
		nitro({ rollupConfig: { external: [/^@sentry\//] } }),
		viteReact(),
	],
	resolve: {
		tsconfigPaths: true,
	},
	build: {
		chunkSizeWarningLimit: 2000,
	},
	optimizeDeps: {
		include: ["@hookform/resolvers/zod", "react-hook-form", "zod", "zod/v4"],
		exclude: [
			// The profile card renderer loads a native Node binary on the server.
			"@napi-rs/canvas",
			"@tanstack/start-server-core",
			"@tanstack/react-start",
			"@tanstack/react-router",
			"@tanstack/router-core",
		],
	},
});

export default config;
