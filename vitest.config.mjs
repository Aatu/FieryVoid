import { defineConfig } from 'vitest/config';

// Client tests (TYPESCRIPT_CLIENT_PLAN.md section 4). Kept apart from vite.config.mjs so the
// legacy UI bundle's library-mode build settings don't leak into the test run.
export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/client/**/*.test.ts'],
        // The guard tests replay every scenario through legacy (~2 s each alone); under full-suite parallel load some
        // crossed the 5 s default (types sessions 12-13). Generous, so a real hang still fails.
        testTimeout: 20000,
        // A texture that fails to load leaves a rejected promise nobody handles - in the legacy
        // webglSprite and, faithfully, in its port. sprites.compare.test.ts triggers that on
        // purpose with this exact error; every other unhandled error still fails the run.
        onUnhandledError(error) {
            if (error && error.message === 'FAKE_TEXTURE_LOAD_FAILURE') return false;
        }
    }
});
