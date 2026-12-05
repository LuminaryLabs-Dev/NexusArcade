import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {composeGames,ENGINE_REF,nativeEntry,nativeData} from "../console/catalog.mjs";
import {assertSafeRelativePath} from "../src/core/paths.mjs";
test("console shows all fixture links, prioritizes registered titles, and excludes foreign legacy destinations",()=>{
 const matrix=JSON.parse(readFileSync(new URL("../console/legacy.json",import.meta.url)));
 assert.equal(composeGames([],matrix).length,74);
 const title={id:"NXA-000004",slug:"chroma-break",title:"Chroma Break"};
 const merged=composeGames([title],{games:[...matrix.games,{slug:"bogus",title:"wrong",url:"https://example.org/wrong/"}]});
 assert.equal(merged.length,74);assert.equal(merged[0].kind,"install");assert.equal(merged.filter(x=>x.slug==="chroma-break").length,1);
 assert(!merged.some(x=>x.slug==="bogus"));
});
test("native path is manifest-covered, limited to the pinned Engine and never executes HTML",()=>{
 const m={id:"NXA-000089",version:"0.1.0",files:[{path:"scene.json"}]};
 const d={schemaVersion:1,id:m.id,version:m.version,scenes:["scene.json"],startScene:"scene.json",requiredCapabilities:["configured-scene"]};
 assert.equal(nativeEntry(d,m,assertSafeRelativePath),"scene.json");
 for(const bad of [{...d,id:"NXA-000088"},{...d,startScene:"../scene.json"},{...d,startScene:"unlisted.json",scenes:["unlisted.json"]},{...d,requiredCapabilities:["browser-html"]}])assert.throws(()=>nativeEntry(bad,m,assertSafeRelativePath));
 const g={sceneFormat:"nexusengine.configured-scene/1",engine:{repository:"LuminaryLabs-Dev/NexusEngine",ref:ENGINE_REF},packet:{},settings:{}};
 assert.equal(nativeData(g),g);
 assert.throws(()=>nativeData({...g,engine:{...g.engine,ref:"main"}}));
});
import {virtualGamePath} from "../src/core/paths.mjs";
import {parseRuntimeRequest} from "../src/browser/service-worker-handler.mjs";
test("root development and Pages project scope produce same-origin runtime requests",()=>{
 const m={id:"NXA-000015",version:"0.1.0",entry:"index.html"};
 for(const scope of ["/","/NexusArcade/"]){
  const url=virtualGamePath(scope,m);
  assert.equal(url,scope+"runtime/NXA-000015/0.1.0/index.html");
  assert.equal(parseRuntimeRequest("https://example.test"+url,scope).id,m.id);
 }
});
