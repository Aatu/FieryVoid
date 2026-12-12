# Client tests

The TypeScript client (`source/public/client-ts/`) is tested on data (never screenshots) against **recorded results** (`tests/client/data/recorded/`). Run them all with `yarn test`, or one file with `yarn vitest run tests/client/<name>.compare.test.ts`.

History: the tests were written as comparison tests against the legacy client (legacy was the reference, the TS code had to do the same). When the legacy client was retired (2026-12) every test was converted to recordings of what the comparison answered, and the frozen legacy copy (`tests/client/legacy/`) was deleted. File names (`*.compare.test.ts`) and the seeded scenarios are unchanged.

## Recordings
- `support/recorded.ts`:
  - `expectRecorded(value, name)`: the value against `data/recorded/<name>.json`, one array entry (or object key) per line.
  - `expectRecordedForAll(name, inputs, fn, shown)`: a sweep; the first `shown` outcomes written out, the rest as a count and a SHA-256.
- **After a deliberate change** that alters a recorded answer: `npx vitest run tests/client/<file> --update` (the flag AFTER the file, so only that file's recordings are rewritten), then read the diff of `data/recorded/` before committing. If only a digest changed, raise `shown` for a run to see where.
- In CI (`CI=1`) a missing recording fails instead of being written.

## How the scenarios are built
- **The TS world:** `loadPortedFiles(files, window)` publishes the ported files on the test's window, as the page does; `support/pageGlobals.ts` loads the page's jQuery and seedrandom.
- **Seeded inputs** (`support/random.ts`); results go through `outcome()`/`toPlain()` (`support/plain.ts`), thrown errors, `for...in` keys and function names included.
- **Collaborators that aren't under test:** recorders (`support/recorder.ts`, a proxy that logs every call) built from `answers`, on the real jQuery and jsdom DOM.
- **Public surface:** tests drive what code outside the file calls by name (`PUBLIC` lists, e.g. `power.compare.test.ts`), not every prototype key.
- **Guards** keep a scenario from going vacuous: enough log entries, key branches reached, both true and false answers.
- **Other helpers:**
  - `support/fakeThree.ts`, `support/recordingContext.ts`: the renderer;
  - `support/phaseScenario.ts`: phase strategies;
  - `support/reactHarness.ts`: React components (`runComponent`);
  - `support/classFiles.ts`: the system/weapon class files, listed in `classfiles.compare.test.ts` (their global names in `data/classFileNames.json`, read from the legacy files before they were deleted).
- **Setup the game always does:** e.g. `coordinateConverter.init(1600, 900)`, without which every hex maps to (0,0).

What they're for: they guard refactors (a TS change that alters behaviour fails). A bug the recording captured passes, so play-testing is still needed.

## Mutation checks: does a test actually bite?
Plant a small deliberate bug in the TS code, run the test, and see whether it fails:
- "Caught" means the test guards that spot.
- "Missed" means it's either equivalent (the change can't alter behaviour) or a scenario gap (the test data never reaches it).

How it was used:
- **On a new or rewritten test**, to prove it can fail at all. This was its best use. In batch 27 every mutation missed, which exposed a harness that wasn't really running the code. Survivors often led to wider scenarios.
- **On code a refactor rewrote**, as a spot-check that the tests reach the edited lines, e.g. a loop that skips its first item, or an index read moved to 0.
- **Less useful as routine:** in the types sessions nearly every mutation was caught, and the same session wrote both the code and the mutations.

Tools:
- `scripts/ts-port/mutate.mjs tests/client/mutations/X.compare.json [--mode boundary|strict|both] [--only text]` runs a saved list (`tests/client/mutations/`); strict mode sets `FV_LOG_MODE=strict` (`support/recorder.ts`).
- Each mutation is applied alone, only that test file is run, and the file is restored and checked afterwards.
- Kinds of mutation:
  - `bug` must be caught;
  - `refactor` is an internal-only change (a rename, an inlined helper) that must pass in boundary mode;
  - `equivalent` is a record only.
- A mutation that can make the code loop forever can't be run, because a synchronous hang can't be timed out.
- If every mutation misses, check the run with a deliberate throw first.
