// node bench.cjs <directory> <output label> [rounds] [ms per view] [uncap]
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright-core');
const [dir,label='run',reps=3,ms=4000,extra='']=process.argv.slice(2),base=path.resolve(dir);
let html=fs.readFileSync(path.join(base,'index.html'));
if(extra==='control'){let src=html.toString();if(!src.includes('dt<.011||document.hidden'))throw Error('control requires stable 6f365e40');html=Buffer.from(src.replace('dt<.011||document.hidden','document.hidden'))}
const server=http.createServer((req,res)=>{if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 if(!/^\/assets\/pbr\/[\w-]+\.webp$/.test(req.url)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','image/webp');res.end(fs.readFileSync(base+req.url))});
const views={lake:[31,15,-.56,.066],road:[112,14.78,Math.PI/2,-.16],first:[39,33,Math.PI-.066,.206],second:[130,20,Math.PI+.15,.272],lower:[126,9.46,-.18,-.28],upper:[133,-20.65,-.18,-.225],steps:[130,-1.65,.01,.067],air:[31,15,0,0],walk:[111,14.78,Math.PI/2,.04]};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({channel:'msedge',headless:true,args:extra==='uncap'?['--disable-frame-rate-limit','--disable-gpu-vsync']:[]});
try{let t=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,320))});
 await t.goto('http://127.0.0.1:'+server.address().port+'/');await t.waitForFunction(()=>typeof frame==='number'&&frame>3).catch(e=>{console.log(errors);throw e});
 const meta=await t.evaluate(async()=>{
 if(!(await window.pbrReady).every(Boolean))throw Error('textures');
 let g=renderer.getContext(),r=g.getExtension('WEBGL_debug_renderer_info'),groups=[],count=0;
 scene.traverse(o=>{if(o.isMesh){count+=o.count||1;let tri=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;groups.push([o.material.name||o.material.type,o.geometry.type,o.count||1,tri*(o.count||1)])}});
 let stamps=[];for(let i=0;i<75;i++)stamps.push(await new Promise(requestAnimationFrame));
 return {gpu:g.getParameter(r.UNMASKED_RENDERER_WEBGL),timer:!!g.getExtension('EXT_disjoint_timer_query_webgl2'),aa:g.getContextAttributes().antialias,res:[canvas.width,canvas.height],sampleRAF:74000/(stamps.at(-1)-stamps[0]),count,meshes:groups.length,groups:groups.sort((a,b)=>b[3]-a[3]).slice(0,12),memory:renderer.info.memory,sculta:libGroup.children.length}
 });console.log('device',meta.gpu,meta.res,meta.sampleRAF,meta.groups.slice(0,5));
 const c=await t.context().newCDPSession(t);await c.send('Performance.enable');let results=[],data={edge:b.version(),meta,views,extra,results,errors,sha256:require('crypto').createHash('sha256').update(html).digest('hex')};
 await t.evaluate(()=>{
 const original=renderer.render,stat=window.stat={};renderer.render=function(s,v){
 const rt=renderer.getRenderTarget();let x=renderer.info.render,ca=x.calls,tr=x.triangles;original.call(this,s,v);
 if(!stat.collect)return;
 stat.calls+=x.calls-(renderer.info.autoReset?0:ca);stat.tri+=x.triangles-(renderer.info.autoReset?0:tr);
 if(rt===lakeRT)stat.refl++;
 if(v===cam){const now=performance.now();if(stat.last)stat.times.push(now-stat.last);stat.last=now;stat.n++}
 };
 });
 async function set(name){await t.evaluate(([name,a])=>{let [x,z,yaw,pitch]=a;keys.clear();sx=sz=bob=walk=0;birdView(name==='air');Object.assign(p,{x,z,yaw,pitch});area();dirty=true;elapsed=2;},[name,views[name]]);await t.waitForTimeout(720)}
 const metrics=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 for(let i=1;i<=reps;i++)for(let name of Object.keys(views)){
 await set(name);if(i===1)fs.writeFileSync(label+'-'+name+'.jpg',Buffer.from(await t.evaluate(()=>canvas.toDataURL('image/jpeg',.9).split(',')[1]),'base64'));
 let a=await metrics();
 let d=await t.evaluate(async([ms,walk])=>{
 const s=window.stat;Object.assign(s,{n:0,calls:0,tri:0,refl:0,last:0,times:[],collect:true});
 if(walk)keys.add('KeyW');let start=performance.now(),raf=0;
 do{await new Promise(requestAnimationFrame);raf++}while(performance.now()-start<ms);
 s.collect=false;keys.clear();const span=performance.now()-start,n=s.n;
 const times=s.times.slice().sort((a,b)=>b-a),avg=x=>x.reduce((a,b)=>a+b,0)/x.length,ft=avg(times),lo=avg(times.slice(0,Math.ceil(times.length*.01)));
 return {fps:1000/ft,low:1000/lo,ft,n,span,raf:raf*1000/span,calls:s.calls/n,tri:s.tri/n,refl:s.refl,over25:times.filter(t=>t>25).length,times:s.times}
 },[+ms,name==='walk']);
 let z=await metrics();d.taskMs=(z.TaskDuration-a.TaskDuration)*1000/d.n;d.scriptMs=(z.ScriptDuration-a.ScriptDuration)*1000/d.n;results.push({name,i,...d});
 console.log(i,name,d.fps.toFixed(1),d.low.toFixed(1),Math.round(d.calls),Math.round(d.tri),d.refl);
 fs.writeFileSync(label+'.json',JSON.stringify(data))
 }
 // Separate DevTools Performance capture so profiler overhead is excluded from FPS.
 await set('walk');let events=[];c.on('Tracing.dataCollected',r=>events.push(...r.value));
 await c.send('Profiler.enable');await c.send('Profiler.start');
 await c.send('Tracing.start',{categories:'devtools.timeline,v8,v8.execute,blink.user_timing,gpu,disabled-by-default-v8.gc',transferMode:'ReportEvents'});
 await t.keyboard.down('w');await t.waitForTimeout(1600);await t.keyboard.up('w');await set('lake');await t.waitForTimeout(1350);
 const done=new Promise(r=>c.once('Tracing.tracingComplete',r));await c.send('Tracing.end');await done;
 let {profile}=await c.send('Profiler.stop');let sum={};for(let e of events)if(e.ph==='X'&&e.dur){let o=sum[e.name]??={count:0,ms:0,max:0};o.count++;o.ms+=e.dur/1000;o.max=Math.max(o.max,e.dur/1000)}
 fs.writeFileSync(label+'.trace.json.gz',require('zlib').gzipSync(JSON.stringify({traceEvents:events})));fs.writeFileSync(label+'.cpuprofile',JSON.stringify(profile));
 data.timeline=sum;data.hot=profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,30).map(x=>[x.callFrame.functionName,x.hitCount,x.callFrame.lineNumber]);fs.writeFileSync(label+'.json',JSON.stringify(data));
 console.log('trace',events.length,data.hot.slice(0,7),errors.slice(0,3));if(errors.length)throw Error('browser error');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

