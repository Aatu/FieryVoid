// Generates tools/wire/wire.schema.json from tools/wire/wire-types.ts with ts-json-schema-generator (pinned in
// package.json). The TS types are the single source of truth; this file only sets the generator's options.
//   node tools/wire/schema.mjs
import { createGenerator } from 'ts-json-schema-generator';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const roots = ['WireGameData', 'WireShip', 'WireBlueprint', 'WireSystem', 'WireCraft'];
const definitions = {};
for (const type of roots) {
    const schema = createGenerator({
        path: path.join(here, 'wire-types.ts'),
        tsconfig: path.join(here, 'tsconfig.json'),
        type,
        expose: 'export',
        topRef: true,
        skipTypeCheck: true,
        additionalProperties: true, // the types list what the client reads; extra server fields are not a mismatch
        functions: 'hide', // the model interfaces' methods (Ship, ShipSystem) are not on the wire
        jsDoc: 'none',
    }).createSchema(type);
    Object.assign(definitions, schema.definitions);
}
writeFileSync(path.join(here, 'wire.schema.json'), JSON.stringify({ $schema: 'http://json-schema.org/draft-07/schema#', definitions }, null, 1) + '\n');
console.log(`wire.schema.json: ${Object.keys(definitions).length} definitions`);
