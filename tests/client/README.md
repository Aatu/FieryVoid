# Client tests

The TypeScript client (`source/public/client-ts/`) is tested against the legacy client (`source/public/client/`): legacy is the reference, and a comparison test checks that the TS code does the same, on data (never screenshots). Run them all with `yarn test`, or one file with `yarn vitest run tests/client/<name>.compare.test.ts`.

## Comparison tests
- **Two worlds:**
  - Legacy side: `createLegacyWorld(files, globals)` (`support/legacyWorld.ts`) runs the real legacy files in a `vm` sandbox, with jQuery and seedrandom.
  - TS side: `loadPortedFiles(files, window)`.
  - Both get the same seeded inputs (`support/random.ts`), and results are compared with `outcome()`/`toPlain()` (`support/plain.ts`), thrown errors, `for...in` keys and function names included.
- **Collaborators that aren't under test:** a recorder per world (`support/recorder.ts`, a proxy that logs every call) built from the same `answers`, sharing the real jQuery and jsdom DOM.
- **Comparing the logs:** `expectSameLog(ts.log, legacy.log, POLICY)` (`support/compare.ts`) compares them through a policy, boundary mode by default:
  - Lookups (`QUERY_VERBS`: get*/is*/has*/can*/..., plus named pure helpers) are inputs and are dropped.
  - Everything else (actions, every `set`) is compared in order.
  - So a test still passes if the TS code calls different internal functions with the same results: a typo-fix rename doesn't fail it.
  - Because lookups are dropped, the outcome has to be visible elsewhere: each step's result, the touched state after each step, the final fixture, the DOM.
  - `FV_LOG_MODE=strict` compares whole logs.
- **Public surface:** tests drive and compare what code outside the file calls by name (`PUBLIC` lists, e.g. `power.compare.test.ts`), not every prototype key.
- **Guards** keep a scenario from going vacuous: enough log entries, key branches reached, both true and false answers.
- **Other helpers:**
  - `support/compare.ts`: `expectSameForAll`, `generate`;
  - `support/fakeThree.ts`, `support/recordingContext.ts`: the renderer;
  - `support/phaseScenario.ts`: phase strategies;
  - `support/reactHarness.ts`: React components (`expectSameComponent(Legacy, Ts, scenario)`; example `reactSettings.compare.test.ts`);
  - `support/classFiles.ts`: the system/weapon class files, listed in `classfiles.compare.test.ts`.
- **Setup the game always does:** e.g. `coordinateConverter.init(1600, 900)`, without which every hex maps to (0,0).

What they're for: the tests rarely found port bugs. They guard upstream syncs (a legacy change fails its test until it's ported) and refactors (a TS change that alters behaviour fails). A bug copied faithfully from legacy passes, so play-testing is still needed.

## Mutation checks: does a test actually bite?
Plant a small deliberate bug in the TS code, run the test, and see whether it fails:
- "Caught" means the test guards that spot.
- "Missed" means it's either equivalent (the change can't alter behaviour) or a scenario gap (the test data never reaches it).

How it was used:
- **On a new or rewritten test**, to prove it can fail at all. This was its best use. In batch 27 every mutation missed, which exposed a harness that wasn't really running the code. Survivors often led to wider scenarios.
- **On code a refactor rewrote**, as a spot-check that the tests reach the edited lines, e.g. a loop that skips its first item, or an index read moved to 0.
- **Less useful as routine:** in the types sessions nearly every mutation was caught, and the same session wrote both the code and the mutations.

Tools:
- `scripts/ts-port/mutate.mjs tests/client/mutations/X.compare.json [--mode boundary|strict|both] [--only text]` runs a saved list (`tests/client/mutations/`).
- Each mutation is applied alone, only that test file is run, and the file is restored and checked afterwards.
- Kinds of mutation:
  - `bug` must be caught;
  - `refactor` is an internal-only change (a rename, an inlined helper) that must pass in boundary mode;
  - `equivalent` is a record only.
- A mutation that can make legacy loop forever can't be run, because a synchronous hang can't be timed out.
- If every mutation misses, check the run with a deliberate throw first.
