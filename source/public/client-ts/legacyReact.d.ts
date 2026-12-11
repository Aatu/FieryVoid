// Legacy React modules imported as `legacyReact/<path>` (scripts/vite-react.mjs resolves them to
// client/UI/reactJs/<path>.js). Since React batch 12 every one is ported and only the comparison
// tests import them (the legacy side); untyped.
declare module 'legacyReact/*' {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const legacyModule: any;
    export default legacyModule;
}
