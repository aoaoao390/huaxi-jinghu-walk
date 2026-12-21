export {createScooter} from './scooter.js'
import {followCamera} from './camera.js'
import {loadProfile} from './assets.js'
import {loadModel} from './model.js'

// Factory accepts a separate input driver for a future NPC. Each actor has its own mixer.
export async function createController(host,path,factory=loadModel){
 const {renderer,cam,surface,standHeight,allowed,terrainFactor}=host
 const config=await loadProfile(path)
 const actor=await factory(renderer,cam,surface,config,host.weather)
 const camera=followCamera(cam,allowed,config.follow)
 let reseat=true
 return {
   actor,config,camera,
   speed(p){
     return actor.speed*(.19+.81*terrainFactor(p.x,p.z))
   },
   step(p,dt,time,move,visible,reset){
     const x=p.x,z=p.z
     move(dt)
     actor.root.visible=visible
     if(!visible){reseat=true;return}
     const y=standHeight(p.x,p.z)
     const snap=reset||reseat||Math.hypot(x-actor.st.x,z-actor.st.z)>.55
     camera.track(y,snap,dt)
     reseat=false
     const delta=Math.max(.00001,dt)
     actor.update(dt,time,p,y,(p.x-x)/delta,(p.z-z)/delta,snap,terrainFactor(p.x,p.z))
   }
 }
}
