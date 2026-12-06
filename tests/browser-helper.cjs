const fs=require('fs'),http=require('http'),path=require('path');
const {chromium}=require('playwright');
exports.start=async(root=path.resolve(__dirname,'..'))=>{
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;const p=path.join(root,name==='/'?'index.html':decodeURIComponent(name));if(!p.startsWith(root)){res.writeHead(403).end();return;}try{res.setHeader('content-type',p.endsWith('.json')?'application/json':p.endsWith('.js')?'application/javascript':p.endsWith('.html')?'text/html':'text/plain');res.end(fs.readFileSync(p));}catch(e){res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CLOCK_BROWSER||undefined,args:['--no-sandbox']});
 return {browser,url:`http://127.0.0.1:${server.address().port}`,close:async()=>{await browser.close();server.close();}};
}
