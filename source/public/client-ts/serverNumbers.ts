/**
 * ts-client-fixes: game data from the server carries some integers as strings (most likely because DBManager reads
 * rows through mysqli without MYSQLI_OPT_INT_AND_FLOAT_NATIVE, so every column comes back a string). The client then
 * compares them loosely in one place and strictly in the next: a string turn drops a ship out of one check but not
 * its neighbour, team '1' never matches 1, and boost amounts concatenate.
 *
 * normaliseServerNumbers converts them once, when the client takes the data in (gamedata.parseServerData), in place:
 * under the keys below, at any depth, a string that is a plain integer ("12", "-1") becomes that number, also inside
 * an array under such a key. Anything else is left as it is: "1_2_3" fire-order ids, "null" coordinates, "move"
 * types, numbers already, objects.
 * ⚠ MIRROR: tests/client/support/legacyFixes.ts carries the same function into the legacy gamedata.js.
 */
export const SERVER_NUMBER_KEYS: readonly string[] = [
    // who and when
    'id', 'gameid', 'turn', 'phase', 'activeship', 'forPlayer', 'thisplayer', 'team', 'slot', 'slotid', 'userid', 'playerid',
    'deploysOnTurn', 'turnDeployed', 'startTurn', 'removedTurn', 'dockTurn',
    // references between objects
    'shipid', 'shipId', 'systemid', 'systemId', 'shooterid', 'targetid', 'targetId', 'weaponid', 'calledid', 'fireorderid',
    'parentId', 'flightid', 'location', 'resolutionOrder',
    // power, fire, damage
    'type', 'amount', 'firingMode', 'shots', 'shotshit', 'shotsintercepted', 'intercepted', 'damage', 'armour',
    'turnsloaded', 'priority', 'repairPriority',
    // movement and initiative
    'speed', 'facing', 'heading', 'iniative', 'unmodifiedIniative', 'turndelay', 'value', 'q', 'r'
];

const KEYS = new Set(SERVER_NUMBER_KEYS);
const INTEGER = /^-?\d+$/;

const toNumber = (v: unknown): unknown => (typeof v === 'string' && INTEGER.test(v) ? Number(v) : v);

/** Convert, in place, the integer strings under SERVER_NUMBER_KEYS anywhere in `data`; returns `data`. */
export function normaliseServerNumbers<T>(data: T): T {
    const seen = new Set<object>();
    const walk = (node: unknown): void => {
        if (node === null || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        const obj = node as Record<string, unknown>;
        for (const key of Object.keys(obj)) {
            const v = obj[key];
            if (KEYS.has(key)) {
                if (typeof v === 'string') { obj[key] = toNumber(v); continue; }
                if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = toNumber(v[i]); }
            }
            walk(v);
        }
    };
    walk(data);
    return data;
}

/**
 * A server field that PHP sends as null until it is set (`$turnsloaded = null`, an arc-less system's startArc...), read
 * the way JS arithmetic and comparison read it: null is 0. undefined (a field the object lacks) is left alone, so it
 * still makes NaN in arithmetic and fails comparisons, exactly as before the wire types admitted the null.
 */
export function nullAsZero<T>(value: T | null): T | 0 {
    return value === null ? 0 : value;
}
