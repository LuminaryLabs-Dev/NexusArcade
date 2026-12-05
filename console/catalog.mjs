const LEGACY_ORIGIN="https://luminarylabs-dev.github.io";
const LEGACY_BASE="/NexusArcade-Games/";
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function composeGames(registered, matrix) {
 const official=registered.map(row=>({...row,kind:"install"}));
 const slugs=new Set(official.map(row=>row.slug));
 const seen=new Set();
 const older=[];
 for(const row of matrix?.games??[]){
  if(!row||!SLUG.test(row.slug)||typeof row.title!=="string"||slugs.has(row.slug)||seen.has(row.slug))continue;
  let url;
  try { url=new URL(row.url); } catch { continue; }
  if(url.origin!==LEGACY_ORIGIN||url.username||url.password||url.search||url.hash||!(url.pathname===LEGACY_BASE+"play/"+row.slug+"/"||url.pathname===LEGACY_BASE+"games/"+row.slug+"/build/index.html"))continue;
  older.push({slug:row.slug,title:row.title,kind:"legacy",url:url.href,description:typeof row.description==="string"?row.description:""});
  seen.add(row.slug);
 }
 return [...official,...older];
}
export const ENGINE_REF="491677d17082ef5567eb3368b629e4f5b2468bfd";
export function nativeEntry(d,manifest,safePath) {
 if(!d||d.schemaVersion!==1||d.id!==manifest.id||d.version!==manifest.version||!Array.isArray(d.scenes)||!Array.isArray(d.requiredCapabilities)||d.requiredCapabilities.length!==1||d.requiredCapabilities[0]!=="configured-scene")throw Error("Unsupported native game descriptor");
 const start=safePath(d.startScene,"startScene");
 if(!d.scenes.includes(start)||!start.endsWith(".json")||!manifest.files.some(f=>f.path===start))throw Error("Native scene is not covered by the install manifest");
 return start;
}
export function nativeData(d) {
 if(d?.sceneFormat!=="nexusengine.configured-scene/1"||d.engine?.repository!=="LuminaryLabs-Dev/NexusEngine"||d.engine.ref!==ENGINE_REF||!d.packet||!d.settings)throw Error("This scene requires a different Nexus Engine build");
 return d;
}
