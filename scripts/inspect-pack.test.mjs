import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspect} from './inspect-pack.mjs';

function fixture(t,entries){
  const r=fs.mkdtempSync(path.join(os.tmpdir(),'mc-shader-skill-test-'));
  t.after(()=>fs.rmSync(r,{recursive:true,force:true}));
  for(const [name,value] of Object.entries(entries)){
    const p=path.join(r,name);
    fs.mkdirSync(path.dirname(p),{recursive:true});
    fs.writeFileSync(p,value,'utf8');
  }
  return r;
}
test('shaderpack entrypoints, profile and draw target mapping',t=>{
  const r=fixture(t,{
    'shaders/world0/composite.fsh':'#version 120\n#include "/lib/shared.glsl"\n/* DRAWBUFFERS:02 */\nuniform sampler2D colortex0;\nvoid main(){gl_FragData[0]=vec4(1.);}',
    'shaders/world0/composite.vsh':'#version 120\nvoid main(){gl_Position=ftransform();}',
    'shaders/lib/shared.glsl':'// #include "/missing.glsl"\n#include "nested.glsl"',
    'shaders/lib/nested.glsl':'float x=1.0;',
    'shaders/shaders.properties':'profile.LOW=FEATURE \\ \n  other=1\nprofile.HIGH=FEATURE\nprogram.world0/composite.enabled=FEATURE',
    'shaders/dimension.properties':'dimension.world0=minecraft:overworld'
  });
  const a=inspect(r,{details:true});
  assert.equal(a.kind,'shaderpack');
  assert.equal(a.unresolvedIncludes.length,0);
  assert.equal(a.cycles.length,0);
  assert.ok(a.profiles.includes('profile.LOW'));
  assert.deepEqual(a.dimensionFolders,['world0']);
  const f=a.units.find(u=>u.file.endsWith('composite.fsh'));
  assert.deepEqual(f.renderTargets,[{directive:'DRAWBUFFERS',value:'02'}]);
  assert.deepEqual(f.samplers,['colortex0:sampler2D']);
  assert.equal(f.includes[0].target,'shaders/lib/shared.glsl');
  assert.equal(a.programs[0].stages.length,2);
});
test('detect missing, escaping and case-mismatched include and cycle',t=>{
  const r=fixture(t,{
    'shaders/final.fsh':'#include "/lib/Foo.glsl"\n#include "/missing.glsl"\n#include "../../outside.glsl"\n#include "/lib/a.glsl"',
    'shaders/lib/foo.glsl':'float x=0.;',
    'shaders/lib/a.glsl':'#include "b.glsl"',
    'shaders/lib/b.glsl':'#include "a.glsl"'
  });
  const a=inspect(r);
  assert.equal(a.caseMismatches.length,1);
  assert.equal(a.unresolvedIncludes.length,2);
  assert.ok(a.unresolvedIncludes.some(i=>i.status==='outside-root'));
  assert.equal(a.cycles.length,1);
});
test('vanilla resource pack import is not treated as a local missing file',t=>{
  const r=fixture(t,{
    'pack.mcmeta':'{"pack":{"description":"fixture"}}',
    'assets/minecraft/shaders/core/example.fsh':'#version 150\n#moj_import <minecraft:fog.glsl>\nvoid main(){}',
    'assets/minecraft/post_effect/foo.json':'{}'
  });
  const a=inspect(r,{details:true});
  assert.equal(a.kind,'vanilla-resource-pack');
  assert.equal(a.unresolvedIncludes.length,0);
  assert.equal(a.units[0].includes[0].status,'vanilla-import-verify-against-target');
});
test('root shader directory is supported and unknown tree is not presented as pack',t=>{
  const r=fixture(t,{'shaders/final.fsh':'void main(){}'});
  assert.equal(inspect(path.join(r,'shaders')).kind,'shaderpack');
  const unknown=fixture(t,{'README.md':'Test file'});
  assert.equal(inspect(unknown).kind,'unknown');
});

test('embedded independent shaderpacks are excluded instead of resolving includes against the parent',t=>{
 const r=fixture(t,{
  'shaders/final.fsh':'#include "/local.glsl"',
  'shaders/local.glsl':'float a=1.;',
  'shaders/archive/vendor/shaders/shaders.properties':'profile.LOW=X',
  'shaders/archive/vendor/shaders/final.fsh':'#include "/vendor.glsl"',
  'shaders/archive/vendor/shaders/vendor.glsl':'float b=1.;'
 });
 const a=inspect(r);
 assert.equal(a.counts.shaderSources,2);
 assert.deepEqual(a.embeddedShaderTreesExcluded,['shaders/archive/vendor/shaders']);
 assert.equal(a.unresolvedIncludes.length,0);
 assert.equal(inspect(path.join(r,'shaders/archive/vendor')).unresolvedIncludes.length,0);
});