/** Standalone packages resolve the same asset keys to in-memory blob URLs.
 * A missing embedded file should fail visibly, never silently fall back to a network request. */
declare global {
  interface Window { __MYTHBORNE_ASSETS__?: Readonly<Record<string,string>> }
}
export function assetUrl(path:string):string {
  const bundled=typeof window==='undefined'?undefined:window.__MYTHBORNE_ASSETS__;
  // A URL held in a CSS custom property is resolved relative to the stylesheet
  // that consumes it. Use the document base even for nested public deployments.
  if(!bundled) return typeof document==='undefined' ? path : new URL(path, document.baseURI).href;
  if(!Object.hasOwn(bundled,path)) throw new Error(`Missing packaged asset ${path}`);
  return bundled[path];
}
export async function fetchAsset(path:string):Promise<Response> {
  const response=await fetch(assetUrl(path));
  if(!response.ok) throw new Error(`Asset ${path} returned ${response.status}`);
  return response;
}

// The hand, HUD and WebGL each use the same few PNGs. Share their
// browser image requests even when the host has no persistent HTTP cache.
const printedArt = new Map<string, HTMLImageElement>();
export function printedImage(path: string): HTMLImageElement {
  const url=assetUrl(path);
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
