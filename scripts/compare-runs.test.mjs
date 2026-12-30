import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compare,summarize} from './compare-runs.mjs';
const env={minecraft:'fixture',loader:'fixture',backend:'OpenGL',gpu:'test',driver:'test',resolution:[1920,1080],scene:'fixture',profile:'LOW',settings:{distance:8},captureMethod:'synthetic'};
const cases=(values)=>({environment:structuredClone(env),runs:values.map((v,i)=>({id:'pair-'+(i+1),warmedUp:true,frameMs:Array(120).fill(v)}))});
test('paired improvements are evaluated in frame time, not by averaging FPS',()=>{
 const result=compare(cases([20,25,30]),cases([18,22.5,27]));
 assert.equal(result.medianOfPairedPercentChanges.medianMs,-10);
 assert.equal(result.consistency.p95Ms,'consistent-improvement');
});
test('mixed performance is not declared improvement',()=>{
 const result=compare(cases([20,20,20]),cases([18,20,22]));
 assert.equal(result.consistency.medianMs,'mixed-or-within-threshold');
});
test('different environment, missing warmup, mismatching IDs and invalid samples are rejected',()=>{
 const a=cases([20,20,20]), b=cases([18,18,18]);
 b.environment.backend='Vulkan';assert.throws(()=>compare(a,b),/backend/);
 b.environment.backend='OpenGL';b.runs[0].warmedUp=false;assert.throws(()=>compare(a,b),/warmed up/);
 b.runs[0].warmedUp=true;b.runs[1].id='wrong';assert.throws(()=>compare(a,b),/IDs/);
 assert.throws(()=>summarize([1,2]),/120/);
 assert.throws(()=>summarize(Array(120).fill(NaN)),/finite/);
});
test('p95/p99 catch long-frame regression even if the median looks normal',()=>{
 const a=cases([20,20,20]), b=cases([20,20,20]);
 for(const r of b.runs)for(let i=0;i<12;i++)r.frameMs[i]=100;
 const result=compare(a,b);
 assert.equal(result.consistency.medianMs,'mixed-or-within-threshold');
 assert.equal(result.consistency.p95Ms,'consistent-regression');
});