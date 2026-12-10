import { defineConfig } from 'vitest/config';
import { jsxInJs, legacyReact } from './scripts/vite-react.mjs';

// Client tests (.claude/skills/ts-port/SKILL.md section 4). The legacy side of the comparison tests is the
// frozen copy in tests/client/legacy (the legacy client was retired in 2026-12).
export default defineConfig({
    // React comparison tests (Phase 4) import the legacy components (.js with JSX) as
    // `legacyReact/...` or directly; the legacy side stays all legacy.
    plugins: [jsxInJs(/tests\/client\/legacy\/client\/UI\/reactJs\/.*\.js$/), legacyReact()],
    oxc: { jsx: { runtime: 'automatic' } },
    test: {
        environment: 'jsdom',
        include: ['tests/client/**/*.test.ts', 'tests/client/**/*.test.tsx'],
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
