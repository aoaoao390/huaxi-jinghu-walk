// Huaxi — local metres. Named OSM footprints anchor the classroom ranges.
// The VR tour supplies openings, landscaping and relative field placement.
// Offsets on the south side are estimates, not a geodetic transform.
function buildTeachingZone({block,roof,setBase}){
 const H=highLevel,L=baseLevel;
 const hall4={x:-72,z:84,angle:-.607};
 const sports={x:31,z:326,spacing:118,radius:36.5,straight:84.4,lanes:8,lane:1.22};
 const cream=0xe9e6da,ash=0xa8a69e,iron=0x374650,glass=finish.glazing,wall=finish.stucco;
 const contacts=[],footprints=[],paths=[],yards=[];
 function path(points,width){
   walkway(points,width,false,4,.028+.001*paths.length,0xffffff,width>5?6:3);
   paths.push([curve(points).getSpacedPoints(70),width]);
 }
 function yard(x,z,w,d,h,rot=0){
   const m=mesh(new T.PlaneGeometry(w,d),finish.street,x,h+.009,z,false);
   m.rotation.set(-PI/2,rot,0,'YXZ');m.receiveShadow=true;
   yards.push([x,z,w,d,rot]);
 }
 function localSite(x,z,a=0){
   const at=(i,j)=>[x+cos(a)*i+sin(a)*j,z-sin(a)*i+cos(a)*j];
   const part=(i,y,j,w,h,d,tint,mat)=>{let [px,pz]=at(i,j);box(px,y,pz,w,h,d,tint,a,0,0,mat)};
   const solid=(i,j,w,d)=>stop(...at(i,j),w,d,a);
   return {at,part,solid}
 }
 // Classroom wings with recessed mullions, side returns and deep roof eaves.
 function wing(x,z,w,d,n,a=0){
   footprints.push([x,z,w,d,a]);
   if(!a){block(x,z-d/2,w,d,0,n,Math.round(w/4.9));return}
   const {part,solid}=localSite(x,z,a),h=n*3.94,bays=Math.round(w/4.8),step=w/bays;
   part(0,h/2,0,w,h,d,0xcfcac0,wall);solid(0,0,w,d);
   part(0,h+.12,0,w+2,.43,d+2.3,iron,finish.roof);
   for(let s of [-1,1]){
    for(let i=0;i<n;i++){
     const y=i*3.94;
     part(0,y+2.08,s*(d/2+.09),w-.5,2.9,.23,0x57717f,glass);
     part(0,y+.2,s*(d/2+.31),w,.47,.86,cream,wall);
     part(0,y+2.93,s*(d/2+.25),w,.09,.14,iron);
     for(let k=0;k<bays;k++)for(let r of [.32,.65])
       part((k+r)*step-w/2,y+2,s*(d/2+.22),.091,3,.17,iron)
    }
    for(let k=0;k<=bays;k++)part(k*step-w/2,h/2,s*(d/2+.25),.49,h,.98,cream,wall)
   }
 }
 function gallery(x,z,w,a,levels=4){
   const {at,part,solid}=localSite(x,z,a),bays=Math.ceil(w/6.5),h=3.94*levels;
   for(let k=0;k<=bays;k++)for(let s of [-1,1]){
    let u=w*(k/bays-.5);part(u,h/2,s*1.79,.51,h, .53,cream,wall);solid(u,s*1.79,.51,.53);
    contacts.push([...at(u,s*1.79),1.65,1.65,a]);
    part(u,.54,s*1.79,.57,1.08,.59,0x7b8387,finish.granite);
    part(u,1.1,s*1.79,.57,.065,.59,0xc3a87b)
   }
   for(let i=1;i<=levels;i++){
    const y=i*3.94;
    part(0,y,0,w+.65,.42,4.5,cream,wall);
    part(0,y-.28,0,w,.14,4,ash);
    for(let s of [-1,1]){
     part(0,y+1.23,s*1.94,w,.09,.1,iron);
     part(0,y+.34,s*1.94,w,.08,.1,iron);
     part(0,y-.122,s*2.258,w+.58,.105,.054,0x395762);
     part(0,y+.14,s*2.263,w+.57,.043,.04,0xc2aa78);
     for(let k=0;k<bays;k++)part(w*((k+.5)/bays-.5),y-.362,s*1.49,2.63,.042,.117,0xfceac5,lampMat);
     for(let k=-w/2;k<w/2;k+=.29)part(k,y+.77,s*1.94,.04,.94,.045,iron)
    }
   }
 }
 function tower(x,z,a){
   const {part,solid}=localSite(x,z,a);
   footprints.push([x,z,7,6,a]);solid(0,0,7,6);
   part(0,11,0,7,22,6,cream,wall);part(0,22,0,8,.39,7,iron,finish.roof);
   part(0,10,-3.19,5.45,19.6,.45,0x577783,glass);
   for(let j=-2;j<=2;j++)part(1.34*j,10,-3.48,.083,19.6,.14,iron);
   for(let k=0;k<=10;k++)part(0,.3+1.94*k,-3.5,5.5,.1,.16,iron)
 }
 function bed(x,z,w,d,n,autumn=false){
   box(x,.35,z,w+.04,.07,d+.04,huaxiStyle.jade);
   box(x,.16,z,w,.39,d,ash,0,0,0,finish.granite);stop(x,z,w,d);
   box(x,.37,z,w-.37,.19,d-.37,0x576b42);
   for(let j=0;j<w*d/1.8;j++)bush(x+R(.6-w/2,w/2-.6),z+R(.6-d/2,d/2-.6),1.14);
   for(let j=0;j<n;j++)tree(x+(w>d?((j+.5)/n-.5)*w:0),z+(w>d?0:((j+.5)/n-.5)*d),R(7.6,11),autumn&&j===0?1:0)
 }
 function plate(name,x,z,a=PI){
   box(x,3.36,z,5,.97,.14,huaxiStyle.ink,a);
   huaxiStyle.plaque(name,4.96,.92,x+.09*sin(a),3.36,z+.09*cos(a),a)
 }
 // The two existing front courts, stair flights and all lake-side geometry remain in place.
 path([[-14,21],[-23,32],[-28,51],[-28,84],[-24,111],[-23,139],[-14,169]],6);
 path([[-26,101],[-38,106],[-48,100.7],[-72,84],[-92,70.1]],5.8);
 path([[-43,103],[-52,113],[-62,127]],4);
 path([[84,36],[84,47],[85,58],[87.8,65],[88,81],[86,110],[88,147],[78,168]],2.45);
 path([[141,23],[155,35],[156,76],[148,103],[119,116],[94,113],[82,112]],6.4);
 path([[-29,111],[0,111],[35,111],[72,111],[89,111]],6);
 path([[-62,127],[-43,152],[-12,168],[39,175],[83,166],[111,147],[119,116]],7);
 path([[-14,168],[-15,189],[-8,206],[5,216],[21,222]],4.5);
 path([[80,167],[93,190],[107,205],[92,218],[45,222],[21,222]],6);
 path([[21,222],[31,231],[31,245],[31,263]],6);
 // First hall retaining walls, upper tree line and rear gallery.
 setBase(H);
 for(let s of [-1,1]){
   const x=33+s*25.2;
   for(let i=0;i<17;i++)box(x,2.13,44+i*1.94,4.05,4.26,.074,0x747773);
   words('博 园',3.2,.9,x,2.46,42.91,'#423e36',PI);
   bed(33+s*19,101.5,14,4.5,2);
 }
 yard(33,106,54,15,H);
 // Second hall rear court. Keep the walk underneath the elevated link open.
 setBase(L);
 yard(115,83,52,17,L);yard(152,63,5,56,L);
 wing(114,97,36,11,5);gallery(97,83,18,PI/2,4);
 bed(114,83.5,14,3.6,3);lamp(127,88,0);lamp(101,78,PI);
 for(let x of [100,104,108,112,116,120,124,128]){
   box(x,.023,89,.075,.02,4,0xffffff);box(x,.023,76.5,.075,.02,3.6,0xffffff)
 }
 // Parked cars against the classroom edges (shared instanced coachwork).
 function car(x,z,col){
   stop(x,z,2.02,4.5);contacts.push([x,z,2.05,3.74,0]);
   box(x,.35,z,1.92,.11,4.34,0x263344);
   box(x,.68,z-2.17,.69,.2,.05,0x283744);
   box(x,.49,z-2.18,.42,.12,.04,0x4677a3);
   box(x,.57,z,1.9,.69,4.3,col);
   box(x,1.06,z,1.78,.57,2.71,0x34464d,0,0,0,glass);
   box(x,1.39,z,1.7,.12,2.6,col);
   for(let s of [-1,1]){
     box(x,.99,z+1.49*s,1.75,.12,.88,0x364f59,0,.76*s);
     box(x+.91*s,1.08,z,.06,.63,.11,col);
     box(x+.94*s,1.075,z-1.15,.29,.138,.23,col);
     for(let j of [-1,1])box(x+.957*s,.805,z+j*.62,.026,.048,.22,0xd4dad3);
     box(x+.6*s,.69,z-2.16,.48,.17,.04,0xf2edd9);
     box(x+.6*s,.73,z+2.16,.48,.16,.04,0xba4d38);
     for(let t of [-1,1]){
       instance(rod,x+.9*s,.325,z+1.45*t,.66,.28,.66,0x262b30,0,0,PI/2);
       instance(rod,x+1.04*s,.325,z+1.45*t,.37,.035,.37,0xacb3b1,0,0,PI/2)
     }
   }
 }
 car(102,88.6,0xece9df);car(126,88.6,0x405261);car(118,76.8,0x963f30);
 // Third hall: classroom bars around a lower single-storey annex and open bridge.
 setBase(H);
 yard(36,119,92,24,H);
 wing(9,129.5,32,11,5);wing(41,138.5,32,11,5);wing(70,132,25,10,5);
 wing(39,155,28,11,4);tower(60,144,0);
 gallery(20,113,28,PI/2,4);gallery(61.8,112.5,30,PI/2,4);
 
 box(41,2.36,135.5,27,4.72,14,cream,0,0,0,wall);
 stop(41,135.5,27,14);
 for(let k=-3;k<=3;k++){
   let x=41+k*3.65;
   box(x,1.89,128.38,3.25,2.89,.22,0x48636c,0,0,0,glass);
   box(x,3.8,128.35,3.3,.77,.18,iron);
   box(x,1.8,128.22,.09,2.98,.08,iron)
 }
 plate('第三教学楼',41,128.07);
 bed(5,119,15,4.6,2);bed(72,120,8,5,1,true);
 for(let x of [11,29,53,79])lamp(x,115.6);
 for(const [x,c] of [[31,0x405568],[34,0xece9df],[49,0x526272],[52,0x883533]])car(x,125,c);
 for(let j=0;j<34;j++){
    let x=R(66.1,70.3),z=R(117.8,121.9),h=R(4.5,8);
    instance(rod,x,h/2,z,.065,h,.065,0x657440);
    for(let y of [.6,.82,.95])instance(stone,x+R(-.6,.6),y*h,z,1.48,1.86,1.19,pick(greens),j)
 }
 for(let x of [-20,0,31,49,57,75]){tree(x,105,R(6.8,10),x===57?1:0);bush(x,105,1.6)}
 // Fourth hall follows the diagonal cadastral outline. Side approach between planted beds.
 const {x:fx,z:fz,angle:a}=hall4,{at}=localSite(fx,fz,a);
 yard(fx,fz,52,35,H,a);
 wing(...at(-2,-19),43,11,5,a);wing(...at(-3,19),37,12,5,a);
 wing(...at(-4,-33),35,10,4,a);
 gallery(...at(-20,0),27,a+PI/2);gallery(...at(16,0),28,a+PI/2);
 tower(...at(18,16),a);plate('第四教学楼',...at(21.64,16),a+PI/2);
 for(let i of [-9,6])for(let j of [-9,9])bed(...at(i,j),7,3.5,1,i>0);
 for(let i of [-22,21])lamp(...at(i,5),a+PI/2);
 for(let [x,z] of [[-36,59],[-43,79],[-40,88],[-36,124],[-37,115],[-31,119],[-35,97],[-35,75],[-62,67],[-13,89],[4,95],[-3,98]])tree(x,z,R(8,14),x===-36?1:0);
 for(const [x,z] of [[-33,84],[-38,91],[-33,115],[-48,121],[-30,139],[-17,132],[-14,118],[-12,76],[-21,56],[-36,48],[-41,54],[-108,68],[-110,98],[-89,122],[-100,122]]){
   tree(x,z,R(8,13),z===115?1:0);for(let i=0;i<6;i++)bush(x+R(-2,2),z+R(-1.6,1.6),1.45)
 }
 // Dual fields share markings and geometry. Draw at 10 texels/metre to retain lane lines.
 const {x:mid,z:cz,spacing,radius,straight,lanes,lane}=sports;
 const track=texture(1024,2048,(c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/100,h/200);
   const half=straight/2;
   function oval(r){
     c.beginPath();c.arc(0,-half,r,PI,TAU);c.arc(0,half,r,0,PI);c.closePath()
   }
   oval(radius+lanes*lane+.6);c.fillStyle='#bf6856';c.fill();
   c.save();oval(radius);c.clip();
   c.fillStyle='#b46455';c.fillRect(-40,-90,80,180);
   for(let k=0;k<20;k++){
     c.fillStyle=k%2?'#6da374':'#5b9567';c.fillRect(-35,-54+k*5.4,70,5.5)
   }
   c.restore();
   c.strokeStyle='#fff5de';c.lineWidth=.124;
   for(let k=0;k<=lanes;k++){oval(radius+k*lane);c.stroke()}
   for(let s of [-1,1]){
     for(let i=0;i<lanes;i++){
       c.fillStyle='#fff7e9';c.font='bold 1.2px Arial';c.textAlign='center';
       c.fillText(1+i,s*(radius+lane*(i+.5)),s*40);
       c.fillRect(s*(radius+i*lane),s*37,s*lane,.12)
     }
     c.strokeRect(-20.16,52.5*s,40.32,-16.5*s);
     c.strokeRect(-9.16,52.5*s,18.32,-5.5*s);
     c.beginPath();c.arc(0,41.5*s,.22,0,TAU);c.fill();
     c.beginPath();c.arc(0,41.5*s,9.15,s>0?PI+.65:.65,s>0?TAU-.65:PI-.65);c.stroke()
   }
   c.strokeRect(-33,-52.5,66,105);c.strokeRect(-33,0,66,0);
   c.beginPath();c.arc(0,0,9.15,0,TAU);c.stroke();
   c.fillRect(-.19,-.19,.38,.38);
   for(let i=0;i<46000;i++){c.fillStyle=i%2?'#ffe5b512':'#15281a12';c.fillRect(R(-46,46),R(-89,89),.11,.115)}
 });
 const rubber=paint(0xffffff,{map:track,alphaTest:.48,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 huaxiStyle.trackFinish(rubber,grassTex);
 const surface=new T.PlaneGeometry(100,200);
 for(let s of [-1,1]){
   const x=mid+s*spacing/2;
   box(x,-.18,cz,99,.37,187,s<0?0x518e89:0x59958b);
   const pitch=mesh(surface,rubber,x,H+.032,cz,false);
   pitch.rotation.x=-PI/2;pitch.receiveShadow=true;
   for(let t of [-1,1]){
    const z=cz+52.5*t;
    box(x,2.45,z,7.46,.12,.12,0xfffdf4);
    box(x,.088,z+2*t,7.4,.079,.072,0xdbe3d9);
    box(x,2.42,z+.83*t,7.34,.048,.048,0xe4eee9);
    for(let u of [-1,1]){
     box(x+u*3.66,1.22,z,.12,2.44,.12,0xffffff);stop(x+u*3.66,z,.12,.12);
     box(x+u*3.66,2.42,z+t*.415,.075,.076,.83,0xf7f4ea);
     beam(new V(x+u*3.66,2.43,z+.83*t),new V(x+u*3.66,.06,z+2*t),.081,0xe6ede9);
     for(let i=1;i<10;i++)box(x+u*3.66,i*.24+.07,z+t*(1-i*.058),.017,.016,2-i*.116,0xdee5e5)
    }
    for(let i=-13;i<=13;i++){
     beam(new V(x+i*.28,2.4,z+.83*t),new V(x+i*.28,.08,z+2*t),.017,0xd0dbd3);
     box(x+i*.28,2.4,z+t*.41,.017,.018,.83,0xf8f7e6)
    }
    for(let i=1;i<11;i++)box(x,.2*i,z+(2-(.2*i-.08)*.504)*t,7.33,.018,.018,0xdbdfd4);
    
    stop(x,z+t*1.3,7.4,1.35);
    for(let u of [-1,1]){
     let xx=mid+9.2*u,zz=cz+t*70;
     if(s===1){
      instance(rod,xx,10,zz,.38,20,.38,iron);stop(xx,zz,.48,.48);
      box(xx,20,zz,.26,2.5,4.8,iron);
      for(let b=-2;b<=2;b++)for(let j=0;j<3;j++)box(xx+.19*u,19.18+.84*j,zz+b*.88,.24,.65,.74,0xfff9d9,0,0,.21*u,lampMat)
     }
    }
   }
   // Two stepped spectator terraces with coloured bench rows and aisle openings.
   for(let j=-5;j<=5;j++){
    let z=cz+10.7*j;
    for(let k=0;k<10;k++){
      let h=.43*(k+1),xx=mid+s*(8.7-k*.84);
      box(xx,h/2,z,.85,h,10.7,0xc0bcb2);
      box(xx,h+.13,z,.59,.23,9.2,abs(j)<2?0xca7550:j%2?0x438e8c:0x326d7e);
      box(xx-.25*s,h+.3,z,.1,.42,9.2,abs(j)<2?0xc07950:0x468584)
    }
   }
   for(let j=-4;j<=4;j++){
     const z=cz+j*5.2;
     box(mid+s*1.13,4.78,z,.23,9.55,.24,iron);
     beam(new V(mid+s*1.13,7.5,z),new V(mid+s*8.6,9.12,z),.155,iron);
     box(mid+s*10.11,9.27,z,.15,.43,5.22,huaxiStyle.jade);
     box(mid+s*10.2,9.12,z,.048,.068,5.2,huaxiStyle.brass);
     box(mid+s*5,9.72,z,10.33,.18,5.23,0xf7f1df,0,0,-s*.078);
     box(mid+s*5,9.57,z-2.58,10.31,.13,.095,ash,0,0,-s*.078)
   }
   huaxiStyle.plaque(s<0?'西运动场':'东运动场',13.9,1.46,mid+s*10.25,9.16,cz,s*PI/2);
   box(mid+s*10.12,9.16,cz,.19,1.56,14,huaxiStyle.ink);
   for(let j=-9;j<=9;j++){
     if(s<0||j<1)tree(x+s*R(52,57),cz+10*j,R(8.5,15),j%7===0?1:0,false);
     if(x+5*j<107)tree(x+5*j,cz+R(98,103),R(10,16),0,false)
   }
   for(let j=0;j<8;j++)lamp(x+s*50,cz-81+23*j,j%2?undefined:s>0?PI:0);
 }
 
 stop(mid,cz,18.4,117.8);
 // Woodland buffer and verge, separate from the two playing surfaces.
 for(let i=0;i<96;i++){
   const x=R(-120,120),z=R(182,232);
   if(paths.some(([line,w])=>distSq(line,x,z)<(w/2+3)**2))continue;
   tree(x,z,R(8,19),i%13===0?1:0,i%4===0)
 }
 for(let i=0;i<24;i++){
   const x=-8+i*4.8,z=R(163,167);if(x>66)continue;
   tree(x,z,R(7,13),i%9===1?1:0,false);
   bush(x,z,1.9)
 }
 for(let [x,z] of [[-18,173],[-19,192],[-3,204],[76,173],[96,201],[83,215],[20,226],[36,239]])lamp(x,z);
 for(let i=0;i<25;i++){
   let x=i%2?-193:630,z=95+i*16;
   instance(crown,x,-18,z,R(80,105),R(61,113),R(91,128),pick([0x567a63,0x78967b,0x4a715f]),i)
 }
 // Tree belts outside the two running tracks, kept clear of the marked access paths.
 for(let i=0;i<184;i++){
    let x=i%2?R(-149,-91):R(485,510),z=R(171,455);
    if(i%4===0){x=R(-108,-54);z=R(430,477)}
    tree(x,z,R(11,25),i%17===0?1:0,false)
 }
 for(const [x,z,w,d] of [[-44,112,5,5],[-40,91,7,4],[-31,116,4,4],[-37,100,3,3]]){

    bed(x,z,w,d,1,x===-40)
 }
 for(let i=0;i<26;i++){
    const x=R(-105,-36),z=R(134,170);
    if(paths.some(([line,w])=>distSq(line,x,z)<(w/2+4)**2))continue;
    tree(x,z,R(8,16),i%6===0?1:0,false)
 }
 for(let i=0;i<12;i++){
   const z=i*2+63;
   box(89.72,-1.09,z,.46,2.32,2,0x8b877d,0,0,0,finish.granite);
   box(89.72,.19,z,.61,.33,2,0xbab4a9,0,0,0,finish.granite);
   stop(89.72,z,.38,2)
 }
 const places=[['第三教学楼',39,114,-1.73,.275],['第四教学楼',-36,106,1.014,.24],['西运动场',mid-spacing/2,cz-63,PI,-.035],['东运动场',mid+spacing/2,cz-63,PI,-.035]];
 function contains(x,z){
  return (z>19&&z<135&&x>=-111&&x<164)||(z>=135&&z<=179&&x>=-75&&x<126)
   ||(z>179&&z<cz-93&&x>-42&&x<125)||(z>=cz-93&&z<cz+93&&abs(x-mid)<110)
 }
 function area(x,z){
   if(z>=cz-93)return abs(x-mid)<10&&abs(z-cz)<65?'运动场看台':x<mid?'西运动场':'东运动场';
   if(z>=165)return '运动场林荫道';
   if(x<-32&&z>35)return '第四教学楼';
   if(z>103&&x<90)return '第三教学楼';
   if(z>62&&x>90)return '第二教学楼内院';
   if(z>80&&x<65)return '第一教学楼后院';
 }
 function map(c){
   function rect(x,z,w,d,a,col){
     c.save();c.translate(x,z);c.rotate(-a);c.fillStyle=col;c.fillRect(-w/2,-d/2,w,d);c.restore()
   }
   for(const [pts,w] of paths){c.beginPath();c.lineWidth=w;c.strokeStyle='#fff9e8';for(const p of pts)c.lineTo(p.x,p.z);c.stroke()}
   for(const p of yards)rect(...p,'#f8f1de');
   for(const p of footprints)rect(...p,'#927e69');
   for(const s of [-1,1]){
    const x=mid+s*spacing/2;c.lineCap='round';
    for(const [r,col] of [[radius+lanes*lane,'#bc735a'],[radius,'#77a560']]){
     c.beginPath();c.lineWidth=r*2;c.strokeStyle=col;c.moveTo(x,cz-straight/2);c.lineTo(x,cz+straight/2);c.stroke()
    }
    c.strokeStyle='#f5f3da';c.lineWidth=1.4;c.strokeRect(x-33,cz-52.5,66,105);c.strokeRect(x-33,cz-52.5,66,52.5)
   }
   rect(mid,cz,19,118,0,'#498e96');rect(mid,cz,21,45,0,'#fff9ed');
   c.font='bold 18px Microsoft YaHei';c.fillStyle='#355345';c.textAlign='center';
   if(c.canvas.width<3000)c.fillText('运动场',mid,329)
 }
 // Snap the existing cached shadow volume to the active district. Preserve solar direction.
 let previous='';
 function focusShadow(z,x){
   let dz=z>540?693:z>380?532:z>220?385:z>53?175:0;
   let dx=x>175?Math.round((x-54)/112)*112:dz&&x<-20?-110:0;
   let key=dx+'/'+dz+'/'+phase;
   if(key===previous && sun.position.z===(phase===0?lightRig.day:lightRig.dusk).position[2]+dz)return;
   previous=key;sun.target.position.set(54+dx,0,-65+dz);
   sun.position.fromArray((phase===0?lightRig.day:lightRig.dusk).position);
   sun.position.x+=dx;sun.position.z+=dz;U.solar.value.subVectors(sun.position,sun.target.position).normalize();renderer.shadowMap.needsUpdate=true
 }
 return {places,contains,area,map,focusShadow,footprints,contacts}
}


