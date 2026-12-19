/* AssetManager.getSmartImagePath for an image drawn as a CSS BACKGROUND (system and fighter icons, the ship window's art).

   getSmartImagePath swaps .png/.jpg for .webp where the browser supports it, and AssetManager's global error listener puts
   the original back when an <img> fails - but a CSS background raises no error event, so a missing .webp left an empty
   square (2026-12-20: every system icon on the testTwo instance, where the .webp files had not been made). Here the first
   request for each .webp also loads it into an Image() - the browser's cache serves the CSS background the same bytes, so
   nothing is fetched twice - and if that fails the path is remembered as missing: from then on this answers with the
   original image, and the components that subscribed (onSmartBackgroundFallback) re-render to pick it up. */

const missing = new Set<string>();
const probed = new Set<string>();
const listeners = new Set<() => void>();

/* The original image for $smart, the .webp URL getSmartImagePath made from $path: its first ".webp" put back to $path's own
   extension (getSmartImagePath replaced the first ".png"/".jpg"/".jpeg"), the cache-busting query kept. */
export function originalFor(path: string, smart: string): string {
    const ext = /\.(png|jpe?g)$/i.exec(path.split('?')[0] ?? path);
    return ext ? smart.replace('.webp', ext[0]) : smart;
}

export function smartBackground(path: string): string;
export function smartBackground(path: string | undefined): string | undefined;
export function smartBackground(path: string | undefined): string | undefined {
    if (!window.AssetManager) return path;
    const smart = window.AssetManager.getSmartImagePath(path); //even an undefined path, as the components always asked it
    if (path === undefined) return smart;
    if (typeof smart !== 'string' || (smart.split('?')[0] ?? smart).toLowerCase().indexOf('.webp') === -1 || smart === path) return smart;
    if (missing.has(smart)) return originalFor(path, smart);
    if (!probed.has(smart) && typeof Image !== 'undefined') {
        probed.add(smart);
        const probe = new Image();
        probe.onerror = () => {
            missing.add(smart);
            listeners.forEach(listener => listener());
        };
        probe.src = smart;
    }
    return smart;
}

/* Calls $listener whenever a .webp turns out missing; returns the unsubscribe. */
export function onSmartBackgroundFallback(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

//tests only
export function resetSmartBackground(): void {
    missing.clear();
    probed.clear();
    listeners.clear();
}
