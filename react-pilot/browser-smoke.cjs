const {chromium,webkit}=require('playwright');
const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'dist');
const artifacts=path.join(__dirname,'test-artifacts');fs.mkdirSync(artifacts,{recursive:true});
// Expected numbers come from the data, so a new game does not need a test edit.
const gamesJson=JSON.parse(fs.readFileSync(path.join(__dirname,'..','games.json'),'utf8'));
const leagueJson=JSON.parse(fs.readFileSync(path.join(__dirname,'..','league.json'),'utf8'));
const fixturesJson=JSON.parse(fs.readFileSync(path.join(__dirname,'..','fixtures.json'),'utf8'));
const playedAll=leagueJson.games.filter(g=>g.hs!==undefined&&g.as!==undefined);
const techCount=playedAll.filter(g=>g.tech).length;
const scoresheetCount=gamesJson.length;
const pastRows=scoresheetCount+techCount;
const lastGame=[...playedAll].filter(g=>g.h===1500181||g.a===1500181).sort((a,b)=>`${a.d}T${a.t}`.localeCompare(`${b.d}T${b.t}`)).at(-1);
const nameById=id=>leagueJson.teams.find(t=>t.id===id).name;
const nowText=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).reduce((acc,part)=>{acc[part.type]=part.value;return acc},{});
const nowIso=`${nowText.year}-${nowText.month}-${nowText.day}T${nowText.hour}:${nowText.minute}`;
const upcomingList=fixturesJson.filter(f=>`${f.d}T${f.t}`>=nowIso).sort((a,b)=>`${a.d}T${a.t}`.localeCompare(`${b.d}T${b.t}`));
const upcomingFixtures=upcomingList.length, nextFixture=upcomingList[0];
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const file=path.join(root,pathname.replace(/^\/yaffo-stats\//,''));try{const body=fs.readFileSync(file);res.setHeader('Content-Type',file.endsWith('.json')?'application/json':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(body)}catch{res.writeHead(404);res.end('Not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/yaffo-stats/pilot.html`;
const browser=await engine.launch({executablePath:process.env.BROWSER_EXECUTABLE || undefined,headless:true,args:engine===chromium?['--no-sandbox']:[]});const errors=[],outside=[],results=[];
try{
for(const width of [320,360,390,430,820,1280])for(const colorScheme of ['light','dark']){
 const c=await browser.newContext({viewport:{width,height:844},colorScheme});
 await c.addInitScript(()=>{window.events=[];window.addEventListener('pilot:navigation',e=>window.events.push(e.detail))});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))outside.push(r.url())});
 await p.goto(base);await p.waitForSelector('.gnext');assert(p.url().endsWith('#/games'));
 // Approved opening state: the screen is anchored at the last-game card, past results above the fold.
 assert(await p.evaluate(()=>{const r=document.querySelector('.glast').getBoundingClientRect();return r.top>=0&&r.top<=60}),`games anchor ${width}/${colorScheme}`);
 assert.equal(await p.locator('.gpast .grow').count(),pastRows);
 assert.equal(await p.locator('a.grow.past').count(),scoresheetCount);
 assert.equal(await p.locator('a.grow.future:not(.gall)').count(),Math.max(0,upcomingFixtures-1));
 const usHome=lastGame.h===1500181, homePts=usHome?lastGame.hs:lastGame.as, awayPts=usHome?lastGame.as:lastGame.hs;
 // The card reads away:home, exactly as it was played.
 assert.equal((await p.locator('.glast .gnum').textContent()).replace(/\s/g,''),`${awayPts}:${homePts}`);
 assert((await p.locator('.glast').textContent()).includes(nameById(usHome?lastGame.a:lastGame.h)));
 assert((await p.locator('.glast .gsub').textContent()).includes(usHome?'בית':'חוץ'));
 assert(/מחזור \d+/.test(await p.locator('.glast .gsub').textContent()));
 assert((await p.locator('.glast').textContent()).includes(homePts>awayPts?'ניצחון':'הפסד'));
 assert((await p.locator('.gnext .gwho').textContent()).includes(nextFixture.o));assert((await p.locator('.gnext .gmeta').textContent()).includes(nextFixture.t));assert((await p.locator('.gnext .gvenue').textContent()).includes(nextFixture.v));assert((await p.locator('.gnext .gsoon').textContent()).trim().length>0);
 assert((await p.locator('a.grow.future').first().getAttribute('href')).includes('#/league/'));
 assert((await p.locator('a.gall').getAttribute('href')).endsWith('#/schedule'));
 // Timeline order: the technical loss (28.10) sits at the top, the most recent game (18.11) adjacent to the last-game card.
 assert((await p.locator('.gpast .grow').first().textContent()).includes('מודיעין בארות'));assert((await p.locator('.gpast .grow').first().textContent()).includes('טכני'));
 assert((await p.locator('a.grow.past').first().getAttribute('href')).includes('2026-11-11-'));
 assert((await p.locator('a.grow.past').last().getAttribute('href')).includes('2026-12-30-'));
 // League-style W/L badges on every past row, no text chips.
 assert.equal(await p.locator('.gpast .grow .bdg').count(),pastRows);assert.equal(await p.locator('.gpast .gtag').count(),0);
 if([320,390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-season-${width}.png`,fullPage:true});
 if(width===390)await p.screenshot({path:artifacts+`/review-games-${colorScheme}-390.png`});
 await p.locator('a.gstats').click();await p.waitForSelector('.sum');await p.evaluate(()=>{window.header=document.querySelector('#game-header');window.bottom=document.querySelector('.nav');window.scrollTo(0,170)});
 for(const tab of ['players','flow','court','overview']){
  const before=await p.evaluate(()=>scrollY);await p.evaluate(tab=>document.querySelector(`.game-nav a[href*="/${tab}"]`).click(),tab);await p.waitForURL('**/*'+tab);await p.waitForFunction(tab=>document.querySelector('.game-nav a[aria-current=page]')?.getAttribute('href').includes('/'+tab),tab);
  assert.equal(await p.evaluate(()=>scrollY),before,`tab scroll ${width}/${tab}`);assert(await p.evaluate(()=>header===document.querySelector('#game-header')&&bottom===document.querySelector('.nav')));
  if([320,390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-${tab}-${width}.png`,fullPage:tab!=='players'});
  if(tab==='players')assert.equal(await p.locator('#game-content h2').first().textContent(),'הפועל יפו צעירים');
  if(tab==='flow'){assert.equal(await p.locator('#fl').getAttribute('viewBox'),'0 0 340 320');if(width===390&&colorScheme==='dark'){await p.evaluate(()=>scrollTo(0,380));await p.screenshot({path:artifacts+'/pilot-flow-dark-390.png'})}}
 }
 for(let q=1;q<=4;q++){await p.evaluate(q=>document.querySelectorAll('.chips a')[q].click(),q);await p.waitForURL('**/*q='+q);await p.waitForFunction(q=>document.querySelector('.sum h2')?.textContent==='רבע '+q,q);assert.equal(await p.locator('.sum h2').textContent(),'רבע '+q);}
 const reloadY=await p.evaluate(()=>scrollY);await p.reload();await p.waitForSelector('.sum');assert.equal(await p.evaluate(()=>scrollY),reloadY,'refresh scroll');assert.equal(await p.locator('.sum h2').textContent(),'רבע 4');
 if(width===390&&colorScheme==='light'){await p.evaluate(()=>scrollTo(0,300));await p.screenshot({path:artifacts+'/pilot-quarter-390.png'})}
 // Open copied link in a separate tab and reload it through the nested static base.
 const copied=p.url();const second=await c.newPage();await second.goto(copied);await second.waitForSelector('.sum');assert.equal(await second.locator('.sum h2').textContent(),'רבע 4');await second.close();
 await p.evaluate(()=>document.querySelector('.game-nav a[href*="/players"]').click());await p.waitForURL('**/*players?q=4');await p.waitForSelector('#game-content .pr');await p.evaluate(()=>scrollTo(0,1100));const deepY=await p.evaluate(()=>scrollY);await p.evaluate(()=>document.querySelector('.game-nav a[href*="/court"]').click());await p.waitForURL('**/*court?q=4');await p.waitForSelector('#game-content .crt');assert.equal(await p.evaluate(()=>scrollY),deepY);
 await p.goBack();await p.waitForURL('**/*players?q=4');assert.equal(await p.locator('#game-content h2').first().textContent(),'הפועל יפו צעירים');
 await p.goForward();await p.waitForURL('**/*court?q=4');
 await p.locator('.nav a[href="#/players"]').click();await p.waitForSelector('table');assert.equal(await p.locator('tbody tr').count(),15);if([320,390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-season-players-${width}.png`,fullPage:true});assert((await p.locator('tr').filter({hasText:'י. מוראדי'}).locator('a.plink').getAttribute('href')).includes('/players/'));assert.equal(await p.locator('tbody a.plink .pav').count(),15);
 // League screen: the wide table keeps every column and scrolls inside its own box, never the page.
 await p.goto(base+'#/league'); await p.waitForSelector('.tgrid.row');
 assert.equal(await p.locator('.tgrid.row').count(),leagueJson.teams.length);
 assert.equal(await p.locator('.tgrid.row .stk2').count(),leagueJson.teams.length);
 assert.equal(await p.locator('.pow-row').count(),leagueJson.teams.length);
 if(width<=430)assert(await p.evaluate(()=>{const el=document.querySelector('.tscroll');return el.scrollWidth>el.clientWidth+40}),`league scrolls ${width}`);
 assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),`league overflow ${width}`);
 if([390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-league-wide-${width}.png`,fullPage:true});
 // Club screen: per-quarter card with its sample size, and the streak sentence.
 await p.goto(base+'#/league/1500181'); await p.waitForSelector('.qcard .qcell');
 assert.equal(await p.locator('.qcard .qcell').count(),4);
 assert((await p.locator('.qcard .qsample').textContent()).includes('6 משחקים'));
 assert((await p.locator('.streak-line').textContent()).includes('רצף נוכחי'));
 if([390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-team-quarters-${width}.png`,fullPage:true});
 // Player screen: photo, shooting split and one row per scoresheet game.
 await p.goto(base+'#/players'); await p.waitForSelector('a.plink');
 await p.locator('a.plink').first().click(); await p.waitForSelector('.phero');
 assert.equal(await p.locator('.gm-table tbody tr').count(),scoresheetCount);
 assert.equal(await p.locator('.phero .pav img').count(),1);
 if([390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-player-${width}.png`,fullPage:true});
 await p.goto(base+'#/players/'+encodeURIComponent('י. שטרית')); await p.waitForSelector('.phero');
 assert.equal(await p.locator('.phero .pav.ini').count(),1);
 assert.equal(await p.locator('.phero .pav img').count(),0);
 await p.locator('.nav a[href="#/team"]').click();await p.waitForSelector('.cmp');assert((await p.locator('h1').textContent()).includes('נתוני הקבוצה'));if([320,390,1280].includes(width)&&colorScheme==='light')await p.screenshot({path:artifacts+`/review-team-${width}.png`,fullPage:true});
 assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),`overflow ${width}`);
 // Direct compatibility link opens the schedule screen; future opponents link to that club's season.
 await p.goto(base+'#full');await p.waitForSelector('.schedule .fxr');assert((await p.locator('.schedule .fxr').count())>0);
 assert((await p.locator('.schedule .fnl').first().getAttribute('href')).includes('#/league/'));
 assert.equal(await p.locator('.gm:not(.tech)').count(),scoresheetCount);assert.equal(await p.locator('.gm.tech').count(),techCount);
 await p.goto(base+'#/games/not-a-real-game/overview');await p.waitForSelector('h1');assert.equal(await p.locator('h1').textContent(),'המסך לא נמצא');
 results.push({width,colorScheme});await c.close();
}
for (const width of [320, 360, 390, 430]) {
 const c = await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});
 const p = await c.newPage(); await p.goto(base+'#/schedule'); await p.waitForSelector('.gm'); await p.locator('.gm').first().tap();
 for (const tab of ['players','flow','court','overview']) {
  await p.evaluate(()=>scrollTo(0,150)); const before=await p.evaluate(()=>scrollY);
  const a=p.locator(`.game-nav a[href*="/${tab}"]`); const box=await a.boundingBox();
  assert(box.y>=0 && box.y+box.height<844); await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await p.waitForURL('**/*'+tab);await p.waitForFunction(tab=>document.querySelector('.game-nav a[aria-current=page]')?.getAttribute('href').includes('/'+tab),tab); await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await p.evaluate(()=>scrollY),before,`trusted touch ${width}/${tab}`);
 }
 await c.close();
}
assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
// StrictMode duplicate mount and quarter filters never emit duplicate screen events.
const c=await browser.newContext();await c.addInitScript(()=>{window.events=[];window.addEventListener('pilot:navigation',e=>events.push(e.detail))});const p=await c.newPage();await p.goto(base+'#/schedule');await p.waitForSelector('.gm');await p.locator('.gm').first().click();await p.waitForSelector('.sum');await p.locator('.chips a').nth(2).click();await p.locator('.chips a').nth(3).click();assert.deepEqual(await p.evaluate(()=>events.map(e=>e.name)),['tab_view','game_open','tab_view']);await p.locator('.game-nav a').nth(1).click();await p.waitForFunction(()=>events.length===4);assert.deepEqual(await p.evaluate(()=>events.map(e=>e.name)),['tab_view','game_open','tab_view','tab_view']);await c.close();
console.log(JSON.stringify({configurations:results.length,errors,outsideRequests:outside,strictModeEvents:true}));fs.writeFileSync(artifacts+'/pilot-browser-tests.json',JSON.stringify({results,errors,outside,strictModeEvents:true},null,2));
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
