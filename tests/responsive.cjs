const assert=require('assert/strict');
(async()=>{const {browser,url,close}=await require('./browser-helper.cjs').start();const errors=[];const report=[];
try{
 for(const screen of [{name:'desktop',width:1440,height:900,touch:false},{name:'iphone-portrait',width:390,height:844,touch:true},{name:'iphone-landscape',width:844,height:390,touch:true}]){
  const context=await browser.newContext({viewport:{width:screen.width,height:screen.height},hasTouch:screen.touch,isMobile:screen.touch,deviceScaleFactor:screen.touch?3:1});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.evaluate(()=>ClockData.ready);
  const activate=async id=>screen.touch?p.locator('#'+id).tap():p.locator('#'+id).click();
  assert.equal(await p.locator('#ampm').isVisible(),false);
  await activate('settingsToggle');await p.locator('#step').selectOption('5');
  await p.locator('#displayFormat').selectOption('24');await p.locator('#showAmPm').check();
  await p.evaluate(()=>{t=360;draw()});await activate('settingsToggle');
  await activate('ampm');assert.equal(await p.evaluate(()=>t),1080);
  await activate('ampm');assert.equal(await p.evaluate(()=>t),360);
  // Drag minute hand across midnight using real mouse / CDP touch events.
  await p.evaluate(()=>{t=1435;draw()});
  const point=async angle=>p.evaluate(angle=>{const r=$('face').getBoundingClientRect(),a=angle*Math.PI/180;return{x:r.left+(200+140*Math.sin(a))/400*r.width,y:r.top+(197-140*Math.cos(a))/400*r.height}},angle);
  const a=await point(330),b=await point(0);
  if(screen.touch){const cdp=await context.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1}]});for(const angle of [340,350,360]){const v=await point(angle);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:v.x,y:v.y,id:1}]});}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await p.mouse.move(a.x,a.y);await p.mouse.down();for(const angle of [340,350,360]){const v=await point(angle);await p.mouse.move(v.x,v.y);}await p.mouse.up();}
  assert.equal(await p.evaluate(()=>t),0,screen.name+' midnight drag');
  // Drag hour hand from 11 through noon to 13, preserving the period.
  await p.evaluate(()=>{t=660;draw()});
  const hourPoint=async angle=>p.evaluate(angle=>{const r=$('face').getBoundingClientRect(),a=angle*Math.PI/180;return{x:r.left+(200+90*Math.sin(a))/400*r.width,y:r.top+(197-90*Math.cos(a))/400*r.height}},angle);
  const h0=await hourPoint(330);
  if(screen.touch){const cdp=await context.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:h0.x,y:h0.y,id:2}]});for(const angle of [345,360,375,390]){const v=await hourPoint(angle);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:v.x,y:v.y,id:2}]});}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await p.mouse.move(h0.x,h0.y);await p.mouse.down();for(const angle of [345,360,375,390]){const v=await hourPoint(angle);await p.mouse.move(v.x,v.y);}await p.mouse.up();}
  assert.equal(await p.evaluate(()=>t),780,screen.name+' noon hour drag');
  await activate('settingsToggle');await p.locator('#target').selectOption('fa');await p.locator('#showLatin').check();
  for(const k of ['daypart','formal24','relative'])await p.locator('#type_'+k).check();
  await p.locator('#interface').selectOption('fa');
  await p.evaluate(()=>{t=1425;draw()});
  // Color / scale and free positioning survive reload without affecting other controls.
  await p.locator('#answercolor').fill('#123456');await p.locator('#clocksize').fill('65');await p.locator('#clocksize').dispatchEvent('input');
  await p.locator('#freeLayout').check();await activate('edit');
  const box=await p.locator('#answerbox').boundingBox();await p.mouse.move(box.x+10,box.y+10);await p.mouse.down();await p.mouse.move(box.x+25,box.y+20);await p.mouse.up();
  assert.equal(await p.evaluate(()=>$('answerbox').offsetHeight<=$('stage').clientHeight+1),true);
  if(await p.evaluate(()=>$('answerbox').scrollHeight>$('answerbox').clientHeight)){
    assert.equal(await p.locator('#answerbox').evaluate(e=>{e.scrollTop=100;return e.scrollTop>0}),true);
    await p.locator('#answerbox').evaluate(e=>e.scrollTop=0);
  }
  const positions=await p.evaluate(()=>JSON.stringify(window.positions||positions));
  await activate('edit');await p.reload();await p.evaluate(()=>ClockData.ready);
  assert.equal(await p.locator('#clocksize').inputValue(),'65');assert.equal(await p.locator('#answercolor').inputValue(),'#123456');
  assert.equal(await p.locator('#freeLayout').isChecked(),true);assert.equal(await p.evaluate(()=>JSON.stringify(positions)),positions);
  await activate('settingsToggle');await p.locator('#freeLayout').uncheck();await activate('settingsToggle');
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,screen.name+' width overflow');
  assert.equal(await p.locator('.expression').first().getAttribute('dir'),'rtl');assert.equal(await p.locator('.assist').first().getAttribute('dir'),'ltr');
  await p.screenshot({path:__dirname+'/'+screen.name+'-fa.png',fullPage:true});
  // Long Ukrainian answers and all selected forms must remain in normal flow.
  await p.locator('#target').selectOption('uk');await activate('settingsToggle');
  await p.locator('#interface').selectOption('uk');for(const k of ['daypart','formal24','relative'])await p.locator('#type_'+k).check();
  await p.evaluate(()=>{t=1425;draw()});await activate('settingsToggle');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const clipped=await p.evaluate(()=>{const b=$('answerbox');return b.scrollHeight>b.clientHeight+1});assert.equal(clipped,false);
  await p.screenshot({path:__dirname+'/'+screen.name+'-uk.png',fullPage:true});
  report.push({screen:screen.name,touch:screen.touch,minuteDrag:true,hourDrag:true,ampm:true,persistence:true,rtl:true,noHorizontalOverflow:true});
  await context.close();
 }
 assert.equal(errors.length,0);console.log(JSON.stringify({report,errors}));
}finally{await close()}})().catch(e=>{console.error(e);process.exitCode=1});
