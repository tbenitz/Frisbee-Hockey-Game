import * as T from '../vendor/three.core.min.js'
import {kit} from './art.js?v=3'
import {clamp} from './league.js?v=3'
const models=[]
export async function loadBodies(){
 const bytes=await (await fetch(new URL('../models/athletes.bin',import.meta.url))).arrayBuffer()
 let data=new Uint8Array(bytes)[0]===31?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes
 let at=0
 for(let i=0;i<3;i++){
   const [n,m]=new Uint32Array(data,at,2),eyes=new Float32Array(data,at+8,3);at+=20
   const pos=new Int16Array(data,at,n*4);at+=n*8
   const idx=new Uint16Array(data,at,m);at+=m*2
   models.push({pos,idx,eyes})
 }
}
const {sin,cos,abs,PI}=Math
const tones=['#b87955','#78432f','#dfa47f','#c58358','#995239','#f5bf9e','#583023','#e5a883','#955537','#d18a63','#73442d','#c69372','#e9b280','#8e5034','#b06d46','#e1b196']
const hair=['#231611','#160f11','#311f16','#0e101a','#241612','#83502c','#151114','#573520']
const face=[0,1,2,2,1,0,1,0,0,2,1,2,0,1,1,0]
function skeleton(){
 const bones=[]
 function joint(parent,x,y,z){
   const b=new T.Bone();b.position.set(x,y,z);bones.push(b);parent?.add(b);return b
 }
 const root=joint(null,0,1,0),spine=joint(root,0,.095,0),head=joint(spine,0,.54,.03)
 for(const s of [-1,1]){
   const arm=joint(spine,.232*s,.425,0),elbow=joint(arm,.011*s,-.281,0)
   joint(elbow,0,-.285,0)
   const hip=joint(root,.109*s,0,0),knee=joint(hip,0,-.44,0)
   joint(knee,0,-.465,0)
 }
 return bones
}
export function makeAthlete(p,team,low=false){
 const look=p.look,style=face[look],body=models[style],skin=new T.Color(tones[look]),locks=new T.Color(hair[look%8])
 const primary=p.gk?'#eef6ff':team.color,trim=p.gk?team.color:team.accent,dark='#091a30',white='#eff5ff'
 const pos=[],idx=[],uv=[],rgb=[],joint=[],weights=[]
 function vertex(x,y,z,color,b,b2=0,w=0,u=.006,v=.99){
   pos.push(x,y,z);uv.push(u,v)
   let c=color.isColor?color:new T.Color(color)
   rgb.push(c.r,c.g,c.b);joint.push(b,b2,0,0);weights.push(1-w,w,0,0)
   return pos.length/3-1
 }
 const [ex,ey,ez]=body.eyes
 const fuzz=look%3===0||look===1
 const base=body.pos,hairVerts=[],map=[],grid=new Map()
 const headWidth=.98+(look%4)*.02
 for(let i=0;i<base.length;i+=4){
   let x=base[i]/16000,y=base[i+1]/16000,z=base[i+2]/16000,ao=base[i+3]/16000,arm=ao<0
   let b=x<0?3:9,b2=0,w=0,c=skin.clone().multiplyScalar(abs(ao))
   if(arm){
     if(y<1.07){b++;b2=b+1;w=clamp((.99-y)/.064,0,1)}
     else {b2=b+1;w=clamp((1.3-y)/.12,0,1)}
   }else if(y<1){
     b+=3;if(y>.708){let r=clamp((y-.708)*20,0,1)*.64;x=x*(1-r)+Math.sign(x)*.109*r;z*=1-r}b2=b+1;w=clamp((.624-y)/.12,0,1)
   }else{
     b=2;b2=1;w=clamp((1.68-y)/.14,0,1)
     x*=headWidth
     const dx=abs(x),h=y-ey,depth=z-ez
     if(depth>.001){
       const lip=h+.076-.003*(dx/.024)**2
       if(abs(lip)<.009&&dx<.026)c.lerp(new T.Color('#8d3e36'),.47)
       if(abs(lip)<.0016&&dx<.025)c.multiplyScalar(.25)
       const orbit=((dx-ex)/.023)**2+(h/.016)**2
       c.multiplyScalar(1-.53*Math.exp(-orbit))
       if(h<-.037&&h>-.043&&dx<.013&&dx>.004)c.multiplyScalar(.56)
     }
     if(fuzz&&h<-.059&&h>-.136&&z>.075&&(dx>.029||h<-.087||h>-.069))c.lerp(locks,.6)
     if(y<1.661)c.multiplyScalar(.72)
     if(y>1.68&&z<.149){
       const line=1.7+clamp((z+.012)*.86,0,.144)+.009*sin(x*60+look)
       if(y>line&&!(dx>.077&&h<.044)){
         const k=1.04+(look%4)*.022
         hairVerts[i/4]=[x*k,1.78+(y-1.78)*k,z+(z-.047)*(k-1)]
         c=locks.clone()
       }
     }
   }
   if(low){
     const size=y>1.56?37:39,key=b+'_'+Math.round(x*size)+'_'+Math.round(y*size)+'_'+Math.round(z*size)
     if(grid.has(key)){map.push(grid.get(key));continue}
     grid.set(key,pos.length/3)
   }
   map.push(vertex(x,y,z,c,b,b2,w))
 }
 const hmap=[]
 for(let i=0;i<body.idx.length;i+=3){
   const f=[body.idx[i],body.idx[i+1],body.idx[i+2]]
   let [a,b,c]=f.map(n=>map[n]);if(a!==b&&b!==c&&a!==c)idx.push(a,b,c)
   if(!low&&f.every(n=>hairVerts[n]))for(let n of f){
     if(hmap[n]==null){
       let [x,y,z]=hairVerts[n],v=.0025*sin(n*349)
       hmap[n]=vertex(x+v,y+v,z+v,locks.clone().multiplyScalar(1.5+.5*sin(n)),2)
     }
     idx.push(hmap[n])
   }
 }
 // Cross sections are ordered from hem to neckline, in bind coordinates.
 function loft(rows,b,color,n=low?10:24,cx=0,cz=0,shirt=false){
   const start=pos.length/3
   for(let j=0;j<rows.length;j++){
     let [y,rx,rz,col,ox=0,oz=0]=rows[j]
     for(let i=0;i<=n;i++){
       const a=i/n*2*PI-PI/2,ripple=shirt?.0036*sin(a*9+j*.66)*sin(a*5-j):0
       let z=cz+oz+(rz+ripple)*cos(a),x=cx+ox+(rx+ripple)*sin(a)
       let u=i/n,v=1-(1.61-y)/.55
       if(i>n/2&&shirt)u=1.5-u
       const neck=shirt&&j===rows.length-1?.045*Math.max(0,cos(a))**3:0
       let a1=vertex(x,y-neck,z,col||color,b,0,shirt?clamp((1.21-y)/.17,0,1):0,shirt?u:.006,shirt?v:.99)
       if(i&&j)idx.push(a1-n-2,a1-n-1,a1,a1-n-2,a1,a1-1)
     }
   }
 }
 loft([[.89,.173,.109],[.936,.209,.132],[1.02,.206,.144],[1.08,.189,.128],[1.114,.184,.121,trim]],0,dark,undefined,0,.016)
 loft([[1.064,.192,.13],[1.09,.199,.136],[1.117,.189,.128],[1.133,.196,.132],[1.15,.17,.121],[1.195,.176,.124],[1.25,.169,.12],[1.31,.188,.124],[1.393,.213,.139],[1.455,.229,.144],[1.5,.233,.138],[1.551,.243,.115],[1.582,.172,.094],[1.61,.092,.084]],1,'white',low?16:48,0,.022,true)
 loft([[1.569,.105,.09],[1.59,.11,.094],[1.611,.091,.082,trim],[1.615,.083,.076]],1,dark,24,0,.031)
 for(let s of [-1,1]){
   const b=s===-1?3:9,l=b+3,x=.109*s
   loft([[1.283,.059,.061],[1.303,.067,.064,trim],[1.319,.073,.07],[1.342,.074,.071,trim],[1.377,.078,.078],[1.455,.086,.093],[1.515,.092,.103,primary,-.009*s],[1.557,.076,.082,primary,-.023*s],[1.58,.001,.001,primary,-.042*s]],b,primary,undefined,.239*s)
   loft([[1.238,.056,.059],[1.25,.064,.062],[1.284,.072,.072],[1.32,.06,.061]],b,dark,undefined,s*.243)
   loft([[1.146,.041,.042],[1.151,.055,.055,trim],[1.165,.056,.058],[1.22,.062,.064],[1.245,.057,.059],[1.267,.025,.025]],b+1,dark,undefined,s*.243)
   loft([[.975,.035,.036],[.99,.038,.037,trim],[1.027,.04,.04]],b+1,dark,undefined,s*.243)
   loft([[.718,.063,.075,dark],[.716,.102,.12,primary],[.737,.104,.122,trim],[.749,.106,.124],[.83,.112,.13],[.94,.109,.13],[1,.092,.126]],l,dark,undefined,x,.01)
   loft([[.09,.046,.047],[.187,.043,.047],[.29,.058,.061],[.36,.071,.086],[.398,.072,.087,primary],[.411,.072,.087,white],[.436,.071,.085,trim],[.45,.066,.082],[.45,.048,.058]],l+1,dark,undefined,x,-.027)
   loft([[.014,.001,.001],[.018,.053,.133],[.027,.063,.152],[.045,.066,.155,trim],[.059,.065,.155],[.08,.062,.143,primary,0,-.008],[.103,.059,.116,white,0,-.032],[.141,.055,.072,primary,0,-.068],[.16,.041,.046,dark,0,-.075]],l+2,white,undefined,x,.076)
   if(!low){
     for(let j=0;j<4;j++)loft([[.092+j*.009,.038,.007],[.096+j*.009,.04,.008]],l+2,white,10,x,.157-j*.013)
     // Rounded cornea, iris and pupil.
     let eyeX=s*ex*headWidth
     const disc=(cx,cy,cz,rows)=>{
       let last=0
       for(let [rad,dz,col] of rows){
         for(let k=0;k<=20;k++){
           let a=k*PI/10,j=vertex(cx+rad*cos(a),cy+rad*sin(a),cz+dz,col,2)
           if(last&&k)idx.push(j-22,j-1,j,j-22,j,j-21)
         }
         last++
       }
     }
     disc(eyeX,ey-.001,ez,[[.018,.004,'#725246'],[.014,.012,'#a8907f'],[.008,.015,'#e3d8c8'],[.0064,.016,'#d8caba'],[.006,.0162,'#120e0b'],[.0048,.0168,look%3?'#63462e':'#445f75'],[.0032,.017,'#241916'],[.0028,.0172,'#04060a'],[0,.0174,'#04060a']])
     disc(eyeX-.002,ey+.001,ez,[[.0012,.0175,'#ecf5ff'],[0,.0178,'white']])
     for(let i=0;i<13;i++){
       let u=i/12,j=vertex(s*(.011+.046*u),ey+.013+.009*sin(u*2.8),ez+.032-.014*u*u,locks,2)
       vertex(s*(.011+.046*u),ey+.019+.01*sin(u*2.8),ez+.031-.014*u*u,locks,2)
       if(i)idx.push(j-2,j,j+1,j-2,j+1,j-1)
     }
   }
 }
 if(look%3!==2)loft([[1.809,.098,.123],[1.827,.1,.124],[1.833,.099,.123,trim],[1.841,.097,.122]],2,primary,32,0,.057)
 const geo=new T.BufferGeometry()
 for(const [name,array,count] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['skinWeight',weights,4]])geo.setAttribute(name,new T.Float32BufferAttribute(array,count))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));geo.setIndex(idx);geo.computeVertexNormals()
 const jersey=kit(team,p,p.gk)
 const material=new T.MeshStandardMaterial({map:jersey,roughness:.73,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(geo,material),bones=skeleton()
 mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones))
 mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 mesh.scale.set(1+.09*(p.strength-.7),.96+.083*(p.speed-.5),1)
 return {mesh,bones,dispose(){mesh.skeleton.dispose();geo.dispose();jersey.dispose();material.dispose()}}
}
