// Gate 3 to library. The same local footprints drive meshes, collision and cartography.
function buildLifeZone(base){
 const ways=huaxiSites,H=highLevel,L=baseLevel,stone=0xded9c9,iron=0x324452,slate=0x53616a;
 const blocks=[],paths=[],courts=[],trees=[],zones=new Map(),limit=ways[2070];
 function inside(poly,x,z){
  let found=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   let [a,b]=poly[i],[c,d]=poly[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)found=!found
  }return found
 }
 function rect(x,z,w,d,a=0){
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+cos(a)*u*w/2+sin(a)*v*d/2,z-sin(a)*u*w/2+cos(a)*v*d/2])
 }
 function site(x,z,a){
  const at=(u,v)=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v];
  const part=(u,y,v,w,h,d,c,m)=>{let [xx,zz]=at(u,v);box(xx,y,zz,w,h,d,c,a,0,0,m)};
  return {at,part,solid:(u,v,w,d)=>stop(...at(u,v),w,d,a)}
 }
 function register(poly){
   const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);
   for(let i=Math.floor(min(...xs)/24);i<=Math.floor(max(...xs)/24);i++)
    for(let j=Math.floor(min(...zs)/24);j<=Math.floor(max(...zs)/24);j++){
     let k=i*128+j;if(!zones.has(k))zones.set(k,[]);zones.get(k).push(poly)
    }
 }
 function blocked(x,z){return zones.get(Math.floor(x/24)*128+Math.floor(z/24))?.some(poly=>inside(poly,x,z))||false}
 function contains(x,z){
   return (x>=131&&z>=-218&&z<=451&&x<475&&inside(limit,x,z)&&!(z< -45&&x>295)&&!(z< -130&&x>255))
    ||(x>=-109&&x<346&&z>=412&&z<733&&inside(limit,x,z))
    ||(x>112&&z>120&&z<235)||(x>100&&x<134&&z>151&&z<278)
    ||(x>276&&x<305&&z>497&&z<529&&abs(z-514-(x-287)*.59)<11)
 }
 function route(w,p){
   const cc=curve(p);paths.push({w,pts:cc.getSpacedPoints(Math.ceil(cc.getLength()/2.1))});
   walkway(p,w,false,4,.026+.00068*paths.length,0xffffff,w>=7?5:2)
 }
 // Tianjian Road and the tree-lined entrance avenue. Retain the Motion09 stadium edge.
 route(8,[[163,-216],[154,-178],[152,-150],[157,-111],[181,-41],[184,-11],[184,15],[183,72],[193,119],[211,164],[216,189],[215,213],[189,273],[156,337],[149,370],[147,407],[132,423],[113,458],[53,548],[44,559],[30,563],[-75,489],[-103,459]]);
 route(13,[[132,423],[222,474],[297,520]]);
 route(8.45,[[160,14.77],[184,14.77],[220,15],[264,14]]);
 route(6,[[153,-130],[186,-131],[220,-131],[244,-130],[276,-63],[276,-11],[264,42],[265,72],[265,110],[259,116],[221,118],[193,119]]);
 route(5,[[184,-11],[230,-12],[276,-11],[301,-16],[343,-15],[361,-4],[365,32],[356,68],[265,72]]);
 route(4,[[221,118],[221,164]]);
 route(5,[[211,164],[221,164],[268,170],[320,167],[332,175],[332,219],[325,242]]);
 route(4,[[332,163],[345,146],[363,136],[356,68]]);
 route(6,[[215,213],[282,231],[325,242],[347,255],[336,313],[339,324],[344,334],[289,417],[264,453],[250,463],[222,474]]);
 route(5,[[189,273],[266,308],[278,311],[289,311],[315,315],[336,313],[370,330],[396,342]]);
 route(5,[[278,311],[230,378],[210,406],[149,370]]);
 route(4,[[230,378],[289,417]]);
 route(6,[[119,116],[136,127],[161,129],[193,119]]);
 route(5,[[80,167],[119,185],[156,191],[177,166],[193,119]]);
 route(5,[[119,203],[157,220],[168,227],[174,240],[172,250],[151,315],[152,323],[156,337]]);
 route(4,[[26,189],[74,193],[103,195],[119,203]]);
 route(6,[[95,218],[117,219],[143,226],[168,227]]);
 route(6,[[147,407],[131,430],[92,438],[56,438],[3,435],[-49,439],[-85,445]]);
 route(5,[[53,548],[82,568],[94,586],[63,632],[47,659],[35,671]]);
 route(4,[[94,586],[115,599],[132,602],[166,588],[217,531],[247,491]]);
 route(4,[[44,559],[-10,616],[-24,646],[-45,674]]);
 route(4,[[363,136],[417,149],[442,200],[445,246],[432,298],[413,330],[396,342]]);
 route(3.6,[[387,151],[408,85],[398,47],[359,45]]);
 route(3.6,[[264,42],[307,44],[359,45]]);
 route(4,[[239,15],[237,-11],[237,-31]]);
 route(4,[[30,563],[19,547],[18,513]]);
 // A shared, tiled elevation atlas for the dormitories and public buildings.
 const facadeMaps={};
 function facade(kind){return facadeMaps[kind]??=residenceFacade(kind)}
 const roofPaint=finish.roof;
 function building(name,input,n=6,kind='dorm',entrance){
  let p=(typeof input==='number'?ways[input]:input).slice();
  if(p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();
  if(!T.ShapeUtils.isClockWise(p.map(v=>new T.Vector2(...v))))p.reverse();
  const b=max(...p.map(([x,z])=>streetHeight(x,z))),h=n*(kind==='dorm'?3.27:4.5);
  base(b);register(p);blocks.push({name,p,kind});
  let pos=[],uv=[],ids=[],best=null;
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],w=hypot(X-x,Z-z);
   if(w<.1)continue;
   const a=atan2(z-Z,X-x),cx=(x+X)/2,cz=(z+Z)/2;
   stop(cx,cz,w,.3,a);
   const {part,at}=site(cx,cz,a); // for clockwise contours +local Z faces out
   part(0,-1.23,0,w+.02,2.6,.33,0x817f74);
   part(0,h+.085,0,w+.58,.32,.87,slate);
   part(0,h-.165,.235,w+.42,.18,.71,0xe7dfcc);
   part(0,.27,.19,w+.10,.48,.39,0x676971,finish.granite);
   if(w<5.8){
    part(0,h/2,0,w+.02,h,.21,stone,finish.stucco);continue
   }
   const count=Math.max(1,Math.round(w/(kind==='dorm'?3.9:4.65))),o=pos.length/3;
   pos.push(x,0,z,X,0,Z,X,h,Z,x,h,z);uv.push(0,0,count/4,0,count/4,n/2,0,n/2);ids.push(o,o+1,o+2,o+2,o+3,o);
   for(let k=0;k<n;k++){
    part(0,k*h/n+.075,.18,w+.18,.19,.6,stone,finish.stucco);
    if(k>0)part(0,k*h/n-.083,.26,w,.13,.43,kind==='hall'?0x467577:0x967461)
   }
   for(let k=0;k<=count;k+=kind==='dorm'?3:2)part(w*(k/count-.5),h/2,.18,.31,h,.44,stone,finish.stucco);
   if(entrance&&name!=="稻香坊"){
    let [u,v]=at(0,3),d=hypot(u-entrance[0],v-entrance[1]);
    if(!best||d<best.d)best={d,cx,cz,a}
   }
  }
  if(pos.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();
   const m=mesh(g,facade(kind),0,b,0);m.receiveShadow=true
  }
  const top=new T.ShapeGeometry(new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z))));
  top.rotateX(-PI/2);mesh(top,roofPaint,0,b+h+.09,0);
  if(best){
   const {cx,cz,a}=best,{at,part,solid}=site(cx,cz,a);
   part(0,1.69,.39,5.46,3.4,.48,iron);
   for(let t=-2;t<=2;t++)part(t*1.05,1.58,.67,.98,3,.08,0x628391,finish.glazing);
   part(0,3.56,1.38,6.9,.34,3.16,stone,finish.stucco);
   part(0,3.96,2.94,5.45,.94,.11,0x24434c);
   for(let y of [3.54,4.37])part(0,y,3.003,5.38,.042,.03,0xe2bf85);
   for(let side of [-1,1]){
    part(side*2.74,1.69,.58,.38,3.38,.5,0x51666e);
    part(side*.26,1.29,.787,.044,.75,.078,0xedce95);
    for(let k=0;k<6;k++)part(side*(2.8+k*.124),1.69,.87,.072,3.38,.17,0x95674b);
   }
   part(0,2.6,.74,5.34,.109,.09,iron);
   part(0,1.07,.748,5.23,.065,.04,0xaad5cf);
   part(0,3.355,1.38,6.69,.087,3.04,0x956f55);
   part(0,3.30,2.69,5.95,.041,.087,0xffe3ad,lampMat);
   const [xx,zz]=at(0,3.03);
   if(name!=='稻香坊'){
    const [u,v]=at(0,5.5);
    if(Math.abs(streetHeight(u,v)-b)<.08)part(0,-.051,5.5,10.4,.181,11,0xc8c3b8,finish.granite)
   }huaxiStyle.plaque(name,5.38,.84,xx,3.96,zz,a);
   solid(0,.37,5.55,.7)
  }
 }
 function group(name,keys,door,floors=6,type='dorm'){
   keys.forEach((k,i)=>building(name,k,floors,type,i===0?door:null))
 }
 // Compound outlines include separate return wings. The gap at Zhu Xuan is estimated from the sand table.
 group('竹轩',[rect(314,26,65,13),rect(288,9,13,22),rect(340,8,13,23),rect(324,56,58,12),rect(317,3,12,20)],[317,44]);
 group('兰轩',[9773,2390,9755,9756,9759,9760,9762,9764,9765,9768,9769,9772,9774],[311,164]);
 group('梅轩',[1632,1633,1631,1630,1629],[260,221]);
 group('菊轩',[2123],[175,-85]);
 group('松轩',[rect(284,341,48,12,.972),rect(312,355,62,12,.972),rect(279,365,44,10,-.599)],[263,328]);
 group('荷轩',[1657,1658,1659,1660,1661],[187,463]);
 group('榕轩',[1641,1637,1638,1639,1640],[376,234]);
 group('柏轩',[1634,1635,1636],[387,338]);
 group('桂轩',[1645,1643,1644,1646],[288,410]);
 group('柳轩',[1649,1647,1648,1650,1651],[-3,633]);
 group('五谷坊',[4308],[151,-159],3,'hall');
 group('稻香坊',[3259],[230,113],2,'hall');
 group('麦馨坊',[4603,4607,4583,4586,4589,4591,4600,4601],[249,357],2,'hall');
 group('卫生所',[1642],[177,162],2,'hall');
 group('学生活动中心',[2758],[10,430],3,'hall');
 base(H);
 // Sport hall and outdoor pool share the envelope of the sports complex.
 const g=-.56, gym=site(146,524,g);
 group('体育馆',[rect(...gym.at(0,19),73,75,g)],[84,504],4,'hall');
 for(let i=-4;i<=4;i++){
   gym.part(i*7.9,18.61,19,7.78,.67,78,0x566675,finish.roof);
   if(i%2===0)gym.part(i*7.9,19,19,1.3,.28,77,0xbad3d8,finish.glazing)
 }
 for(let i=-8;i<=8;i++)gym.part(i*4.32,10,-19,.59,16.12,1.13,stone,finish.stucco);
 // Wrap the sports hall in the same metal fins and pale stone plinth as the galleries.
 for(let s of [-1,1]){
  for(let k=-8;k<=8;k++){
    if(Math.abs(k)<2)continue;
    gym.part(s*36.97,9.26,19+k*4.22,.62,17.26,.48,0xf1eadc,finish.stucco);
    gym.part(s*37.3,9.26,19+k*4.22,.09,17.26,.25,huaxiStyle.jade)
  }
  gym.part(s*36.95,17.31,19,.88,.75,75.42,huaxiStyle.jade);
  gym.part(s*36.95,16.85,19,.88,.132,75.42,huaxiStyle.brass);
  gym.part(s*37.02,10.22,19,.41,3.10,16.9,huaxiStyle.jade);
  const [px,pz]=gym.at(s*37.27,19);
  huaxiStyle.plaque('体育馆',16.77,2.99,px,10.22,pz,g+s*PI/2);
  for(let k=-7;k<8;k++)gym.part(k*4.38,17.34,19+s*37.92,4.41,.68,.64,huaxiStyle.jade)
 }
 const pool=gym.at(0,-38);
 gym.part(0,.062,-38,72,.17,36,0xccc7b7,finish.granite);
 gym.part(0,.19,-38,50,.14,25,0x3eacba,finish.glazing);
 for(let k=-4;k<=4;k++){
  gym.part(0,.276,-38+k*2.55,47,.018,.12,0x2d8399);
  for(let j of [-1,1])gym.part(j*25.6,.44,-38+k*2.55,1,.55,.77,0xe9ebea)
 }
 for(let i of [-1,1]){
  gym.part(0,.61,-38+15*i,60,1.15,.21,stone);
  gym.part(i*30,.61,-38,.24,1.15,30,stone)
 }
 gym.solid(0,-38,60,30);
 courts.push([rect(...pool,60,30,g),'#5bb4c6']);
 for(let j=-2;j<3;j++){
  box(18+j*10,14,478,9.96,.61,64,0x647281,0,0,-j*.06,finish.roof)
 }
 // Canteen exterior stair, entry and bulletin shelter along the forecourt.
 base(L);
 for(let i=0;i<24;i++){
   const h=.185*(i+1);box(221+i*.36,h/2,103.6,.37,h,4.3,0xc2baac,0,0,0,finish.granite);
   box(221+i*.36,h+.5,105.6,.052,1.05,.056,iron)
 }
 box(225.18,3.36,105.6,9.71,.081,.081,iron,0,0,.474);
 box(231.6,2.22,103.6,4.6,4.44,4.3,stone);stop(227.4,103.6,13.4,4.3);
 box(233,7.98,102.7,30,.37,4.4,stone);
 box(233,7.78,102.7,29.94,.105,4.34,0x906347);
 box(233,7.99,104.92,30,.22,.08,0x345863);
 for(let k=0;k<8;k++)box(220+k*3.62,7.7,104.4,2.7,.065,.11,0xffedc9);
 box(238,5.82,101.896,5.68,1.92,.032,0x285460);
 for(let i=-1;i<=1;i+=2)box(238,5.82+i*.89,101.919,5.68,.05,.017,0xeaba74);
 for(let j=0;j<4;j++){
   let x=236+j*3.9;box(x,1.24,110,3.75,1.35,.18,0xdce6d8);box(x,2.24,110,3.92,.15,1.6,slate);
   box(x,1.66,110.11,3.63,.29,.056,j%2?0xb65e46:0x468899);
   for(let s of [-1,1])box(x+s*1.75,1.04,110,.084,2.13,.092,iron)
 }
 stop(241.9,110,15.6,.42);
 walkway([[206,109],[230,109],[255,109]],15,false,4,.057,0xffffff,15);
 box(238,5.82,101.7,5.7,3.3,.36,stone);huaxiStyle.plaque('稻香坊',5.62,1.71,238,5.82,101.97,0);
 for(let x of [211,246])box(x,3.9,104,.43,7.8,.46,stone);
 for(let j=0;j<6;j++)box(232+j*.82,1.47,101.62,.79,2.95,.16,0x557080,0,0,0,finish.glazing);
 // Courts beside the residences and outside the gym, per the digital campus tour.
 const hoop=new T.TorusGeometry(.23,.03,5,16);
 function courtAt(x,z,a,h){
  base(h);const {at,part,solid}=site(x,z,a);
  courts.push([rect(x,z,31,17,a),'#60a590']);
  part(0,.021,0,31,.067,17,0x4b9282);
  part(0,.067,0,.081,.022,15,0xf9f6ea);
  for(let s of [-1,1]){
   part(s*14,.069,0,.095,.022,15,0xf9f6ea);part(0,.069,s*7.5,28,.022,.096,0xf9f6ea);
   part(s*11.6,.063,0,4.76,.013,4.9,0xb97755);
   part(s*14.6,1.56,0,.16,3.16,.15,iron);solid(s*14.6,0,.16,.15);
   part(s*13.6,3.42,0,2,.11,.11,iron);
   part(s*12.8,3.46,0,.11,1.05,1.82,0xfcfaf3);
   const [rx,rz]=at(s*12.52,0);instance(hoop,rx,3.05,rz,1,1,1,0xd3592b,0,PI/2)
  }
  for(let j=0;j<36;j++){let u=TAU*j/36;box(...[at(1.8*cos(u),1.8*sin(u))[0],.073,at(1.8*cos(u),1.8*sin(u))[1]],.32,.02,.084,0xffffff,a-u-PI/2)}
 }
 courtAt(390,18,-.226,L);courtAt(394,0,-.226,L);
 for(let k=0;k<4;k++)courtAt(405-k*12.5,356+k*15,.895-PI/2,H);
 for(let k=0;k<3;k++)courtAt(252-k*15,531+k*15,.78-PI/2,H);
 // Front apron and mid-block paved entrances.
 base(H);
 box(18,-.05,439,54,.18,12,0xc5c1b8,0,0,0,finish.granite);
 // Distinctive gate: low inscribed wall to the left, glazed guard house to the right.
 base(H);
 const entry=site(275,506,-.541),{part,at,solid}=entry;
 part(0,.01,0,54,.065,13,0xc5b9ab,finish.granite);
 part(-2,1.15,15,1,2.18,14,0x877563,finish.granite);solid(-2,15,1,14);
 part(-2,2.3,15,1.14,.16,14.1,0x4e605f);
 part(-1.46,2.17,15,.10,.048,14,0xe2bb80);
 part(-1.4,.24,15,.24,.42,14.26,0x4e605f);
 for(let j=-3;j<=3;j++)part(-1.49,1.28,15+j*2,.026,1.73,.022,0x887662);
 for(let side of [-1,1]){
  part(0,.049,side*6.39,53.95,.032,.19,0x888783);
  part(0,.049,side*6,53.95,.032,.1,0xe5d9be);
  
 }
 
 
 part(-2,3.45,-11,7.85,.13,7.48,0xa67c56);
 part(1.16,2.49,-11,.081,.085,4.8,iron);
 part(-2,2.49,-8.04,5.23,.085,.072,iron);
 for(let j=-2;j<=2;j++)part(-2+j,1.96,-8.065,.071,1.98,.082,iron);
 part(1.13,.88,-11,.35,.12,5.08,slate);

 let [qx,qz]=at(-1.42,15);words('重庆理工大学',11.4,1.43,qx,1.32,qz,'#fff1c2',PI/2-.541);
 part(0,.029,-9.7,54,.061,6.3,0xc5b49d,finish.granite);part(-2,1.74,-11,6,3.48,5.6,stone,finish.stucco);solid(-2,-11,6,5.6);
 part(-2,3.7,-11,8,.38,7.6,slate);part(1.03,1.93,-11,.16,1.94,4.77,0x597c88,finish.glazing);
 part(-2,1.96,-8.16,5.22,1.97,.14,0x526873,finish.glazing);
 for(let j=-2;j<=2;j++)part(1.16,1.96,-11+j*.91,.08,2,.065,iron);
 part(-2,3.05,-8.07,2.5,.68,.12,iron);
 let [px,pz]=at(-2,-7.96);huaxiStyle.plaque('3号门',2.46,.658,px,3.05,pz,-.541);
 for(let k of [-1,1]){
   part(-4,1.5,k*.87,.18,3,.18,iron);solid(-4,k*.87,.18,.18);
   part(-4,.9,k*3.11,.09,.15,4.44,0xfdfbf2);solid(-4,k*3.11,.09,4.44);
   for(let i=0;i<7;i++)part(-3.94,.91,k*(1.1+i*.64),.04,.146,.29,0xc34037)
 }
 part(-4,3,0,1,.24,2.2,slate);
 // Pedestrian passage between the two bollards stays open.
 for(let i=0;i<10;i++)bush(...at(.4,8+i*1.42),.79);
 part(0,.015,9.9,54,.065,6.3,0xc5b49d,finish.granite);
 for(let i=0;i<2;i++)blocks.push({kind:'gate',name:'三号门',p:i?rect(...at(-2,-11),6,5.6,-.541):rect(...at(-2,15),1,14,-.541)});
 // Wooded helipad approach, service road between the second hall and rear stadium.
 const pad=[138,207];
 const disc=mesh(new T.CircleGeometry(12.3,48),paint(0x707579),pad[0],H+.062,pad[1],false);disc.rotation.x=-PI/2;
 for(let j=0;j<60;j++){let a=j*TAU/60;box(138+8*cos(a),.08,207+8*sin(a),.85,.029,.29,0xe9e8d8,-a-PI/2)}
 for(let s of [-1,1])box(138+s*2.35,.08,207,.91,.026,7.65,0xe9e8d8);
 box(138,.08,207,4.7,.026,.94,0xe9e8d8);
 // Plant only where trunks, crowns and lampposts have room. Avoid the existing pitch.
 function clear(x,z,r){
   if(!contains(x,z)||hypot(x-138,z-207)<14||z>230&&z<424&&x<145||z>405&&z<436&&x<113)return false;
   for(let [p] of courts)if(inside(p,x,z))return false;
   for(let [u,v] of [[0,0],[0,r],[0,-r],[r,0],[-r,0]])if(blocked(x+u,z+v))return false;
   if(z>430&&z<596&&x>80&&x<212&&inside(ways[9796],x,z))return false;
   return !paths.some(({pts,w})=>distSq(pts,x,z)<(w/2+1.1)**2)
 }
 for(let [i,{pts,w}] of paths.entries()){
   for(let k=4;k<pts.length-2;k+=i<2?5:8){
    const {x,z}=pts[k],dir=atan2(pts[k+1].z-z,pts[k+1].x-x);
    for(let s of [-1,1]){
      const dx=x-s*(w/2+2.2)*sin(dir),dz=z+s*(w/2+2.2)*cos(dir);
      if(!clear(dx,dz,3.3)||trees.some(([a,b])=>hypot(dx-a,dz-b)<5))continue;
      if(dx>236&&dz>487&&dx<310&&dz<547)continue;
      base(streetHeight(dx,dz));
      if(k%3===0&&s<0)lamp(dx,dz,i<3?-dir-PI/2:undefined);
      else{tree(dx,dz,R(7,11),k%11===0?1:0,i<3);trees.push([dx,dz]);bush(dx,dz,1.38)}
    }
   }
 }
 for(let i=0;i<680;i++){
   let x=R(-65,465),z=R(-212,729);
   if(z>467&&z<550&&x>225||x<174&&z<440||!clear(x,z,4.5)||trees.some(([a,b])=>hypot(x-a,z-b)<6))continue;
   base(streetHeight(x,z));tree(x,z,R(8,14),i%19===0?1:0,false);trees.push([x,z])
 }
 // Crown layers behind the entry wall. Isolate the generator from route placement.
 const saveSeed=seed;
 base(H);
 for(const [u,v,h] of [[-6,19,10],[-5,12,8],[-12,15,12],[-8,-17,11],[7,19,9],[16,21,11]]){
  const [x,z]=at(u,v);if(!blocked(x,z))tree(x,z,h,0,false)
 }
 for(let j=0;j<22;j++)bush(...at(-.49,8.3+j*.63),.60+.16*sin(j));
 seed=saveSeed;
 const places=[
  ['三号门',296,522,1.21,.036],['天健路',149,384,.24,.025],['体育馆',112,479,-2.26,.18],['游泳池',221,484,1.06,.025],
  ['学生活动中心',17,434,PI,.24],['停机坪',137,225,0,-.14],['卫生所',178,155,1.53,.12],
  ['稻香坊',218,117,-.43,.17],['麦馨坊',243,360,1.1,.15],['五谷坊',191,-131,0,.18],
  ['竹轩',317,44,0,.17],['兰轩',309,163,0,.17],['梅轩',259,225,PI,.17],['菊轩',167,-83,-1.57,.16],
  ['松轩',258,339,-1.04,.16],['荷轩',187,453,-.53,.17],['榕轩',383,232,0,.17],
  ['柏轩',383,336,0,.17],['桂轩',289,415,-.82,.19],['柳轩',0,633,PI,.19]
 ];
 function area(x,z){
   if(!contains(x,z)||x<151&&z<177)return;
   if(z>238&&z<420&&x<144)return;
   let closest=36,name;
   for(const [label,X,Z] of places){let d=hypot(x-X,z-Z);if(d<closest){closest=d;name=label}}
   if(name)return name;
   if(distSq(paths[0].pts,x,z)<60)return '天健路';
   if(distSq(paths[1].pts,x,z)<85)return '三号门林荫大道';
   return z>423?'体育生活区':x>175?'学生生活区':undefined
 }
 function map(c){
  c.save();
  const polygon=(p,col)=>{c.fillStyle=col;c.beginPath();for(let [x,z] of p)c.lineTo(x,z);c.closePath();c.fill()};
  c.strokeStyle='#99b3a1';c.lineWidth=1.45;c.beginPath();for(const [x,z] of [...limit.slice(-4),...limit.slice(0,13)])c.lineTo(x,z);c.stroke();
  for(const [x,z] of trees){c.fillStyle='#a6c796';c.beginPath();c.arc(x,z,3.3,0,TAU);c.fill()}
  for(let n of [1,0])for(const {w,pts} of paths){
    c.lineWidth=w+n*1.8;c.strokeStyle=n?'#c4c8b1':'#fffaf0';c.beginPath();for(let v of pts)c.lineTo(v.x,v.z);c.stroke()
  }
  for(let [p,col] of courts){polygon(p,col);c.lineWidth=.8;c.strokeStyle='#fff';c.stroke()}
  c.fillStyle='#798686';c.beginPath();c.arc(138,207,12,0,TAU);c.fill();c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.font='bold 16px Arial';c.fillText('H',138,207);
  for(const {p,kind} of blocks){
    polygon(p.map(([x,z])=>[x+1.5,z+3]),'#7c837556');polygon(p,kind==='hall'?'#bb7854':kind==='gate'?'#26615f':'#919aab')
  }
  c.restore()
 }
 function labels(c){
  c.save();c.fillStyle='#28483e';c.strokeStyle='#f5f6e9';c.lineWidth=4;c.textAlign='center';c.textBaseline='middle';c.font='bold 17px Microsoft YaHei';
  for(let [s,x,z] of [['三号门',350,516],['体育馆',148,537],['学生活动中心',15,489],['生活区',428,99],['天健路',173,261],['林荫大道',127,458]]){
   c.strokeText(s,x,z);c.fillText(s,x,z)
  }c.restore()
 }
 return {contains,blocked,area,places,map,labels,paths,blocks,courts,trees}
}


