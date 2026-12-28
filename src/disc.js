// SI units. Flight is integrated at 120 Hz, independently from rendering.
import {clamp,len,unit} from './league.js?v=3'
export const net=3.65, height=2.75, arc=15, end=27
// speed, climb, roll, rpm/10, error, windup
export const throws=[
  [19,.85,0,54,.023,.075],[29,1.2,0,78,.04,.18],[23,1,.4,80,.023,.14],
  [23,1,-.4,-80,.023,.16],[16,5.9,.02,51,.035,.17],[24,-4,0,70,.03,.125],
  [24,.55,0,68,.005,.26],[26,2.9,-.18,-43,.04,.205],[33,.45,0,92,.045,.155]
]
export function launch(p,target,k,charge,skill,noise) {
  let [speed,vy,tilt,spin,error]=throws[k], shot=k===8
  let dist=len(target.x-p.x,target.z-p.z)
  speed*=(.94+.11*p.power)*(.96+.33*charge)
  let a=Math.atan2(target.z-p.z,target.x-p.x)+error*noise*(2.6-1.6*skill-(shot?p.shooting:p.passing))
  if(k===4)vy=clamp(dist*.205,3.3,6.7)
  if(k===7)vy=clamp((dist-12)*.17,-1.3,4)
  if(shot)vy=clamp(.28+(dist-12)*.049+noise*.6,.05,2)
  let y=k===5?.55:k===7?2.12:1.31
  return {x:p.x+.48*Math.cos(a),z:p.z+.48*Math.sin(a),y:y+p.y,vx:speed*Math.cos(a),vz:speed*Math.sin(a),vy,
    spin,tilt,rotation:0,age:0,kind:k,shooter:p.id,origin:{x:p.x,z:p.z},ground:false,bank:false,shot,blocked:false}
}
export function integrate(d,dt,wind) {
  const speed=len(d.vx,d.vz),u=unit(d.vx,d.vz),air=len(d.vx,d.vz-wind)
  const drag=.0095*air, lift=Math.min(9.6,air*air*(d.kind===4?.024:d.kind===7?.011:.023))*Math.min(1,Math.abs(d.spin)/39)
  const turn=lift*Math.sin(d.tilt)*2.7
  d.vx+=(-drag*d.vx-turn*u.z)*dt;d.vz+=(-drag*(d.vz-wind)+turn*u.x)*dt
  d.vy+=(lift*Math.cos(d.tilt)-9.81-d.vy*.51)*dt
  d.age+=dt;d.tilt*=1-.24*dt;d.spin*=1-.35*dt;d.rotation+=d.spin*dt
  d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt
  if(d.y<.055){
    d.y=.055;d.ground=true
    if(d.vy<-.8){
      d.vy= -d.vy*(d.kind===5?.72:.39); d.vx*=.8;d.vz*=.8
      return 'skip'
    }
    d.vy=0;const f=clamp(1-dt*(.95+3/(speed+.01)),0,1)
    d.vx*=f;d.vz*=f;d.spin*=1-3*dt
  }
}
