# TypeScript Client: Types to Check

The types are built from how the old client USES the data (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): the old client is treated as gospel, even where its usage looks illogical. This file collects the type-level findings to check later - mixed value types (`number | string` ids), sentinel values (`iniative: "N/A" | number`), fields that usage and the real game JSON disagree on, guessed (`// provisional`) types, and casts added because a type would otherwise have forced a code change. Each entry matches a greppable `// TYPE-ODDITY: …` comment in the code.

Possible bugs, bad patterns and illogical code go to TYPESCRIPT_CLIENT_REFACTOR.md instead. Append only; don't read this file otherwise.

- gamelobby.ts: gamelobby.php's inline-script lexicals `cachedFleets`, `fleetDropdownList`, `fleetDropdownButton` are ambient `declare`s typed `Any` (`// TYPE-ODDITY:` at the top of the file); `slot.lastphase` arrives as a number or a string (compared with `>= "-2"`).
- Fire orders (survey 2026-12-01): `ships[].systems[].fireOrders[].x` / `.y` arrive as numeric strings (118) or integers (56). Type them `number | string` (or the hex-target sentinel the code uses) in the fire-order session, with a `// TYPE-ODDITY:` note where the client compares them.
