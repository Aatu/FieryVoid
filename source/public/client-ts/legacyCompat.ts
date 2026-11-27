/**
 * Helpers that keep ported TS code observably identical to the legacy JS it replaces
 * (TYPESCRIPT_CLIENT_PLAN.md, incremental swapping). Unported legacy code keeps running against
 * the TS objects, so anything it could notice has to match, not just return values.
 */

/**
 * Make a class's prototype look like a legacy `Foo.prototype.bar = function () {}` prototype.
 *
 * ES class methods are non-enumerable, but methods assigned onto a legacy prototype are
 * enumerable. That shows up in `for...in` and in jQuery's `$.extend`, which walk inherited
 * enumerable properties. This redefines the listed prototype properties as enumerable, writable
 * and configurable, in the given order, so that `for...in` over an instance lists them exactly as
 * the legacy prototype did. `constructor` stays non-enumerable, as it was on the legacy prototype.
 *
 * `order` must name every own prototype property except `constructor`, in the legacy file's
 * assignment order. Throws if it doesn't, so a method added later can't be silently forgotten.
 */
export function legacyPrototype(cls: { prototype: object }, order: readonly string[]): void {
    const proto = cls.prototype;
    const actual = Object.getOwnPropertyNames(proto).filter((name) => name !== 'constructor');
    const missing = actual.filter((name) => !order.includes(name));
    const unknown = order.filter((name) => !actual.includes(name));
    if (missing.length > 0 || unknown.length > 0) {
        throw new Error(
            `legacyPrototype: order list out of date (missing: ${missing.join(', ') || '-'}; unknown: ${unknown.join(', ') || '-'})`
        );
    }

    for (const name of order) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, name);
        if (!descriptor) continue;
        delete (proto as Record<string, unknown>)[name];
        Object.defineProperty(proto, name, {
            value: descriptor.value,
            enumerable: true,
            writable: true,
            configurable: true
        });
    }
}
