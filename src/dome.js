import * as T from '../vendor/three.core.min.js'
import {canvas,print} from './art.js?v=3'
import {teams,time} from './league.js?v=3'
import {arc,net,height} from './disc.js?v=3'
const pi=Math.PI
function floorTexture(){
 return canvas(3072,1638,(c,w,h)=>{
  let g=c.createRadialGradient(w/2,h/2,60,w/2,h/2,1670)
  g.addColorStop(0,'#308a83');g.addColorStop(.67,'#237170');g.addColorStop(1,'#103c4a')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<24;i+=2){c.fillStyle='#c8fff909';c.fillRect(i*w/24,0,w/24,h)}
  c.translate(w/2,h/2);c.scale(w/60,h/32)
  function circle(x,y,r,start=0,stop=pi*2,fill=null){
   c.beginPath();c.arc(x,y,r,start,stop);if(fill){c.fillStyle=fill;c.fill()}c.stroke()
  }
  function line(x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  c.strokeStyle='#cff6eecc';c.lineWidth=.078
  c.strokeRect(-29.8,-15.8,59.6,31.6)
  line(0,-16,0,16);circle(0,0,5,0,2*pi,'#15505c')
  c.lineWidth=.025;circle(0,0,4.74)
  c.save();c.scale(1/51,1/51)
  print(c,'IMPACT',0,-8,117,'#f6fff1','Impact',385);print(c,'U L T I M A T E   D I S C   L E A G U E',0,60,16,'#9de5de','Cond')
  c.restore()
  for(let s of [-1,1]){
    c.save();if(s===1)c.rotate(pi)
    let ink=s===1?'#ff7951':'#60c7ff'
    c.fillStyle=s===1?'#b541266b':'#004dd080';c.fillRect(-30,-15.8,3,31.6)
    c.strokeStyle=ink;c.lineWidth=.17;line(-27,-16,-27,16)
    c.strokeStyle='#edf8dedd';c.lineWidth=.09;circle(-30,0,arc,-pi/2,pi/2,'#00233722')
    c.strokeStyle='#edffff66';c.lineWidth=.035;c.setLineDash([.25,.26]);circle(-30,0,arc+.34,-pi/2,pi/2);c.setLineDash([])
    c.lineWidth=.1;c.strokeStyle=ink;circle(-30,0,5,-pi/2,pi/2,'#00193572')
    for(let i of [-1,1]){
     c.save();c.translate(-28.5,i*10);c.rotate(-pi/2);c.scale(.02,.02);print(c,'E N D   Z O N E',0,0,39,'#ffffffa5','Cond');c.restore()
     c.strokeStyle='#c5eceb91';c.lineWidth=.056
     for(let k=1;k<30;k++)line(-k,15.8*i,-k,(k%5?15.45:15.05)*i)
     for(let k=0;k<4;k++){
       let x=-11+k*.6;c.beginPath();c.moveTo(x,12*i);c.lineTo(x-.36,12.47*i);c.lineTo(x,12.94*i);c.stroke()
     }
     circle(-18,i*7.5,1.4);circle(-18,i*7.5,.16,0,2*pi,'#c4f5ea')
    }
    c.strokeStyle=ink;c.lineWidth=.08;line(-18,-.7,-18,.7);c.restore()
  }
  // Painted wear, rubber granules and faint stopping marks
  for(let i=0;i<1700;i++){
   c.strokeStyle='#10203311';c.lineWidth=.015+Math.random()*.04
   let x=Math.random()*60-30,z=Math.random()*32-16
   line(x,z,x+Math.random()*.44,z+Math.random()*.32-.16)
  }
  let a=c.getImageData(0,0,w,h)
  for(let i=0;i<a.data.length;i+=4){let noise=Math.random()*21-10;for(let j=0;j<3;j++)a.data[i+j]+=noise}
  c.putImageData(a,0,0)
 })
}
export function glow(){
 return canvas(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [r,a] of [[0,1],[.09,.83],[.27,.21],[.65,.052],[1,0]])g.addColorStop(r,'rgba(205,238,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
function fans(raised){
 return canvas(2048,128,(c,w,h)=>{
   for(let i=0;i<32;i++){
    c.save();c.translate(i*64+30,100)
    const r=Math.random,skin=['#eba77c','#955d46','#6d422f','#ddaa91'][i%4],cloth=['#d5d9e1','#fe6229','#0b61e7','#63d6e8','#7788a1','#f3b239','#ffeed5','#2850be','#ed5533','#38476c','#2c3345'][Math.floor(11*r())]
    function oval(x,y,a,b,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,pi*2);c.fill()}
    c.fillStyle='#203550';c.fillRect(-27,-42,54,70);oval(0,-43,27,12,'#283752')
    c.scale(.76+r()*.35,.72+r()*.29)
    oval(0,-27,23,33,cloth);c.lineWidth=9;c.lineCap='round'
    for(let s of [-1,1]){
      let y=raised||r()<.14?-78:-8
      c.strokeStyle=skin;c.beginPath();c.moveTo(15*s,-48);c.lineTo(26*s,y);c.stroke()
      oval(16*s,-43,10,13,cloth);oval(12*s,8,10,23,'#131c2c')
    }
    oval(0,-65,12,15,skin);oval(-1,-74,13,8,i%5?'#1b1720':'#b28a62')
    if(i%3===0){c.fillStyle='#fff9';c.fillRect(-18,-38,36,6)}
    c.restore()
   }
 })
}
export function dome(scene){
 scene.background=new T.Color('#0a1626');scene.fog=new T.FogExp2(0x294463,.012)
 let hemi=new T.HemisphereLight(0xe9f4ff,0x93aebc,1.45);scene.add(hemi)
 const key=new T.DirectionalLight(0xfff2db,2.07);key.position.set(11,27,15);scene.add(key)
 Object.assign(key.shadow.camera,{left:-36,right:36,top:34,bottom:-34,near:.5,far:80})
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.018
 let rim=new T.DirectionalLight(0x92d6ff,1.86);rim.position.set(-10,9,-14);scene.add(rim)
 // Floating-point lat-long light probe with a luminous ceiling and strip reflectors.
 const pixels=new Float32Array(128*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<128;x++){
   let lum=y>40&&y<47&&x%16<10?3:y>36?.27:.065
   pixels.set([lum*.68,lum*.84,lum,1],(y*128+x)*4)
 }
 let probe=new T.DataTexture(pixels,128,64,T.RGBAFormat,T.FloatType)
 probe.mapping=T.EquirectangularReflectionMapping;probe.needsUpdate=true;scene.environment=probe;scene.environmentIntensity=.4
 const unlit=(color,map=null)=>new T.MeshBasicMaterial({color,map,side:T.DoubleSide})
 const pbr=(color,metalness=.08,roughness=.58)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const steel=pbr(0x516178,.69,.28),coal=pbr(0x10192b),seat=pbr(0x24304b),cyan=unlit(0x72deff),lamp=unlit(0xffffff)
 const dummy=new T.Object3D(),batches=new Map()
 function box(m,x,y,z,w,h,d,ry=0,rx=0,rz=0){
   if(!batches.has(m))batches.set(m,[])
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix()
   batches.get(m).push(dummy.matrix.clone())
 }
 function plane(m,x,y,z,w,h,yaw=0,pitch=0){
   const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(pitch,yaw,0,'YXZ');scene.add(o);return o
 }
 const turf=canvas(256,256,c=>{
   let p=c.createImageData(256,256)
   for(let i=0;i<p.data.length;i+=4){p.data[i]=106+Math.random()*44;p.data[i+1]=108+Math.random()*40;p.data[i+2]=246;p.data[i+3]=255}
   c.putImageData(p,0,0)
 })
 turf.colorSpace=T.NoColorSpace;turf.wrapS=turf.wrapT=T.RepeatWrapping;turf.repeat.set(22,12)
 const field=plane(new T.MeshStandardMaterial({map:floorTexture(),normalMap:turf,normalScale:new T.Vector2(.36,.36),roughnessMap:turf,roughness:.97}),0,0,0,60,32,0,-pi/2)
 field.receiveShadow=true;box(coal,0,-.21,0,79,.39,48)
 const ad=canvas(2048,96,c=>{
   c.fillStyle='#081126';c.fillRect(0,0,2048,96)
   for(let i=0;i<4;i++){
     if(i===2){c.fillStyle='#fa5626';c.fillRect(i*512,0,512,96)}
     print(c,['///   IMPACT','V E C T O R    S P O R T','ULTIMATE DISC LEAGUE','N O R T H   /   0 7'][i],i*512+256,46,i===0?76:49,i===1?'#5effe0':'white',i===2?'Cond':'Impact',460)
   }
 });ad.wrapS=T.RepeatWrapping;ad.repeat.x=3
 const band=unlit(0xffffff,ad)
 const meshNet=canvas(128,128,c=>{
   c.strokeStyle='white';c.lineWidth=2
   for(let i=0;i<=128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.moveTo(0,i);c.lineTo(128,i);c.stroke()}
 })
 meshNet.wrapS=meshNet.wrapT=T.RepeatWrapping;meshNet.repeat.set(5,2)
 const wire=unlit(0xd9edfb,meshNet);wire.transparent=true;wire.opacity=.62
 for(let s of [-1,1]){
   let paint=pbr(s<0?0x0966fa:0xff4314,.32,.29),lit=unlit(s<0?0x3cbeff:0xff652d)
   box(paint,30*s,height,0,.21,.2,net*2+.25);box(lit,29.88*s,height,0,.04,.09,net*2)
   plane(wire,31.5*s,height/2,0,net*2,height,pi/2);plane(wire,30.75*s,height,0,1.5,net*2,0,pi/2)
   for(let d of [-1,1]){
     box(paint,30*s,height/2,net*d,.22,height,.22);box(lit,29.88*s,height/2,net*d,.045,height,.1)
     box(steel,31.5*s,height/2,net*d,.09,height,.09);box(paint,30.75*s,.07,net*d,1.64,.13,.14)
     box(paint,30.75*s,height,net*d,1.64,.13,.14)
     plane(wire,30.75*s,height/2,d*net,1.5,height)
   }
 }
 const crowdMaps=[fans(false),fans(true)],crowds=[],glowTex=glow(),bleachers=new T.Group();scene.add(bleachers)
 const scoreTex=canvas(1024,384),scoreMat=unlit(0xffffff,scoreTex)
 const go=canvas(1024,96,c=>{c.fillStyle='#132555';c.fillRect(0,0,1024,96);print(c,'CHAMPIONSHIP   /   DOME',512,46,67,'#90f8ff')})
 let glowMat=new T.SpriteMaterial({map:glowTex,transparent:true,opacity:.61,depthWrite:false,blending:T.AdditiveBlending})
 for(let k=0;k<4;k++){
   const yaw=k*pi/2,side=k%2,w=side?40:68,R=side?34:20,L=side?30:16
   const local=(x,y,d)=>[x*Math.cos(yaw)+d*Math.sin(yaw),y,-x*Math.sin(yaw)+d*Math.cos(yaw)]
   const block=(m,x,y,d,a,b,c,roll=0)=>box(m,...local(x,y,d),a,b,c,yaw,0,roll)
   const board=(m,x,y,d,a,b)=>plane(m,...local(x,y,d),a,b,yaw)
   // Soft spill from the perimeter luminaires across the suites.
   for(let x=-w/2+4;x<w/2;x+=9){
     let glow=new T.Sprite(glowMat)
     glow.position.set(...local(x,9.65,-R+1.3))
     glow.scale.set(8,6,1)
     scene.add(glow)
     block(lamp,x,9.55,-R-6.58,2.5,.17,.28)
   }
   const b=side?32:16
   block(coal,0,.52,-b-.18,side?34:61,1.15,.35)
   block(steel,0,1.13,-b-.18,side?34:61,.09,.38)
   board(band,0,.59,-b+.011,side?33:60,.86)
   block(cyan,0,.105,-b,side?34:60,.03,.05)
   for(let i=-w/2+1;i<w/2;i+=2)block(steel,i,.55,-b+.015,.045,1.1,.05)
   if(!side)for(let s of [-1,1]){
     block(seat,s*12,.46,-18.2,9,.27,.7);block(seat,s*12,.95,-18.55,9,1,.15)
     for(let j=0;j<10;j++)block(steel,s*12-4.4+j*.97,.53,-18.2,.06,.86,.66)
     block(steel,s*20,1.1,-18.4,.09,2.2,.09);block(coal,s*20,2.35,-18.4,.59,.47,.85)
   }
   block(coal,0,10,-R-16,w+33,24,.45)
   for(let level=0;level<2;level++){
     const y0=level?9.9:.52,z0=level?R+8:R
     for(let j=0;j<10;j++){
       let y=y0+j*.484,z=z0+j*.79
       block(seat,0,y,-z,w,.49,.88)
       const count=side?2:3
       for(let col=0;col<count;col++){
         let width=w/count-1.08,x=(col+.5-count/2)*w/count
         if(!level&&j<6&&col===1){
           block(coal,x,y+.31,-z,6,.42,1)
           for(let sign of [-1,1]){
             const half=(width-6)/2
             let geo=new T.PlaneGeometry(half,1.34),uv=geo.attributes.uv
             for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)*half/19+j*.126)
             crowds.push({geo,pos:local(x+sign*(3+half/2),y+.83,-z+.23),yaw,level})
           }
           continue
         }
         const geo=new T.PlaneGeometry(width,1.34)
         const uv=geo.attributes.uv,offset=Math.floor(Math.random()*32)/32
         for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)*width/19+offset)
         crowds.push({geo,pos:local(x,y+.83,-z+.23),yaw,level})
       }
     }
   }
   for(let t of crowdMaps)t.wrapS=T.RepeatWrapping
   const gateX=side?10:0
   block(coal,gateX,1.85,-R-.34,6.2,3.9,.6);block(cyan,gateX,3.7,-R+.01,5.8,.075,.08)
   for(let s of [-1,1])block(cyan,gateX+2.89*s,1.85,-R+.01,.06,3.72,.05)
   block(steel,0,6.25,-R-6.81,w+8,1.15,1.7)
   board(band,0,6.25,-R-5.94,w+7,.91)
   block(coal,0,8.31,-R-8.3,w+9,3.1,1.9)
   for(let i=-w/2;i<=w/2;i+=2.8){
     block(steel,i,8.17,-R-7.21,2.64,2.23,.09);block(seat,i,7.7,-R-7.12,2.64,.36,.14)
     block(unlitWindow(i),i,9,-R-7.14,2.37,.075,.09)
   }
   for(let h of [6.88,9.63,15.73])block(cyan,0,h,-R-(h>10?15:6.87),w+6,.06,.25)
   for(let x=-w/2+3;x<w/2;x+=7){
     block(steel,x,14,-R-15,.28,14,.48)
     block(steel,x,17,-R+1,.19,.24,26)
     for(let j=-2;j<=2;j++)for(let row=0;row<2;row++)block(lamp,x+j*.63,15+row*.47,-R+2,.53,.38,.32)
     let halo=new T.Sprite(glowMat);halo.scale.set(12,8,1);halo.position.set(...local(x,15.25,-R+2.4));scene.add(halo)
   }
   for(let h of [14.6,15.95])block(steel,0,h,-R+1.7,w+4,.15,.22)
   for(let i=-w/2;i<w/2;i+=1.6)block(steel,i,15.3,-R+1.7,.075,2.1,.09,(Math.round(i*10/16)%2?1:-1)*.87)
   board(scoreMat,0,13.5,4.56,9.1,3.47);board(unlit(0xffffff,go),0,15.72,4.58,9.1,.84)
 }
 function unlitWindow(i){return Math.sin(i*5)>.2?lamp:cyan}
 box(coal,0,13.85,0,9.08,4.9,9.08)
 for(let i of [-1,1])for(let j of [-1,1])box(steel,i*4,18,j*4,.11,6,.11)
 for(let i=-40;i<=40;i+=4){
   for(let h of [18.8,20.1])box(steel,i,h,0,.19,.21,69)
   for(let j=-31;j<=31;j+=2)box(steel,i,19.42,j,.08,2.45,.087,0,j%4===1?1:-1)
 }
 box(coal,0,20.5,0,112,.5,84)
 for(let i=-15;i<=15;i+=6)box(steel,0,18.72,i,90,.17,.34)
 const cube=new T.BoxGeometry()
 for(let [m,list] of batches){
   const batch=new T.InstancedMesh(cube,m,list.length)
   list.forEach((mat,i)=>batch.setMatrixAt(i,mat));scene.add(batch)
 }
 // Batch the different crowd rows by tier and reaction phase.
 const groups=[]
 for(let i=0;i<6;i++){
   const pos=[],uv=[],indices=[]
   for(let j=0;j<crowds.length;j++){
     const row=crowds[j];if(row.level!==Math.floor(i/3)||j%3!==i%3)continue
     row.geo.rotateY(row.yaw);row.geo.translate(...row.pos)
     let offset=pos.length/3;for(let id of row.geo.index.array)indices.push(id+offset)
     pos.push(...row.geo.attributes.position.array);uv.push(...row.geo.attributes.uv.array);row.geo.dispose()
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
   let m=unlit(i<3?0xb5bcd8:0x8997bf,crowdMaps[0]);m.alphaTest=.47
   let mesh=new T.Mesh(g,m);bleachers.add(mesh);groups.push(mesh)
 }
 let last='',roar=0
 return {key,field,update(g,t,quality){
   if(g.state==='score')roar=t+2
   groups.forEach((o,i)=>{
     o.visible=quality>0||i<3;o.position.y=(roar>t?.118:.023)*Math.sin(t*9+i*3.8)
     o.material.map=crowdMaps[+(roar>t||Math.sin(t*.75+i*2)>.975)]
   })
   ad.offset.x=t*.025
   const text=[g.q,time(g.clock),...g.score,g.carrier,g.cfg.home,g.cfg.away,g.state].join(' ')
   if(text===last)return
   last=text
   const c=scoreTex.image.getContext('2d');c.fillStyle='#070e21';c.fillRect(0,0,1024,384)
   for(let i of [0,1]){
     const team=teams[i?g.cfg.away:g.cfg.home],x=i?840:184
     c.fillStyle=team.color;c.fillRect(x-170,12,340,266)
     print(c,team.id,x,66,76);print(c,g.score[i],x,179,192,'white','Cond')
     if(g.carrier>=0&&+(g.carrier>=6)===i)print(c,'●',x+127,58,34,'#fff7ac')
   }
   print(c,g.q===5?'OT':'Q'+g.q,512,77,72,'#67edff');print(c,time(g.clock),512,178,106,'white','Cond')
   let e=g.log.at(-1);print(c,e?(e.name+'  /  '+e.kind+'  +'+e.points).toUpperCase():'ULTIMATE DISC LEAGUE',512,326,54,'#ebfaff')
   scoreTex.needsUpdate=true
 }}
}
