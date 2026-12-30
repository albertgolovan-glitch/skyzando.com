// first page error, quickly: FILE
const h=require('./h.js');const {chromium}=require('playwright');const L=chromium.launch.bind(chromium);
chromium.launch=async o=>{const b=await L(o),n=b.newPage.bind(b);b.newPage=async q=>{const p=await n(q);p.on('pageerror',e=>{console.log('ERR',e.message.slice(0,900),(e.stack||'').split('\n').slice(1,4).join(' | ').slice(0,300));setTimeout(()=>process.exit(1),300)});p.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to load/.test(m.text())){console.log('LOG',m.text().slice(0,1500));}});return p};return b};
setTimeout(()=>{console.log('no answer in 45 s');process.exit(2)},45000);
h.open(process.argv[2],{w:320,h:200}).then(async({p})=>{await p.waitForTimeout(4000);console.log('started');process.exit(0)});
