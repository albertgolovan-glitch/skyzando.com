// pictures of the lobby: node lobby.js file outprefix w h desk|phone xp 'tab[/part][@seconds][:css selector to click]' ...
const {open}=require('./h.js');
(async()=>{const [,,file,out,w,h,kind,xp,...views]=process.argv;
 const {b,p,errs}=await open(file,{w:+w,h:+h,phone:kind==='phone',seed:{v:1,at:5,xp:+xp,mode:'normal',look:{outfit:'drifter',body:1,skin:1,style:'tail',hair:3,chute:'issue',emote:'wave'},stats:{matches:12,wins:2,top10:7,elims:19,best:1,most:5,seconds:3900,chests:40,damage:2300},last:[{place:1,elims:4,xp:780,mode:'normal'},{place:7,elims:1,xp:260,mode:'casual'}]}});
 for(const v of views){const [,tab,part,secs,click]=v.match(/^([a-z]+)(?:\/([a-z]+))?(?:@([\d.]+))?(?::(.+))?$/);
  await p.evaluate(([tab,part])=>{document.querySelector(`[role=tab][data-tab=${tab}]`).click();if(part)document.querySelector(`[data-part=${part}]`).click()},[tab,part]);
  if(click) await p.click(click);
  await p.waitForFunction(()=>!__t.shotQueue.length,null,{timeout:40000});await p.waitForTimeout((secs||1.2)*1000);
  await p.screenshot({path:`${out}-${tab}${part?'-'+part:''}${click?'-c':''}.png`})}
 console.log(w+'x'+h,'errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
