const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});
for(const f of ['data.js','compression.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx);
const result=vm.runInContext(`(() => {
 const items=DISCOVERIES.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)), end=Date.parse(CUTOFF);
 const ids=new Set(items.map(d=>d.id)), errors=[];
 for(const d of items){
  if(!['Biology','Mathematics','Materials','Earth & climate','Physics'].includes(d.field))errors.push('field: '+d.id);
  if(!d.url.startsWith('https://')||d.date>CUTOFF||!Number.isFinite(Date.parse(d.date))) errors.push('date/source: '+d.id);
  if(!EVIDENCE_STAGES[evidenceStage(d)])errors.push('evidence: '+d.id);
  for(const p of d.buildsOn){if(!ids.has(p)||items.find(x=>x.id===p).date>d.date)errors.push('lineage: '+d.id+' -> '+p)}
 }
 const sameDay=[{date:'2026-12-01',id:'a'},{date:'2026-12-01',id:'b'},{date:'2026-12-03',id:'c'}];
 const recent=cadenceWindow(items,end,90),last=cadenceWindow(items,end,7);
 const sample=[{date:'2026-12-18'},{date:'2026-12-19'},{date:'2026-12-25'},{date:'2026-12-26'}];
 const prior=cadenceWindow(items,end,90,365);
 return {errors,n:items.length,unique:ids.size,cutoff:CUTOFF,windows:[last.length,cadenceWindow(items,end,30).length,recent.length],prior90:cadenceWindow(items,end,90,90).length,previousYear:prior.length,median90:cadenceMedian(cadenceGaps(recent).map(x=>x.days)),testGaps:cadenceGaps(sameDay).map(x=>x.days),testMedian:cadenceMedian([0,2]),emptyMedian:cadenceMedian([]),boundary:cadenceWindow(sample,end,7).map(d=>d.date),stageCounts:Object.fromEntries(Object.keys(EVIDENCE_STAGES).map(stage=>[stage,recent.filter(d=>evidenceStage(d)===stage).length]))};
})()`,ctx);
const r=JSON.parse(JSON.stringify(result));
assert.deepEqual(r.errors,[]);assert.equal(r.n,r.unique);assert.deepEqual(r.testGaps,[0,2]);assert.equal(r.testMedian,1);assert.equal(r.emptyMedian,null);assert.deepEqual(r.boundary,['2026-12-19','2026-12-25']);assert.equal(Object.values(r.stageCounts).reduce((a,b)=>a+b,0),r.windows[2]);
console.log(JSON.stringify(r,null,2));
