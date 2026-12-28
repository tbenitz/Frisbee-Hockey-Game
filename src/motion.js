import {Vector3} from '../vendor/three.core.min.js'
const sole=new Vector3()
import {clamp,len} from './league.js?v=3'
import {throws} from './disc.js?v=3'
const {sin,cos,PI}=Math
const smooth=x=>{let t=clamp(x,0,1);return t*t*(3-2*t)}
export function pose(model,p,carry,t,celebrate=0,dt=.016){
 const {mesh,bones:b}=model,run=clamp(len(p.vx,p.vz)/7,0,1)
 const cycle=p.phase,breath=sin(t*2.9+p.id),pulse=Math.abs(cos(cycle))
 let leap=smooth(p.y/.28),fall=smooth((p.stun||0)*3),dive=smooth((p.dive||0)*4)
 let check=smooth((p.check||0)*7),stretch=smooth((p.grab||0)*6)
 let control=carry?1:0,release=0,prep=0
 if(p.throwing>0){
   prep=smooth((throws[p.pose][5]+.29-p.throwing)/throws[p.pose][5])*smooth((p.throwing-.19)*10)
   release=smooth((.32-p.throwing)*10)*smooth(p.throwing*7)
 }
 let turn=p.pose===3?-1:1,over=p.pose===7,low=p.pose===5
 let angle=mesh.rotation.y
 let lean=clamp(Math.sin(p.face-angle)*2,-1,1)*run
 mesh.rotation.y=p.face
 mesh.position.set(p.x,p.y,p.z)
 const weight=1-Math.exp(-dt*24)
 function joint(i,x,y=0,z=0,instant=false){
   let a=b[i].rotation,k=instant?1:weight
   a.set(a.x+(x-a.x)*k,a.y+(y-a.y)*k,a.z+(z-a.z)*k,'YXZ')
 }
 let bounce=.049*run*pulse+.006*breath
 b[0].position.y=1.0+bounce-.049*run-.055*leap-.67*dive-.78*fall-.19*check+.13*celebrate*Math.max(0,breath)
 joint(0,dive*1.32-fall*1.14,.105*sin(cycle)*run,fall*.65+lean*.14)
 joint(1,.045+run*.26+check*.55+prep*(low?.52:.12)+(p.energy<.12?.21:0),-.24*sin(cycle)*run+turn*(prep*.78-release*.68),.08*run*cos(cycle)-.32*check+.13*prep)
 joint(2,-run*.18-.09+.065*breath-.3*dive,.13*run*sin(cycle)+.28*prep-.13*control,-.08*lean)
 for(let i=0;i<2;i++){
   const s=i?1:-1,a=3+i*6,l=a+3,step=s*sin(cycle),back=Math.max(0,-s*cos(cycle)),swing=Math.max(0,s*cos(cycle))
   const knee=.105+run*(.38+1.03*back)+leap*(s>0?.54:1.02)
   joint(l,-.056-run*(.9*step+.28)-.25*knee-leap*(s>0?.86:.06)+fall*.62-dive*.26,0,s*(.064+.039*run+.24*check))
   joint(l+1,knee+fall*.72+dive*.22)
   joint(l+2,run*(.65*back+.34*step)-.03-leap*.47)
   let shoulder=.17+step*run*.85,elbow=-.35-run*(.89+.24*step),out=.16+run*.08,twist=-s*.22
   if(carry||release||prep){
     if(!i){
       shoulder=-.13-.2*run+prep*(over?-2.27:low?.47:.94)-release*(over?1.86:1.28)
       elbow=-1.15-prep*(over?.42:.15)+release*.96
       out=.32+prep*.52+.2*release;twist=-.23+prep*(turn<0?1.4:-1.27)+release*.34
     }else{shoulder-=prep*.81;out+=prep*.56+release*.31}
   }
   if(stretch){
     let lift=clamp((p.catchY??2)-1,.05,1)
     shoulder-=stretch*(.97+lift);elbow+=stretch*.27;twist=-s*.18
   }
   shoulder+=check*.39-dive*1.77-fall*.45-celebrate*2.8
   out+=check*.18+fall*.65+celebrate*.47
   joint(a,shoulder,twist,s*out)
   joint(a+1,elbow*(1-dive)*(1-celebrate))
   joint(a+2,.07+release*.35-control*.17,control&&!i?-.12:0,s*.14)
 }
 mesh.updateMatrixWorld()
 // Correct the support leg against the floor using both ends of each outsole.
 if(!dive&&!fall&&!leap){
   let min=Infinity
   for(let i of [8,14])for(let z of [-.066,.214]){
     let y=sole.set(0,-.075,z).applyMatrix4(b[i].matrixWorld).y
     min=Math.min(min,y)
   }
   const float=.047*run**3*Math.abs(sin(cycle))
   mesh.position.y+=clamp(float-Math.min(min-p.y,.165),-.15,.094)+.085*celebrate*Math.max(0,breath)
   mesh.updateMatrixWorld()
 }
}
