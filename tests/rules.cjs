const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../docs/static/js/rules.js');
const {materials,conditions,classify,summarize}=globalThis.EcoRules;
test('All classifications have a route and instructions',()=>{
 for(const m of materials)for(const c of Object.keys(conditions)){
  const r=classify(m,c);
  assert.ok(r.outcome&&r.next);
  if(['Broken glass','Medical waste','Batteries','Electronic waste','Hazardous waste','Construction'].includes(m)){
   assert.equal(r.outcome,'Special collection');
   assert.equal(r.recoverable,false);
  }
 }
});
test('Legacy materials and mixed waste',()=>{
 assert.equal(classify('Paper & cardboard','clean').outcome,'Recyclable');
 assert.equal(classify('Mixed waste','intact').outcome,'Disposable');
 assert.equal(classify('Glass','intact').outcome,'Reusable');
 assert.equal(classify('Plastic','soiled').recoverable,false);
 assert.equal(classify('Organic','clean').outcome,'Recoverable');
});
test('Invalid selections rejected',()=>{
 assert.throws(()=>classify('constructor','clean'));
 assert.throws(()=>classify('Plastic','__proto__'));
});
test('Recovery calculated by mass',()=>{
 assert.equal(summarize([]).rate,0);
 assert.equal(summarize([{grams:3000,recoverable:true},{grams:1000,recoverable:false}]).rate,75);
});
