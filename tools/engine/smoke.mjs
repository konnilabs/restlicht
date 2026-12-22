import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({channel:'chromium',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
try {
 const p=await b.newPage({viewport:{width:960,height:600},serviceWorkers:'block'})
 p.setDefaultTimeout(15000)
 const errors=[]
 p.on('pageerror', e=>errors.push(e.message))
 await p.addInitScript(()=>{
   window.restlichtFrame=s=>{window.last=s}
 })
 await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5412/')
 const click=a=>p.locator('[data-act="'+a+'"]').first().click()
 const screen=s=>p.waitForSelector('#ui[data-screen="'+s+'"]')
 await click('classics')
 // The first WebGL frame can take longer on software-rendered CI runners.
 // Keep the 15 s interaction timeout for every subsequent screen change.
 const started=performance.now()
 await click('level0')
 await p.waitForFunction(
   ()=>window.last?.id==='office' && document.querySelector('#ui[data-screen="play"] .run') !== null,
   undefined, {timeout:45000}
 )
 await screen('play')
 console.log('Office · erster Spielframe nach',Math.round(performance.now()-started),'ms')
 const start=await p.evaluate(()=>{window.canvas=document.querySelector('#world');return window.last.pose})
 await p.keyboard.press('m')
 await screen('map')
 await p.keyboard.press('5')
 await screen('play')
 await click('map')
 await screen('map')
 await p.keyboard.press('Escape')
 await screen('pause')
 await click('resume')
 await screen('map')
 await click('map')
 await screen('play')
 await p.keyboard.down('w')
 await p.waitForFunction(p=>Math.hypot(last.pose.x-p.x,last.pose.z-p.z)>.15,start)
 await p.keyboard.up('w')
 await click('pause')
 await screen('pause')
 const n=await p.evaluate(()=>last.stats.frame)
 await click('retry')
 await p.waitForFunction(n=>last.stats.frame>n,n)
 await screen('play')
 assert.deepEqual(await p.evaluate(()=>last.pose), start)
 assert.ok(await p.evaluate(()=>canvas===document.querySelector('#world')))
 assert.deepEqual(errors,[])
 console.log('Start, M, 5, HUD, Escape, XTend resume, Bewegung, Pause, Neustart, Canvas OK')
 if(process.argv.includes('--tap')){
   await p.evaluate(()=>{for(const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}))})
   await p.waitForFunction(n=>last.stats.frame>n+10,await p.evaluate(()=>last.stats.frame))
   assert.notDeepEqual(await p.evaluate(()=>last.pose),start,'Kurzer Tastendruck zwischen Frames verloren')
   console.log('Kurzer Tastendruck OK')
 }
} finally {await b.close()}
