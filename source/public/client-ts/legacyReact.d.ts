// Still-legacy React modules a ported .tsx imports as `legacyReact/<path>` (scripts/vite-react.mjs
// resolves them to client/UI/reactJs/<path>.js). Untyped until the module itself is ported, then
// the import moves to the twin. Add a named export here when a ported file needs one.
declare module 'legacyReact/*' {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const legacyModule: any;
    export default legacyModule;
}
