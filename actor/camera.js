// The camera is available before the VRM and actor modules finish loading.
window.followCamera=function(cam,allowed,config={distance:3.5,height:1.1,pitchBias:.265}){
 const {distance,height,pitchBias}=config
 // Add an elevation offset to the orbit without modifying the player's look input.
 const offsets=[0,.245,-.185]
 let y=0,arm=distance,level=0,elevation=0
 return {
  setLevel(index){level=index},
  track(floor,snap,dt){
    elevation=snap?offsets[level]:elevation+(offsets[level]-elevation)*(1-Math.exp(-9*dt))
    y=snap?floor:y+(floor-y)*(1-Math.exp(-16*dt))
    arm=snap?distance:arm+(distance-arm)*(1-Math.exp(-6*dt))
  },
  apply(p){
    const pitch=Math.max(-.9,Math.min(.21,p.pitch-pitchBias-elevation))
    const x=Math.sin(p.yaw),z=Math.cos(p.yaw)
    for(let d=.4;d<arm;d+=.15){
      if(!allowed(p.x+x*d,p.z+z*d)){arm=Math.max(.88,d-.17);break}
    }
    cam.position.set(p.x+x*arm*Math.cos(pitch),y+height-arm*Math.sin(pitch),p.z+z*arm*Math.cos(pitch))
    cam.rotation.set(pitch,p.yaw,0,'YXZ')
  }
 }
}
