import { defineConfig } from 'vitest/config';

// Client tests (TYPESCRIPT_CLIENT_PLAN.md section 4). Kept apart from vite.config.mjs so the
// legacy UI bundle's library-mode build settings don't leak into the test run.
export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/client/**/*.test.ts']
    }
});
