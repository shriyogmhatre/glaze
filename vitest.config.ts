import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      SITE_URL: "http://localhost:3001",
      CONVEX_SITE_URL: "https://test.convex.site",
      BETTER_AUTH_SECRET:
        "test-only-glazee-auth-secret-never-use-in-production",
    },
  },
});
