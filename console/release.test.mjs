import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyRelease} from './package-player.mjs';
const sample={"slug": "orbit-swap", "d": {"schemaVersion": 1, "id": "NXA-000099", "version": "0.1.3", "startScene": "main.scene.json", "scenes": ["main.scene.json"], "assets": ["NEXUSENGINE-LICENSE", "engine.mjs", "game.mjs", "score.mjs", "sim.mjs", "system.json", "three/LICENSE", "three/three.core.js", "three/three.module.js"], "requiredCapabilities": ["arcade-interface-v1"], "inputActions": ["move", "primary", "secondary", "pause", "restart"], "saveNamespace": "nexus-arcade:orbit-swap:v1", "releaseSignature": "1dde65fbcbc06c1879a7b7534d1af0debcc2c6505568a40b58c302c76e987f4bdd8bd5ccd6ca57d80a27a74b05d5d67e44afd151d12f248a1d52bb8bc512ab3f"}, "files": [{"path": "NEXUSENGINE-LICENSE", "bytes": 1070, "sha256": "4a0ae6ed06f277f289a4b0c20b6949640aa02bc491f0cb46b2be24d843256ca7"}, {"path": "engine.mjs", "bytes": 1804041, "sha256": "0963a807820a59695bcb68979b9c5d105a12b3bcc2671ffdb078926cf8e8e907"}, {"path": "game.mjs", "bytes": 14925, "sha256": "3997f4950fb6cb6cb62bd9fc85017480c97495b035bf2ec8ab63ec0e521f2cc7"}, {"path": "main.scene.json", "bytes": 1615, "sha256": "fd13a0560d2937e059fc0aca4af42b9e8b7a1cb3b97bdd737eba67fe6e741bdd"}, {"path": "score.mjs", "bytes": 5102, "sha256": "6e51f87f6d7f5a54b6e7f389708669e3e19865f81cdd3395ac20f2eddd1ecdaa"}, {"path": "sim.mjs", "bytes": 6120, "sha256": "3fb72ac23bec5841995aa9541ddeacc15ec73e88a1431dff49a730a6e4267c25"}, {"path": "system.json", "bytes": 9601, "sha256": "66c506915f61a514e674cd2cada04751fada23681b76bbe8b759bc06368778c4"}, {"path": "three/LICENSE", "bytes": 1081, "sha256": "8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc"}, {"path": "three/three.core.js", "bytes": 1458113, "sha256": "9edde002b066a9a05676a6127f67735b62baf399bdea529f2f7e31657da769e6"}, {"path": "three/three.module.js", "bytes": 662772, "sha256": "9052042d676cb0fdc1ddfefe193053f34b7ac0513a616fdac4535d49987812ea"}]};
test('offline signature binds identity, descriptor and every program',async()=>{
 const {slug,d,files}=sample;
 assert(await verifyRelease(slug,d,[...files].reverse()));
 assert(!await verifyRelease(slug+'x',d,files));
 for(const change of [{id:'NXA-000005'},{version:'8.9.0'},{startScene:'other.json'},{releaseSignature:'0'.repeat(128)},{releaseSignature:null}])
  assert(!await verifyRelease(slug,{...d,...change},files));
 assert(!await verifyRelease(slug,d,files.slice(1)));
 for(const field of ['path','sha256','bytes']){
  const bad=structuredClone(files);bad[0][field]+='1';
  assert(!await verifyRelease(slug,d,bad));
 }
});
