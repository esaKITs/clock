const assert=require('assert/strict');
(async()=>{let {browser,url,close}=await require('./browser-helper.cjs').start();try{const p=await browser.newPage();await p.goto(url);await p.evaluate(()=>ClockData.ready);const result=await p.evaluate(()=>{
 const hit=new Set(),bad=[];let count=0;
 for(const l of ClockData.metadata.languages)for(let n=0;n<1440;n++)for(const f of ClockData.forms(l,n,ClockData.types,{alternative:true,pronunciation:true,wordform:true})){
  count++;if(f.variantId!=null)hit.add(f.variantId);
  if([f.text,f.kana,f.traditional,f.latin].some(x=>x&&/undefined|NaN|\ufffd/.test(x)))bad.push([l,n]);
 }
 const missing=ClockData.metadata.variants.map((v,i)=>({...v,i})).filter(v=>ClockData.allowedVariant(v)&&v['提供設定']!=='用途限定'&&!hit.has(v.i)).map(v=>({i:v.i,lang:v.lang,scope:v['時刻・対象'],base:v['基本形（候補含む）'],alt:v['異形・別表現（候補含む）']}));
 return {count,bad,covered:hit.size,missing};
});assert.deepEqual(result.bad,[]);assert.deepEqual(result.missing,[]);assert.equal(result.covered,54);console.log(result);}finally{await close()}})().catch(e=>{console.error(e);process.exitCode=1});
