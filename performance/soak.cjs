// Edge offline build: native desktop walk, plus preset checks on the same path.
const fs=require('fs'),{chromium}=require('playwright-core'),file=require('url').pathToFileURL(require('path').resolve(process.argv[2])).href;
(async()=>{const b=await chromium.launch({channel:'msedge'});try{
 const p=await b.newPage({viewport:{width:1920,height:1080}}),log=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file);await p.waitForFunction(()=>frame>2);
 for(let mode of ['默认','流畅','均衡','高清','极致']){
 if(mode!=='默认'){await p.click('#graphics');await p.selectOption('#presetG',mode);await Promise.all([p.waitForEvent('load'),p.click('#applyG')]);await p.waitForFunction(()=>frame>2)}
 await p.evaluate(async()=>{await pbrReady;const old=renderer.render;window.sample={};renderer.render=function(s,c){
 const result=old.call(this,s,c);if(sample.enabled){sample.calls+=this.info.render.calls;sample.tri+=this.info.render.triangles;
 if(c===cam)sample.ts.push(performance.now())}return result}});
 for(let i=0;i<3;i++){
 await p.evaluate(()=>{Object.assign(p,{x:111,z:14.775,yaw:Math.PI/2,pitch:.04});bob=sx=sz=0;dirty=true;area()});await p.waitForTimeout(700);
 const data=await p.evaluate(async duration=>{
 let a=reflections;Object.assign(sample,{enabled:true,ts:[],calls:0,tri:0});keys.add('KeyW');await new Promise(r=>setTimeout(r,duration));keys.clear();sample.enabled=false;
 let {ts,calls,tri}=sample,n=ts.length,ft=(ts[n-1]-ts[0])/(n-1),times=ts.slice(1).map((x,i)=>x-ts[i]).sort((a,b)=>b-a),l=times.slice(0,Math.ceil(.01*times.length));
 return {quality,res:[canvas.width,canvas.height],n,endX:p.x,fps:1000/ft,ft,low:1000*l.length/l.reduce((a,b)=>a+b,0),calls:calls/n,tri:tri/n,refl:reflections-a,max:times[0],slow:times.filter(v=>v>16.67).length}
 },mode==='默认'?20000:3500);
 console.log(mode,i,data.fps.toFixed(1),data.low.toFixed(1),data.endX.toFixed(1));log.push({mode,i,...data});fs.writeFileSync('soak.json',JSON.stringify({log,errors},null,2))
 }
 }
}finally{await b.close()}})()
