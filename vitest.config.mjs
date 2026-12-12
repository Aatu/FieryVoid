import { defineConfig } from 'vitest/config';

// Client tests (tests/client/README.md): the TS client checked against recorded results (tests/client/data/recorded).
export default defineConfig({
    oxc: { jsx: { runtime: 'automatic' } },
    test: {
        environment: 'jsdom',
        include: ['tests/client/**/*.test.ts', 'tests/client/**/*.test.tsx'],
        // Some seeded scenario tests take seconds alone; under full-suite parallel load some crossed the 5 s default.
        // Generous, so a real hang still fails.
        testTimeout: 20000,
        // A texture that fails to load leaves a rejected promise nobody handles - in webglSprite (as in the
        // legacy original). sprites.compare.test.ts triggers that on
        // purpose with this exact error; every other unhandled error still fails the run.
        onUnhandledError(error) {
            if (error && error.message === 'FAKE_TEXTURE_LOAD_FAILURE') return false;
        }
    }
});
