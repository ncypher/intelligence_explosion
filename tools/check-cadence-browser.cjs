// Requires Playwright + Chromium. Run: npm i --no-save playwright && npx playwright install chromium
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());
   await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
   const total=Number(await page.locator('#total').textContent());
   assert(total>=88);assert.equal(await page.locator('.metric-card').count(),5);
   await page.locator('#compression-tab').click();
   assert(await page.locator('#compression-wrap').isVisible());
   assert.equal(await page.locator('[data-pulse]').count(),total);
   await page.locator('#pulse-window').selectOption('30');
   const recent=await page.locator('[data-pulse]').count();
   assert(recent>0&&recent<total);
   await page.locator('#pulse-play').click();
   await page.waitForTimeout(400);
   await page.locator('#pulse-play').click();
   assert.match(await page.locator('#pulse-play').textContent(),/Play pulse/);
   await page.locator('#pulse-scrub').fill('1000');
   assert.equal(await page.locator('#pulse-count').textContent(),recent+' / '+recent);
   await page.locator('[data-gap]').last().click();
   assert(await page.locator('[data-gap]').last().evaluate(e=>e.classList.contains('chosen')));
   await page.locator('#graph-tab').click();
   assert(await page.locator('#graph-wrap').isVisible());
   await page.locator('#compression-jump').click();
   assert.equal(await page.locator('#pulse-window').inputValue(),'90');
   await page.locator('#tree-tab').click();
   assert.equal(await page.locator('.neuron').count(),total);
   await page.locator('#list-tab').click();
   assert.equal(await page.locator('[data-entry]').count(),total);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflows horizontally');
   assert.deepEqual(errors,[]);
   console.log(width+'px: graph, network, reading, compression, play/pause, scrub, zoom and selection passed.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
