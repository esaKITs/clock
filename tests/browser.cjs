const assert=require('assert/strict'),fs=require('fs');
(async()=>{const {browser,url,close}=await require('./browser-helper.cjs').start();const errors=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.evaluate(()=>ClockData.ready);
 console.log('initial',await p.locator('#expressions').textContent());
 const rendering=await p.evaluate(()=>{
  restoring=true;visible=true;$('showAmPm').checked=false;$('showLatin').checked=true;$('showKana').checked=true;
  $('showAlt').checked=false;$('showPronunciation').checked=false;$('showWordform').checked=false;
  for(const k of teachingTypes)$('type_'+k).checked=true;
  let rows=0,forms=0;const failures=[];
  for(const lang of [...ClockData.metadata.languages,'zh-Hant']){
   $('target').value=lang;candidateKey='';
   for(let n=0;n<1440;n++){
    t=n;draw();
    const expected=[],seen=new Set();
    for(const type of teachingTypes){const f=ClockData.form(lang,n,type);if(!f)continue;
     const a=[[lang==='zh-Hant'?f.traditional:f.text,false],...(lang==='ja'?[[f.kana,true]]:[]),[f.latin,true]].filter(x=>x[0]);
     const key=JSON.stringify(a);if(seen.has(key))continue;seen.add(key);expected.push(a.map(x=>x[0]));
    }
    const actual=[...$('expressions').children].map(e=>[...e.children].map(x=>x.textContent));
    if(JSON.stringify(actual)!==JSON.stringify(expected))failures.push([lang,n]);
    forms+=actual.length;rows++;
   }
  }
  restoring=false;return {rows,forms,failures};
 });assert.equal(rendering.rows,17280);assert.deepEqual(rendering.failures,[]);console.log('full-render',rendering);
 await p.evaluate(()=>{teaching={};$('target').value='fr';applyTypes();t=930;$('showLatin').checked=false;draw();});
 assert.equal(await p.locator('#expressions').textContent(),'trois heures trente');
 await p.locator('#settingsToggle').click();await p.locator('#type_formal24').check();
 assert.equal(await p.locator('.expression').count(),2);
 await p.locator('#displayFormat').selectOption('24');assert.equal(await p.locator('#read').textContent(),'15:30');
 await p.locator('#type_everyday').uncheck();assert.equal(await p.locator('#expressions').textContent(),'quinze heures trente');
 await p.locator('#step').selectOption('1');
 for(const [n,after] of [[719,'12:00'],[1439,'00:00']]){await p.evaluate(n=>{t=n;draw()},n);await p.locator('#forward').click();assert.equal(await p.locator('#read').textContent(),after);}
 await p.locator('#back').click();assert.equal(await p.locator('#read').textContent(),'23:59');
 await p.locator('#displayFormat').selectOption('12ampm');assert.equal(await p.locator('#read').textContent(),'11:59 PM');
 await p.locator('#ampm').click();assert.equal(await p.locator('#read').textContent(),'11:59 AM');
 await p.locator('#showAmPm').uncheck();assert.equal(await p.locator('#ampm').isVisible(),false);
 await p.locator('#period').selectOption('1');assert.equal(await p.locator('#read').textContent(),'11:59 PM');
 await p.locator('#target').selectOption('ja');await p.locator('#showLatin').check();await p.locator('#showPronunciation').check();
 await p.evaluate(()=>{t=458;draw();});assert.match(await p.locator('#expressions').textContent(),/はちふん/);
 await p.evaluate(()=>{t=470;draw();});assert.match(await p.locator('#expressions').textContent(),/じっぷん/);
 await p.locator('#target').selectOption('zh-Hant');await p.locator('#showAlt').check();await p.evaluate(()=>{t=120;draw()});
 assert.match(await p.locator('#expressions').textContent(),/兩點/);assert.doesNotMatch(await p.locator('#expressions').textContent(),/二點/);
 await p.locator('#target').selectOption('en');await p.locator('#type_formal24').check();await p.evaluate(()=>{t=5;draw()});assert.match(await p.locator('#expressions').textContent(),/midnight oh five/);assert.doesNotMatch(await p.locator('#expressions').textContent(),/zero zero/);
 await p.locator('#type_special').check();await p.locator('#military').check();assert.match(await p.locator('#expressions').textContent(),/zero zero zero five/);
 // Relative-only randoms obey the selected step and do not hide answers.
 await p.locator('#target').selectOption('ko');await p.locator('#type_relative').check();await p.locator('#type_everyday').uncheck();await p.locator('#step').selectOption('15');
 for(let i=0;i<12;i++){await p.locator('#random').click();assert.equal(await p.evaluate(()=>t%60),30);assert.equal(await p.evaluate(()=>visible),true);}
 await p.locator('#step').selectOption('60');assert.equal(await p.locator('#random').isDisabled(),true);
 for(const step of ['1','5','15','30','60']){await p.locator('#type_everyday').check();await p.locator('#step').selectOption(step);await p.locator('#random').click();assert.equal(await p.evaluate(s=>t%s,+step),0);}
 await p.locator('#hide').click();await p.locator('#random').click();assert.equal(await p.evaluate(()=>visible),false);await p.locator('#hide').click();
 await p.locator('#target').selectOption('fr');assert.equal(await p.locator('#type_formal24').isChecked(),true);assert.equal(await p.locator('#type_everyday').isChecked(),false);
 await p.locator('#step').selectOption('5');await p.locator('#displayFormat').selectOption('24');await p.evaluate(()=>{t=930;draw()});
 const saved=await p.evaluate(()=>({t,visible,target:$('target').value,teaching,hs,ms}));await p.reload();await p.evaluate(()=>ClockData.ready);
 assert.deepEqual(await p.evaluate(()=>({t,visible,target:$('target').value,teaching,hs,ms})),saved);
 // Every UI language translates every newly introduced label.
 await p.locator('#settingsToggle').click();
 for(const l of ['ja','en','de','fr','es','pt-BR','zh','ko','bg','uk','fa']){
  await p.locator('#interface').selectOption(l);
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('[data-i18n]')].every(x=>x.textContent===UI_DICT[x.dataset.i18n][UI_LANGS.indexOf(uiLang)])),true);
 }
 await p.locator('#interface').selectOption('ja');
 await p.locator('#freeLayout').check();await p.locator('#edit').click();assert.equal(await p.locator('#stage').getAttribute('class'),'edit');await p.locator('#edit').click();await p.locator('#present').click();assert.equal(await p.locator('body').getAttribute('class'),'settings-open free-layout present');await p.locator('#present').click();
 await p.locator('#freeLayout').uncheck();await p.locator('#settingsToggle').click();
 await p.screenshot({path:__dirname+'/desktop.png'});
 const broken=await browser.newPage();await broken.route('**/data/ja.json',r=>r.fulfill({status:404,body:'missing'}));await broken.goto(url);await broken.evaluate(()=>ClockData.ready);
 assert.equal(await broken.locator('#random').isDisabled(),true);assert.equal(await broken.locator('.expression').count(),0);assert.match(await broken.locator('#answerStatus').textContent(),/読み込めません/);await broken.close();
 console.log('smoke tests passed', {errors});assert.equal(errors.length,0);
}finally{await close()}})().catch(e=>{console.error(e);process.exitCode=1});
