import {composeGames,nativeEntry,nativeData} from "./catalog.mjs";
const $=id=>document.getElementById(id);
const scope=new URL("../",import.meta.url);
const ui={tiles:$("tiles"),play:$("play"),stage:$("stage"),title:$("game-title"),note:$("catalog-note"),connection:$("connection"),count:$("count"),status:$("play-status"),filter:$("filter"),restart:$("restart-play"),back:$("back")};
let kit,library,games=[],uiMode="catalog",previous=null,active=null,instance=null,attempt=0,controller=null,tail=Promise.resolve(),workerReady=null;
const make=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
const status=t=>{ui.status.textContent=t;};
function unpack(){return import("../dist/browser/nexus-arcade.mjs");}
function routePicker(){
 const url=new URL(location.href);
 return url.searchParams.get("game");
}
function setRoute(slug){
 const u=new URL(location.href);
 if(slug)u.searchParams.set("game",slug);else u.searchParams.delete("game");
 history.replaceState(null,"",u);
}
function render(){
 const q=ui.filter.value.trim().toLocaleLowerCase();
 const filtered=games.filter(g=>`${g.title} ${g.slug} ${g.id??""}`.toLocaleLowerCase().includes(q));
 ui.count.textContent=`${filtered.length} / ${games.length}`;
 const fr=document.createDocumentFragment();
 for(const g of filtered){
  const l=document.createElement("li"), c=make(g.kind==="install"?"button":"a","");
  c.className="tile "+(g.kind==="install"?"registered":"legacy");
  c.dataset.tone=String([...g.slug].reduce((n,x)=>n+x.charCodeAt(0),0)%5);
  if(g.kind==="install"){
   c.type="button";c.addEventListener("click",()=>open(g,c));
  }else{
   c.href=g.url;
  }
  c.append(Object.assign(make("span",g.id??"ARCHIVE"),{className:"num"}),make("strong",g.title),Object.assign(make("span",g.kind==="install"?"PLAY WITH INSTALLER":"PLAY ON ORIGINAL PAGE"),{className:"tag"}));
  l.append(c);fr.append(l);
 }
 ui.tiles.replaceChildren(fr);
 ui.note.textContent=filtered.length?"":games.length?"No games match that search.":"No games are available yet.";
}
function dispose(){
 instance?.dispose?.();instance=null;ui.stage.replaceChildren();active=null;ui.restart.disabled=true;
}
function close(){
 attempt++;controller?.abort();controller=null;dispose();uiMode="catalog";
 ui.play.hidden=true;document.querySelector(".library").hidden=false;document.querySelector(".hero").hidden=false;
 setRoute(null);status("");previous?.focus();
}
async function controlled(){
 if(!("serviceWorker" in navigator)||!("caches" in globalThis)||!globalThis.crypto?.subtle)throw Error("A supported secure browser is required for verified installs.");
 if(!workerReady)workerReady=(async()=>{
  const reg=await navigator.serviceWorker.register(new URL("sw.mjs",scope),{scope:scope.pathname,type:"module"});
  if(reg.scope!==scope.href)throw Error("Incorrect console service worker scope.");
  if(navigator.serviceWorker.controller?.scriptURL===new URL("sw.mjs",scope).href)return;
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{clear();reject(Error("Console cache is not ready. Reload the page and retry."));},7000);
   const check=()=>{if(navigator.serviceWorker.controller?.scriptURL===new URL("sw.mjs",scope).href){clear();resolve();}};
   const clear=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener("controllerchange",check);};
   navigator.serviceWorker.addEventListener("controllerchange",check);check();
  });
 })().catch(e=>{workerReady=null;throw e;});
 return workerReady;
}
async function entryJson(manifest,path){
 const expected=manifest.files.find(f=>f.path===path);
 if(!expected)throw Error("Missing installed game file.");
 const r=await fetch(kit.virtualGamePath(scope.pathname,manifest,path),{cache:"no-store"});
 if(!r.ok||r.headers.get("X-Nexus-Arcade-Integrity")!==expected.sha256)throw Error("The installed file did not match the verified manifest.");
 return r.json();
}
const session=globalThis.crypto?.randomUUID?.();
window.addEventListener("pagehide",event=>{
 if(event.persisted||!session||!kit||!navigator.serviceWorker?.controller)return;
 const storage=new kit.CacheStorageAdapter({origin:scope.origin,scopePath:scope.pathname,sessionId:session});
 const games=storage.releaseSessionMetadata(session);
 if(games.length)navigator.serviceWorker.controller.postMessage({type:kit.RELEASE_SESSION_MESSAGE,sessionId,games});
});
async function launch(game,seq,signal){
 const valid=()=>!signal.aborted&&seq===attempt&&uiMode==="play";
 if(!valid())return;
 try {
  await controlled();if(!valid())return;
  const manifest=await library.getManifest(game);if(!valid())return;
  const storage=new kit.CacheStorageAdapter({origin:scope.origin,scopePath:scope.pathname,sessionId:session});
  const installer=new kit.BrowserInstaller({storage,sessionId:session});
  status("Checking game files…");
  await installer.install(manifest,()=>{if(valid())status("Installing verified game files…");},{signal});
  if(!valid())return;
  if(manifest.entry.endsWith(".nexus")){
   const d=await entryJson(manifest,manifest.entry);
   const scene=nativeData(await entryJson(manifest,nativeEntry(d,manifest,kit.assertSafeRelativePath)));
   const runtime=await import("./native-player.mjs");
   if(!valid())return;
   const mount=()=>{instance?.dispose?.();ui.stage.replaceChildren();instance=runtime.mountGame(ui.stage,scene,state=>{if(valid())status(runtime.gameMessage(state));});};
   mount();active={restart:mount};ui.restart.disabled=false;
  }else if(manifest.entry.endsWith(".html")){
   const path=kit.virtualGamePath(scope.pathname,manifest);
   const r=await fetch(path,{cache:"no-store"});
   if(!r.ok||r.headers.get("X-Nexus-Arcade-Integrity")!==manifest.files.find(f=>f.path===manifest.entry)?.sha256)throw Error("The installed entry could not be verified.");
   if(!valid())return;
   const frame=document.createElement("iframe");frame.title=game.title;
   const player=new kit.ArcadePlayer(frame,{scopePath:scope.pathname});
   ui.stage.replaceChildren(frame);player.play(manifest);
   active={restart:()=>player.play(manifest)};ui.restart.disabled=false;status("Game files verified. Focus the game to play.");
  }else throw Error("This game entry is not supported by the console.");
 }catch(error){if(valid()){dispose();status(error instanceof Error?error.message:"Could not launch this game.");}}
}
function open(game,trigger=null){
 if(!game||game.kind!=="install"||!library)return;
 attempt++;controller?.abort();dispose();previous=trigger;controller=new AbortController();
 const signal=controller.signal,seq=attempt;
 uiMode="play";ui.play.hidden=false;document.querySelector(".library").hidden=true;document.querySelector(".hero").hidden=true;
 ui.title.textContent=game.title;status("Preparing the verified launch…");ui.play.focus();setRoute(game.slug);
 tail=tail.catch(()=>{}).then(()=>launch(game,seq,signal));
}
ui.tiles.addEventListener("keydown",event=>{
 if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
 const cards=[...ui.tiles.querySelectorAll(".tile")],n=cards.indexOf(document.activeElement);
 if(n<0||cards.length<=1)return;
 const columns=getComputedStyle(ui.tiles).gridTemplateColumns.split(" ").length;
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
 if(cards[n+delta]){event.preventDefault();cards[n+delta].focus();}
});
ui.filter.addEventListener("input",render);
ui.back.addEventListener("click",close);
ui.restart.addEventListener("click",()=>active?.restart());
const snapshot=fetch(new URL("./legacy.json",import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
snapshot.then(rows=>{
 if(!rows||games.length)return;
 games=composeGames([],rows);render();ui.connection.textContent="CHECKING INSTALLER";
});
const registered=unpack().then(async v=>{
 kit=v;library=new kit.ArcadeLibrary({fetchImpl:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})});
 return library.load();
});
const [legacy,official]=await Promise.allSettled([snapshot,registered]);
const rows=official.status==="fulfilled"?official.value:[];
games=composeGames(rows,legacy.status==="fulfilled"?legacy.value:null);render();
ui.connection.textContent=rows.length?`${rows.length} INSTALLER READY`:"ORIGINAL LIBRARY";
if(official.status!=="fulfilled"&&games.length) ui.note.textContent="The installer registry is unavailable. Original library links still work.";
const deep=games.find(g=>g.slug===routePicker());
if(deep?.kind==="install")open(deep);
