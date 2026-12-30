import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {auditVanilla} from './audit-vanilla.mjs';
function fixture(t,entries){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'vanilla-audit-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const [file,data] of Object.entries(entries)){
    const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);
  }
  return root;
}
const meta='{"pack":{"pack_format":34,"description":"test fixture"}}';
test('matches an overridden shader, local and baseline imports, and post program reference',t=>{
 const pack=fixture(t,{'pack.mcmeta':meta,'assets/minecraft/shaders/core/fog.fsh':'#version 150\n#moj_import <minecraft:shared.glsl>\n#moj_import <minecraft:extra.glsl>',
 'assets/minecraft/shaders/include/extra.glsl':'float k=1.;','assets/minecraft/post_effect/example.json':'{"targets":{"temp":{}},"passes":[{"vertex_shader":"minecraft:core/quad","fragment_shader":"minecraft:core/fog"}]}'});
 const base=fixture(t,{'assets/minecraft/shaders/include/shared.glsl':'float k=0.;','assets/minecraft/shaders/core/fog.fsh':'void main(){}','assets/minecraft/shaders/core/quad.vsh':'void main(){}'});
 const a=auditVanilla(pack,{baseline:base});
 assert.equal(a.counts.baselineOverrides,1);assert.equal(a.counts.newAssets,2);
 assert.equal(a.metadata.pack_format,34);assert.equal(a.issues.length,0);
 assert.equal(a.references.find(r=>r.value==='minecraft:shared.glsl').status,'baseline-candidate');
 assert.equal(a.references.find(r=>r.value==='minecraft:extra.glsl').status,'local-candidate');
 assert.equal(a.documents.find(d=>d.file.endsWith('example.json')).targets,'object');
});
test('absent baseline is unknown, not false missing dependency',t=>{
 const pack=fixture(t,{'pack.mcmeta':meta,'assets/minecraft/shaders/core/f.fsh':'#moj_import <minecraft:version_specific.glsl>'});
 const a=auditVanilla(pack);assert.equal(a.issues.length,0);assert.equal(a.references[0].status,'baseline-unavailable');
});
test('detect malformed JSON, traversal and genuinely absent candidate',t=>{
 const pack=fixture(t,{'pack.mcmeta':meta,'assets/minecraft/post_effect/broken.json':'{no', 'assets/minecraft/shaders/core/f.fsh':'// #moj_import <ignored.glsl>\n#moj_import <minecraft:missing.glsl>\n#moj_import <minecraft:../../private>'});
 const base=fixture(t,{'assets/minecraft/shaders/core/f.fsh':'#version 150'});
 const a=auditVanilla(pack,{baseline:base});
 assert.deepEqual(a.issues.map(i=>i.kind).sort(),['invalid-json','invalid-reference','reference-not-found']);
 assert.equal(a.references.length,2);
});
test('old program JSON and a namespaced variant are inventoried without assuming active version',t=>{
 const pack=fixture(t,{'pack.mcmeta':meta,'assets/minecraft/shaders/post/old.json':'{"targets":["swap"],"passes":[{"program":"minecraft:old"}]}','assets/minecraft/shaders/program/old.json':'{"vertex":"minecraft:a","fragment":"minecraft:b"}','assets/minecraft/shaders/program/a.vsh':'#version 150','assets/minecraft/shaders/program/b.fsh':'#version 150'});
 const a=auditVanilla(pack);
 assert.equal(a.issues.length,0);assert.ok(a.references.every(r=>r.status==='local-candidate'));
 assert.equal(a.documents.find(d=>d.file.endsWith('post/old.json')).targets,'array');
});