/** Standalone packages resolve the same asset keys to in-memory blob URLs.
 * A missing embedded file should fail visibly, never silently fall back to a network request. */
declare global {
  interface Window { __MYTHBORNE_ASSETS__?: Readonly<Record<string,string>> }
}
// Track resolved URLs of reusable UI/scene sheets (excluding rotating battle oaths)
// so both web URLs and offline blob: URLs can be retained once loaded by the browser.
const knownUiUrls = new Set<string>();
function trackUiUrl(path: string, url: string) {
  if ((path.includes('/ui/') || path.includes('/scenes/')) && !path.includes('/oaths/')) {
    knownUiUrls.add(url);
  }
}

export function assetUrl(path:string):string {
  const bundled=typeof window==='undefined'?undefined:window.__MYTHBORNE_ASSETS__;
  // A URL held in a CSS custom property is resolved relative to the stylesheet
  // that consumes it. Use the document base even for nested public deployments.
  if(!bundled) {
    const resolved = typeof document==='undefined' ? path : new URL(path, document.baseURI).href;
    trackUiUrl(path, resolved);
    return resolved;
  }
  if(!Object.hasOwn(bundled,path)) throw new Error(`Missing packaged asset ${path}`);
  const resolved = bundled[path];
  trackUiUrl(path, resolved);
  return resolved;
}
export async function fetchAsset(path:string):Promise<Response> {
  const response=await fetch(assetUrl(path));
  if(!response.ok) throw new Error(`Asset ${path} returned ${response.status}`);
  return response;
}

// The hand, HUD and WebGL each use the same few PNGs. Share their
// browser image requests even when the host has no persistent HTTP cache.
const printedArt = new Map<string, HTMLImageElement>();
function retainUrl(url: string): HTMLImageElement {
  let img=printedArt.get(url);
  if (!img) {
    img=new Image();
    img.decoding='async';
    img.onerror=()=>printedArt.delete(url);
    img.src=url;
    printedArt.set(url,img);
  }
  return img;
}
export function printedImage(path: string): HTMLImageElement {
  return retainUrl(assetUrl(path));
}

/** Retain already-loaded CSS/UI image resources before replacing a screen DOM.
 * Prevents Blink MemoryCache / CppGC.CustomCallbacksProcessing from synchronously
 * evicting ~15 large UI spritesheets mid-battle (~80-95ms pause on 4x mobile CPU).
 * Never fetches unseen assets: only retains URLs already present in ResourceTiming. */
export function retainLoadedUiArt(): number {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function' || typeof Image === 'undefined') {
    return 0;
  }
  let added = 0;
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.initiatorType !== 'css' && entry.initiatorType !== 'img') continue;
    const url = entry.name;
    if (!url || printedArt.has(url)) continue;
    const retainable = knownUiUrls.has(url) || (/\.(?:png|webp|svg)(?:$|\?)/i.test(url) && !url.includes('/oaths/'));
    if (!retainable) continue;
    retainUrl(url);
    added++;
  }
  return added;
}

export function retainedArtCount(): number {
  return printedArt.size;
}
