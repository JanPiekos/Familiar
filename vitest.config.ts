import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		include: ["tests/**/*.test.{ts,tsx}"],
		environment: "jsdom",
		maxWorkers: 2,
		env: {
			VITE_SUPABASE_URL: "http://127.0.0.1:54321",
			VITE_SUPABASE_KEY: "test-anon-key",
		},
	},
});
