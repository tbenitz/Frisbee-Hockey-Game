import * as T from '../vendor/three.core.min.js'
import {canvas,discModel} from './art.js?v=3'
import {dome,glow} from './dome.js?v=3'
import {loadBodies,makeAthlete} from './athlete.js?v=4'
import {pose} from './motion.js?v=4'
import {clamp,teams,len,side,unit} from './league.js?v=3'
const vec=(...a)=>new T.Vector3(...a)
export async function createView(el){
 let renderer,api
 const data=loadBodies()
 const opts={canvas:el,alpha:false,antialias:true,powerPreference:'high-performance'}
 if(navigator.gpu&&!location.search.includes('webgl')){
   try{
     if(await navigator.gpu.requestAdapter()){
       const {WebGPURenderer}=await import('../vendor/three.webgpu.min.js')
       renderer=new WebGPURenderer(opts);await renderer.init();api=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
     }
   }catch(e){console.warn('WebGPU unavailable',e);renderer=null}
 }
 if(!renderer){
   const {WebGLRenderer}=await import('../vendor/three.module.min.js')
   renderer=new WebGLRenderer(opts);api='WebGL 2'
 }
 await data
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.05,170),hall=dome(scene)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.025
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const disc=discModel(),sprites=[]
 scene.add(disc)
 const light=new T.Sprite(new T.SpriteMaterial({map:glow(),color:0xff9e37,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 light.scale.set(1.42,1.42,1.42);scene.add(light)
 let lastQuality=-1,scale=1,frames=0,windowStart=0,width=0,height=0,dirty=true
 const setQuality=q=>{
   scale=[.76,1,1.15,1.45,1.85][q];lastQuality=q
   renderer.shadowMap.enabled=hall.key.castShadow=q>=2
   dirty=true
 }
 const shadowMap=canvas(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64)
   g.addColorStop(0,'#000d');g.addColorStop(.5,'#0006');g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 for(let i=0;i<13;i++){
   let o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.82}))
   scene.add(o);o.rotation.x=-Math.PI/2;sprites.push(o)
 }
 const ring=(inner,outer,color)=>{
   let o=new T.Mesh(new T.RingGeometry(inner,outer,64),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   o.rotation.x=-Math.PI/2;scene.add(o);return o
 }
 const selected=ring(.62,.708,0x74ffcb),target=ring(.54,.59,0xffffff),spot=ring(.25,.29,0xffa728)
 const line=new T.Line(new T.BufferGeometry().setFromPoints([vec(),vec()]),new T.LineDashedMaterial({color:0xe9fff6,transparent:true,opacity:.76,dashSize:.3,gapSize:.18}))
 scene.add(line)
 let cameraTarget=vec(),cameraPos=vec(),ray=new T.Raycaster(),ground=new T.Plane(vec(0,1,0),0)
 const roster=[],upgraded=new Map()
 function lineup(g){
   for(let r of [...roster,...upgraded.values()]){scene.remove(r.mesh);r.dispose()}
   upgraded.clear()
   roster.length=0
   for(let p of g.players){
     const r=makeAthlete(p,teams[p.t?g.cfg.away:g.cfg.home],g.cfg.quality<3&&p.i!==0&&p.i!==1)
     r.low=g.cfg.quality<3&&p.i!==0&&p.i!==1;scene.add(r.mesh);roster.push(r)
   }
   dirty=true
 }
 function aim(mx,my){
   ray.setFromCamera({x:mx,y:my},camera)
   let v=ray.ray.intersectPlane(ground,vec())
   return v||ray.ray.at(36,vec())
 }
 const hand=vec(),visible=[],wrist=new T.Quaternion()
 function promote(i,p,g){
   if(!upgraded.has(i)){
     const hi=makeAthlete(p,teams[p.t?g.cfg.away:g.cfg.home])
     scene.add(hi.mesh);upgraded.set(i,hi)
   }
   return upgraded.get(i)
 }
 function redraw(g,{time:t,dt,screen,cam,angle=0,radius=10,tilt=.35,receiver,cursor,showcase=0,animation=0,zoom=false,intro=0,replay=false}){
   const q=g.cfg.quality,hero=screen==='menu',show=screen==='show',preview=hero||show
   if(q!==lastQuality||preview&&scale<.74)setQuality(q)
   if(innerWidth!==width||innerHeight!==height||dirty){
     width=innerWidth;height=innerHeight
     renderer.setPixelRatio(Math.min(scale,devicePixelRatio*1.25,Math.sqrt(4200000/(width*height))))
     renderer.setSize(width,height,false);camera.aspect=width/height;dirty=false
   }
   if(windowStart===0)windowStart=t
   frames++
   if(t-windowStart>1.8){
     let fps=frames/(t-windowStart)
     if(!preview&&q!==4&&fps<39&&scale>.55){scale=Math.max(.52,scale*(fps<15?.59:.87));dirty=true}
     if(fps>57&&scale<[.76,1,1.15,1.45,1.85][q]-.08){scale+=.065;dirty=true}
     windowStart=t;frames=0
   }
   let sel=g.players[g.sel],f=g.players[g.carrier]||g.disc||sel
   if(g.cfg.watch)sel=f.id!=null?f:g.players[g.disc?.shooter??0]
   let fp=cam===4&&!preview&&!intro,carry=hero?0:show&&animation!==2?showcase:g.carrier
   hall.update(g,t,q)
   for(let r of upgraded.values())r.mesh.visible=false
   for(let i=0;i<12;i++){
     let r=roster[i],p=g.players[i],s=sprites[i]
     r.mesh.visible=false
     if(r.low&&((show&&showcase===i)||(!preview&&q>0&&cam!==0&&len(camera.position.x-p.x,camera.position.z-p.z)<6.5)))r=promote(i,p,g)
     visible[i]=r
     r.mesh.visible=s.visible=hero?(i===0||i===6):show?i===showcase:true
     if(!s.visible)continue
     if(hero){
       p={...p,x:i?-.48:.24,z:i?-1.57:0,face:i?.51:-.57,phase:i?1.56:4.03+.12*Math.sin(t*1.2),vx:6.4}
     }else if(show){
       const cycle=t%1.8
       p={...p,x:0,z:0,face:angle,phase:t*11,vx:animation===1?6:0,grab:animation===2&&cycle<.65?.65-cycle:0,
          throwing:animation===3&&cycle<.46?.46-cycle:0,pose:8}
     }else if(intro){
       const u=clamp(intro*1.45-.45,0,1),a=u*u*(3-2*u)
       p={...p,x:(p.t?12:-12)*(1-a)+p.x*a,z:(-15+p.i*1.4)*(1-a)+p.z*a,face:a*p.face,phase:t*11,vx:u>0&&u<1?5:0}
     }
     if(fp&&sel.id===p.id)r.mesh.visible=false
     const celebrate=g.state==='score'&&g.log.at(-1)?.team===p.t?1:0
     pose(r,p,i===carry,t,celebrate,dt)
     s.position.set(p.x,.021,p.z);s.scale.set(1.59+(p.dive||0),1.03+(p.dive||0),1)
     s.material.opacity=.9-.49*p.y
   }
   if(carry>=0){
     const arm=visible[carry].bones[5]
     hand.set(.15,-.159,.051);arm.localToWorld(hand)
     disc.position.copy(hand)
     // Seat the rim between the thumb and fingers, even through a pivot.
     disc.quaternion.copy(arm.getWorldQuaternion(wrist));disc.rotateX(Math.PI/2)
     disc.rotateZ(-.08);disc.rotateY(.19)
   }else if(g.disc){
     let d=g.disc;disc.position.set(d.x,d.y,d.z)
     disc.rotation.set(.06,Math.atan2(d.vx,d.vz),d.tilt,'YXZ');disc.rotateY(d.rotation)
   }
   if(show&&animation===3){
     const u=t%1.8
     if(u>.17&&u<1){
       const progress=Math.min(.6,u-.17)*7
       disc.position.set(progress*Math.sin(angle)-.21,1.32+progress*.06,progress*Math.cos(angle)+.41)
       disc.rotation.y=t*36
     }
   }
   disc.visible=!(show&&animation===3&&t%1.8>.65&&t%1.8<1)
   if(show&&animation===2){
     const u=t%1.8
     visible[showcase].bones[5].localToWorld(hand.set(.15,-.159,.051))
     disc.position.copy(hand)
     if(u>.79){
       const reach=Math.min(4,(1.8-u)*4)
       disc.position.z+=Math.cos(angle)*reach;disc.position.x+=Math.sin(angle)*reach
     }
   }
   light.position.copy(disc.position);light.visible=!preview
   const sd=sprites[12];sd.scale.set(.52,.4,1);sd.position.set(disc.position.x,.025,disc.position.z)
   selected.visible=!preview&&!fp&&!intro&&!g.cfg.watch
   selected.position.set(sel.x,.041,sel.z)
   spot.visible=!preview&&carry<0;spot.position.copy(sd.position);spot.position.y=.04
   target.visible=!!receiver&&!preview&&!intro&&!replay
   if(receiver)target.position.set(receiver.x,.035,receiver.z)
   line.visible=!!cursor&&!preview&&!intro&&!replay&&sel.id===carry&&!g.cfg.watch
   if(line.visible){
     const u=unit(cursor.x-sel.x,cursor.z-sel.z)
     const a=line.geometry.attributes.position;a.setXYZ(0,sel.x,.04,sel.z);a.setXYZ(1,sel.x+4.6*u.x,.04,sel.z+4.6*u.z)
     a.needsUpdate=true;line.computeLineDistances();line.frustumCulled=false
   }
   const focus=vec(f.x,1,f.z),player=vec(sel.x,1,sel.z)
   let at=focus.clone(),from,fov=49,rate=dt*7
   if(hero){
     const wide=clamp(camera.aspect,1,2.6)
     at.set(-.31*wide,1.22,0);from=vec(-.12*wide,.87+Math.sin(t*.62)*.015,2.36)
     fov=42;rate=1
   }else if(show){
     at.set(-.27*camera.aspect*(zoom?.39:1),zoom?1.69:.98,0)
     from=at.clone();from.z=zoom?.94:3.45;fov=37;rate=1
   }else if(intro){
     at.set(0,1,0);from=vec(-23+intro*23,12-4*intro,12+intro*4);fov=61;rate=1
   }else if(g.state==='score'&&!replay){
     let scorer=g.players.find(p=>p.name===g.log.at(-1).name&&p.t===g.log.at(-1).team)
     at.set(scorer.x,1.13,scorer.z);from=at.clone().add(vec(-side(scorer.t)*2,1,3.65))
   }else if(cam===0||cam===2){
     const dynamic=cam===2
     at.lerp(player,g.cfg.watch?0:.37);at.x=clamp(at.x+(g.cfg.watch?0:2.4),-23,23);at.y=0;at.z*=.78
     from=at.clone().add(dynamic?vec(-7,9.4,11):vec(0,13.4,16.5));from.z=Math.min(from.z,dynamic?21:22.5)
     fov=dynamic?54:56
   }else if(cam===1){at=player.clone().lerp(focus,.24);from=player.clone().add(vec(-6.2,3.95,1.33));at.x+=4;at.z+=Math.sin(angle)*4;fov=64}
   else if(cam===3){from=vec(-32,6,clamp(f.z*.44,-9,9));at.lerp(player,.28);fov=62}
   else if(cam===4){from=player.clone().add(vec(0,.72+sel.y,0));at=from.clone().add(vec(Math.cos(angle),-.075,Math.sin(angle)));rate=1;fov=83}
   else{from=at.clone().add(vec(Math.sin(angle)*radius*Math.cos(tilt),Math.sin(tilt)*radius,Math.cos(angle)*radius*Math.cos(tilt)))}
   if(replay&&cam===2){at=focus;from=at.clone().add(vec(f.x>23?-3.8:3.8,2.65,f.z>11?-6:6));fov=57}
   if(!preview&&cam!==5&&!intro){
     from.x=clamp(from.x,-32.35,32.35)
     from.z=clamp(from.z,-20,22.5)
   }
   const blend=clamp(rate,0,1)
   cameraPos.lerp(from,blend);cameraTarget.lerp(at,blend);camera.position.copy(cameraPos)
   // Do not render through the overhead scoreboard or the near lighting grid.
   camera.near=(!preview&&!intro&&!replay&&g.state!=='score'&&cam===0)?7.45:.045
   camera.fov+=(fov-camera.fov)*blend;camera.updateProjectionMatrix();camera.lookAt(cameraTarget)
   renderer.render(scene,camera)
 }
 const project=p=>{let v=p.clone().project(camera);return {x:clamp((v.x+1)*width/2,18,width-18),y:clamp((1-v.y)*height/2,18,height-18),behind:v.z>1}}
 return {api,redraw,lineup,aim,project,disc,renderer}
}
