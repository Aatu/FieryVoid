/**
 * A stand-in for a child React component, for tests that `vi.mock` a component's children to compare
 * only what the component under test hands them. It renders `<div data-menu="Name" ...>` with its
 * props summarised as attributes (ids of object props, whether they are the very objects the test
 * registered on `window.__menuStubSubjects`, scalar props as strings, the prop names) and renders its
 * children, so buttons a parent nests inside it stay in the DOM.
 */
import * as React from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function menuStub(name: string): React.ComponentType<Any> {
    function MenuStub(props: Any) {
        const subjects = (globalThis as Any).__menuStubSubjects ?? {};
        const attrs: Record<string, string> = { 'data-menu': name, 'data-props': Object.keys(props).sort().join(',') };
        for (const [key, value] of Object.entries(props)) {
            if (key === 'children') continue;
            if (value && typeof value === 'object') {
                attrs[`data-${key.toLowerCase()}`] = `#${String((value as Any).id)}${subjects[key] === value ? ' same' : ' other'}`;
            } else {
                attrs[`data-${key.toLowerCase()}`] = `${typeof value}:${String(value)}`;
            }
        }
        return React.createElement('div', attrs, props.children);
    }
    MenuStub.displayName = name;
    return MenuStub;
}
