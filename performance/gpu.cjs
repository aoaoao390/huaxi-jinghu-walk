// Run separately from the FPS suite. GPU elapsed includes reflection, never overlaps F3.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),http=require('http');
const results=[],[before,after]=process.argv.slice(2);
let base;const match=process.argv[4]==="control";
const server=http.createServer((q,r)=>{let u=q.url==='/'?'/index.html':q.url;
 if(!/^\/(index.html|assets\/pbr\/[\w-]+\.webp)$/.test(u)){r.writeHead(404);return r.end()}
 r.setHeader('Content-Type',u.endsWith('html')?'text/html;charset=utf-8':'image/webp');if(match&&u==='/index.html'&&base===path.resolve(before))return r.end(fs.readFileSync(base+u,'utf8').replace('dt<.011||document.hidden','document.hidden'));r.end(fs.readFileSync(base+u))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({channel:'msedge'});
try{
for(let dir of [before,after]){
 base=path.resolve(dir);const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.evaluate(async()=>{await pbrReady;const g=renderer.getContext(),ext=g.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)throw Error('No WebGL GPU timer');
 const old=render,s=window.probe={enabled:false,pending:[],times:[]};
 render=function(){
 if(!s.enabled)return old();
 if(g.getParameter(ext.GPU_DISJOINT_EXT)){for(let q of s.pending)g.deleteQuery(q);s.pending=[];s.times=[]}
 while(s.pending.length&&g.getQueryParameter(s.pending[0],g.QUERY_RESULT_AVAILABLE)){let q=s.pending.shift();s.times.push(g.getQueryParameter(q,g.QUERY_RESULT)/1e6);g.deleteQuery(q)}
 if(s.pending.length>=8)return old();
 let q=g.createQuery();g.beginQuery(ext.TIME_ELAPSED_EXT,q);old();g.endQuery(ext.TIME_ELAPSED_EXT);s.pending.push(q);
 }
 });
 for(let i=0;i<3;i++)for(let point of ['lake','walk','air']){
 await p.evaluate(k=>{birdView(k==='air');place(0);if(k==='walk')Object.assign(p,{x:111,z:14.78,yaw:Math.PI/2,pitch:.04});elapsed=2;dirty=true},point);
 await p.waitForTimeout(550);let d=await p.evaluate(async k=>{if(k==='walk')keys.add('KeyW');const s=window.probe;s.times=[];s.enabled=true;
 await new Promise(r=>setTimeout(r,2400));s.enabled=false;keys.clear();let gl=renderer.getContext();for(let q of s.pending)gl.deleteQuery(q);s.pending=[];
 let a=s.times.slice().sort((a,b)=>a-b);return {samples:a.length,ms:a.reduce((s,t)=>s+t,0)/a.length,p99:a[Math.floor(.99*a.length)]}},point);
 results.push({version:dir===before?'before':'after',point,i,...d});console.log(dir,point,d.ms.toFixed(3),d.samples)
 }
 await p.close()
}
fs.writeFileSync(match?'gpu-control.json':'gpu.json',JSON.stringify(results,null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

