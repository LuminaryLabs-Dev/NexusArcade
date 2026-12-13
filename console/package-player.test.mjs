import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inventory,preparePackage} from './package-player.mjs';
import {createHash} from 'node:crypto';
const payload=JSON.stringify({id:'NXA-000001',version:'0.3.1',schemaVersion:1,scenes:['main.scene.json'],startScene:'main.scene.json',requiredCapabilities:['arcade-interface-v1']});
const file={path:'game.nexus',bytes:payload.length,sha256:createHash('sha256').update(payload).digest('hex')};
const m={id:'NXA-000001',version:'0.3.1',slug:'test',entry:'game.nexus',source:{repository:'LuminaryLabs-Dev/NexusArcade-Games',ref:'1'.repeat(40),basePath:'games/test/build'},files:[file]};
test('reject ambiguous inventory and incorrect origin',()=>{
 assert.equal(inventory(m).size,1);
 for(const path of ['../bad','file%20','/absolute','x/./y','a//b'])assert.throws(()=>inventory({...m,files:[{...file,path}]}));
 assert.throws(()=>inventory({...m,files:[file,file]}));
 assert.throws(()=>inventory({...m,slug:'other'}))
});
test('identity, byte integrity and independent runtime approval',async()=>{
 const signal=new AbortController().signal;
 const attempt=(game,body)=>preparePackage(game,m,()=> 'data:application/json,'+encodeURIComponent(body),signal);
 await assert.rejects(attempt({...m,version:'0.4.0'},payload),/Mismatched/);
 await assert.rejects(attempt(m,payload+' '),/Corrupt/);
 await assert.rejects(attempt(m,payload),/Unapproved/);
});
