/** Standalone packages resolve the same asset keys to in-memory blob URLs.
 * A missing embedded file should fail visibly, never silently fall back to a network request. */
declare global {
  interface Window { __MYTHBORNE_ASSETS__?: Readonly<Record<string,string>> }
}
export function assetUrl(path:string):string {
  const bundled=typeof window==='undefined'?undefined:window.__MYTHBORNE_ASSETS__;
  if(!bundled) return path;
  if(!Object.hasOwn(bundled,path)) throw new Error(`Missing packaged asset ${path}`);
  return bundled[path];
}
export async function fetchAsset(path:string):Promise<Response> {
  const response=await fetch(assetUrl(path));
  if(!response.ok) throw new Error(`Asset ${path} returned ${response.status}`);
  return response;
}
