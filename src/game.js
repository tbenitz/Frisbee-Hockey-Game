import {defaults,athlete,blank,addStats,clamp,unit,dist,len,side,teams} from './league.js?v=3'
import {throws,net,height,arc,end,integrate,launch} from './disc.js?v=3'
const ease=(n,m,s)=>n+clamp(m-n,-s,s)
const goal=t=>({x:30*side(t),z:0})
const homeX=[-1,-5,-5,-13,-13,-28.3],homeZ=[0,-9,9,-5,5,0]
const kinds=['Goal','Long range','End zone','Penalty']
const rating=s=>s.points+s.assists*1.5+s.saves*1.4+s.tackles*.7+s.interceptions*1.8+s.passes*.25-s.turnovers*.45
export class Match {
  constructor(options={},random=Math.random){
    this.cfg={...defaults,...options};this.random=random;this.score=[0,0];this.events=[];this.log=[]
    this.q=1;this.clock=this.cfg.seconds;this.elapsed=0;this.lastPass=null;this.sel=0;this.tick=0
    this.players=Array.from({length:12},(_,id)=>{
      const t=+(id>=6),i=id%6
      return {...athlete(t?this.cfg.away:this.cfg.home,i),id,t,i,gk:i===5,stats:blank(),phase:0}
    })
    this.reset(0)
  }
  get human(){return this.cfg.watch?null:this.players[this.sel]}
  get owner(){return this.players[this.carrier]}
  get focus(){return this.owner||this.disc}
  emit(type,p,label=''){this.events.push({type,id:p?.id,x:p?.x??0,z:p?.z??0,label})}
  reset(t){
    for(const p of this.players){
      Object.assign(p,{x:side(p.t)*homeX[p.i],z:homeZ[p.i],vx:0,vz:0,y:0,vy:0,face:side(p.t)*Math.PI/2,
        energy:1,wait:0,stun:0,check:0,dive:0,dodge:0,grab:0,throwing:0,action:null,cool:0,immune:0,think:.34,aim:0,jump:0,held:0})
    }
    this.penalty=false;this.lastPass=null;this.disc=null;this.carrier=t*6;this.sel=0
    this.owner.x=0;this.owner.immune=.65;this.players[(1-t)*6].x=side(t)*4.5
    this.state='ready';this.timer=1.35;this.next=t
  }
  advance(){
    if(this.state==='ready'){this.state='live';this.emit('whistle',this.owner)}
    else if(this.state==='score'){
      if(this.q===5)this.finish()
      else this.reset(this.next)
    }else if(this.state==='break'){
      this.q++;this.clock=this.q===5?0:this.cfg.seconds;this.reset((this.q+1)%2)
    }else if(this.state==='foul'){
      let p=this.owner
      for(const b of this.players){b.vx=b.vz=b.stun=b.dive=0;b.action=null;if(b.gk){b.x=-side(b.t)*28.4;b.z=0}else{b.x*=.33;b.z=homeZ[b.i]+(b.t?2:-2)}}
      p.x=side(p.t)*18;p.z=0;p.held=0;p.face=side(p.t)*Math.PI/2;this.penalty=4;this.state='live'
    }
  }
  finish(){this.state='final';this.emit('final',null)}
  result(){
    const players=this.players.map(p=>({name:p.name,number:p.number,t:p.t,stats:{...p.stats}}))
    const totals=[0,1].map(t=>players.filter(p=>p.t===t).reduce((a,p)=>addStats(a,p.stats),blank()))
    let best=players.reduce((a,b)=>rating(a.stats)>=rating(b.stats)?a:b)
    return {date:Date.now(),teams:[this.cfg.home,this.cfg.away],score:[...this.score],players,totals,best,events:[...this.log],watch:this.cfg.watch,quarters:this.q}
  }
  switch(keeper=false){
    if(!this.human)return
    if(keeper){this.sel=this.sel===5?0:5;return}
    let f=this.focus,d=this.disc
    this.sel=this.players.slice(0,5).filter(p=>p.id!==this.sel).sort((a,b)=>{
      let target=d?{x:d.x+d.vx*.24,z:d.z+d.vz*.24}:f
      return dist(a,target)-dist(b,target)
    })[0].id
  }
  target(p,aim){
    const u=unit(aim.x-p.x,aim.z-p.z)
    let best=null,s=.66
    for(const b of this.players){
      if(b===p||b.t!==p.t||b.stun)continue
      let v=unit(b.x-p.x,b.z-p.z),r=v.x*u.x+v.z*u.z-.008*dist(aim,b)
      if(r>s){best=b;s=r}
    }
    return best
  }
  prepare(p,k,aim,charge=0,receiver=null){
    if(this.owner!==p||p.action||p.stun||p.dive||this.state!=='live')return
    if(this.penalty)k=8
    p.action={kind:k,target:{...aim},charge,receiver:receiver?.id,time:throws[k][5]}
    p.pose=k;p.throwing=throws[k][5]+.29
  }
  skill(p){return !this.cfg.watch&&!p.t?.62:[.08,.29,.54,.78,.98][this.cfg.difficulty]}
  release(p){
    let a=p.action,b=this.players[a.receiver],target=a.target,k=a.kind
    if(b){
      let lead=Math.min(.78,dist(p,b)/throws[k][0])*(.68+.32*this.skill(p))
      target={x:b.x+b.vx*lead,z:b.z+b.vz*lead}
    }
    const d=this.disc=launch(p,target,k,a.charge,this.skill(p),this.random()*2-1)
    d.penalty=!!this.penalty;this.penalty=false
    if(d.shot)p.stats.shots++;else p.stats.attempts++
    p.face=Math.atan2(target.x-p.x,target.z-p.z);p.action=null;p.cool=.32
    this.carrier=-1;this.emit(k===8||a.charge>.7?'power':'throw',p)
  }
  action(p,key,dir){
    if(!p||this.state!=='live'||p.stun||p.dive||p.wait||this.penalty&&!p.gk)return
    let move=dir&&len(dir.x,dir.z)>.1?dir:unit(this.focus.x-p.x,this.focus.z-p.z)
    if(!len(move.x,move.z))move={x:Math.sin(p.face),z:Math.cos(p.face)}
    if(key==='jump'&&p.y<=.01){p.vy=4.25;p.grab=.42;p.wait=.25;p.energy-=.05}
    if(key==='dive'&&p!==this.owner&&!p.y){
      p.vx=move.x*9;p.vz=move.z*9;p.face=Math.atan2(move.x,move.z)
      p.dive=.79;p.grab=.55;p.wait=1.02;p.energy-=.12;this.emit('slide',p)
    }
    if(key==='dodge'&&!p.y&&p.energy>.15){
      p.vx=move.x*10.6;p.vz=move.z*10.6;p.dodge=.19;p.wait=.67;p.energy-=.16
    }
    if(key==='check'&&p!==this.owner&&!p.y&&p.energy>.08){
      p.check=.27;p.wait=.74;p.energy-=.09;p.vx=move.x*8;p.vz=move.z*8;p.face=Math.atan2(move.x,move.z)
    }
  }
  scoreFor(p,kind){
    const points=this.cfg.points[kind]
    p.stats.points+=points;if(kind!==2)p.stats.goals++
    this.score[p.t]+=points
    const a=this.players[this.lastPass]
    if(a&&a!==p&&a.t===p.t&&this.elapsed-this.passTime<7)a.stats.assists++
    this.log.push({team:p.t,name:p.name,q:this.q,time:this.clock,kind:kinds[kind],points})
    this.next=1-p.t;this.state='score';this.timer=2.3;this.emit('score',p,kinds[kind]+' +'+points)
  }
  take(p,loose=false){
    const d=this.disc,from=this.players[d?.shooter]
    this.carrier=p.id;this.disc=null;p.held=0;p.immune=.39;p.think=.14;p.grab=.31;p.catchY=d?.y||1
    if(!p.t)this.sel=p.id
    this.lastPass=null
    if(!d||!from)return
    if(!loose){
      p.stats.catches++
      if(p.t===from.t&&p!==from&&!d.shot&&!d.dropped){
        from.stats.passes++;from.stats.longest=Math.max(from.stats.longest,dist(d.origin,p))
        this.lastPass=from.id;this.passTime=this.elapsed
      }
      if(p.t!==from.t&&!d.dropped&&!d.blocked){
        from.stats.turnovers++
        if(!d.shot&&!d.ground)p.stats.interceptions++
      }
      this.emit(p.t!==from.t&&!d.shot&&!d.ground&&!d.dropped?'intercept':p.dive||p.y>.3?'spectacular':'catch',p)
    }
  }
  collision(a,b){
    const r=dist(a,b);if(r>.86)return
    let u=unit(b.x-a.x,b.z-a.z);if(!r)u={x:1,z:0}
    const impact=(a.vx-b.vx)*u.x+(a.vz-b.vz)*u.z
    if(r<.65){
      let h=(.65-r)*.5
      a.x-=u.x*h;b.x+=u.x*h;a.z-=u.z*h;b.z+=u.z*h
      const j=Math.max(0,impact)*.48
      a.vx-=u.x*j;a.vz-=u.z*j;b.vx+=u.x*j;b.vz+=u.z*j
    }
    if(a.t===b.t||!a.check&&!b.check||this.penalty)return
    let def=a.check?a:b,v=def===a?b:a
    if(v.immune||v.dodge||v.y>.4)return
    if(this.owner!==v){
      if(v.cool>.06&&impact>3&&this.disc?.shooter===v.id){
        this.state='foul';this.timer=1.55;this.take(v,true);this.emit('whistle',def,'Late hit · penalty throw')
      }
      def.check=0;return
    }
    def.check=0
    const power=impact*.074+def.strength-v.strength+def.defense*.31+.19*this.skill(def)
    if(power<.27)return
    v.action=null;v.throwing=0;v.stun=power>.75?.86:.38;v.cool=.49
    let n=unit(v.x-def.x,v.z-def.z)
    v.vx=n.x*5;v.vz=n.z*5;v.stats.turnovers++;def.stats.tackles++
    this.carrier=-1;this.disc={x:v.x,z:v.z,y:1.06,vx:3*n.x,vz:3*n.z,vy:2.1,age:0,spin:14,tilt:.4,rotation:0,shooter:v.id,dropped:true}
    this.emit('tackle',def)
  }
  flight(dt){
    const d=this.disc,p=this.players[d.shooter]
    if(integrate(d,dt,this.cfg.wind))this.emit('impact',d)
    const x=Math.abs(d.x),z=Math.abs(d.z),front=side(p.t)*d.x>0
    const post=x>=29.84&&((Math.abs(z-net)<.18&&d.y<height+.15)||(z<net&&Math.abs(d.y-height)<.14))
    if(x>=30&&front&&!post&&z<net-.13&&d.y<height-.11&&!d.dropped&&!d.blocked){
      if(d.shot)p.stats.onTarget++
      this.scoreFor(p,d.penalty?3:dist(d.origin,goal(p.t))>=arc?1:0);return
    }
    if((x>30||z>16)&&d.y>3.65){
      let b=this.players.filter(b=>b.t!==p.t).sort((a,b)=>dist(a,d)-dist(b,d))[0]
      b.x=clamp(d.x,-28,28);b.z=clamp(d.z,-15,15);if(!d.dropped&&!d.blocked)p.stats.turnovers++
      this.take(b,true);this.emit('whistle',b,'Out of bounds');return
    }
    if(post||x>30||z>16){
      if(post||x>30){d.x=Math.sign(d.x)*(post?29.79:29.99);d.vx*=-.73}
      if(z>16){d.z=Math.sign(d.z)*15.99;d.vz*=-.76}
      d.tilt*=-1;d.bank=true;this.emit('impact',d)
    }
    if(d.age<.085)return
    const contenders=[]
    for(const b of this.players){
      if(b.cool||b.stun||b.dive&&b.dive<.25||b===p&&d.age<.45)continue
      let reach=.46+b.catching*.23+(b.gk?.28+.17*this.skill(b):0)+(b.dive?.71:b.grab?.37:0)
      if(d.y>b.y+(b.dive?1.38:b.grab||b.gk?2.32:1.93)||dist(d,b)>reach||b.y>d.y+.12)continue
      contenders.push(b)
    }
    if(!contenders.length)return
    const b=contenders.sort((a,b)=>dist(a,d)-dist(b,d)+(b.catching-a.catching)*.32)[0]
    let speed=len(d.vx,d.vz),enemy=b.t!==p.t
    const save=b.gk&&enemy&&d.shot&&!d.blocked&&!d.bank&&front&&!d.ground
    const odds=.78+.25*b.catching+(b.grab?.21:0)-(enemy?.27-.21*this.skill(b):0)-Math.max(0,speed-21)*.015-(contenders.length-1)*.07
    if(save){p.stats.onTarget++;b.stats.saves++;this.emit('save',b);d.blocked=true}
    if(speed<5||this.random()<(save?.31+.38*b.keeping:odds))this.take(b)
    else{
      d.vx*=-.41;d.vz=d.vz*.47+(this.random()-.5)*9;d.vy=1.7;d.tilt*=-1;b.cool=.27;b.grab=.22
      this.emit('impact',b)
    }
  }
  tactic(p,rank){
    const s=side(p.t),f=this.focus,own=this.owner,d=this.disc,skill=this.skill(p)
    const off=(own||this.players[d.shooter]).t===p.t,late=this.clock<50&&this.score[p.t]<this.score[1-p.t]
    const press=late?1:this.cfg.formation===1?.8:this.cfg.formation===2?-.8:0
    const enemy=this.players.slice((1-p.t)*6,(1-p.t)*6+6)
    const run=(x,z,sprint=false)=>{
      const dx=clamp(x,-29,29)-p.x,dz=clamp(z,-15,15)-p.z,r=len(dx,dz)
      return {x:dx/Math.max(r,1.25),z:dz/Math.max(r,1.25),sprint}
    }
    if(p===own){
      let goalDist=30-s*p.x
      const near=enemy.reduce((v,b)=>dist(b,p)<dist(v,p)?b:v)
      let lane=p.i===0?0:Math.sign(homeZ[p.i])*3.9
      if(p.think<=0&&!p.action&&!p.dive){
        p.think=.11+.32*(1-skill)
        if(this.penalty||!p.gk&&goalDist<17.7&&goalDist>3.5&&Math.abs(p.z)<10&&
          (goalDist<10||this.random()<.34+skill*.24||dist(near,p)<2.4)){
          let aim=-Math.sign(enemy[5].z||this.random()-.5)*(2.25+this.random()*.68)+(this.random()-.5)*(1-skill)*4
          this.prepare(p,8,{x:30*s,z:aim},.55)
        }else if(p.gk||dist(p,near)<2.15||p.held>2.3){
          let best=null,quality=-Infinity
          for(const b of this.players){
            if(b.t!==p.t||b===p||b.gk||b.stun||dist(p,b)>26)continue
            let u=unit(b.x-p.x,b.z-p.z),r=dist(b,p)
            let open=Math.min(...enemy.map(a=>dist(a,b)))
            let block=enemy.some(a=>{let m=(a.x-p.x)*u.x+(a.z-p.z)*u.z;return m>0&&m<r&&Math.abs((a.x-p.x)*u.z-(a.z-p.z)*u.x)<1})
            let val=(b.x-p.x)*s+.75*open-r*.21-(block?7*skill:0)+this.random()*(1-skill)*6
            if(val>quality){best=b;quality=val}
          }
          if(best&&(p.gk||quality>0||dist(near,p)<1.85))this.prepare(p,dist(p,best)>15?1:0,best,.3,best)
        }
      }
      if(p.gk||this.penalty)return run(p.x,p.z)
      return run(29*s,goalDist<5?p.z:lane+(dist(near,p)<5?(near.z>p.z?-4:4):0),true)
    }
    if(p.gk){
      let x=-s*28.25,z=clamp(f.z*.55,-3.3,3.3)
      if(d&&d.vx*s<0&&d.age>.21-.15*skill){
        const eta=(x-d.x)/d.vx
        if(eta>0&&eta<1){
          z=clamp(d.z+d.vz*eta,-3.55,3.55)
          if(eta<.19&&Math.abs(z-p.z)>1.1&&d.y<1.8)this.action(p,'dive',{x:0,z:Math.sign(z-p.z)})
          if(eta<.26&&d.y>2.11)this.action(p,'jump')
        }
      }
      if(d&&dist(p,d)<4.7&&len(d.vx,d.vz)<11)return run(d.x,d.z,true)
      return run(x,z,true)
    }
    if(d&&rank===0){
      let lead=clamp(dist(p,d)/24,.02,.45)*(.65+.4*skill)
      if(d.y>1.9&&dist(d,p)<3.1)this.action(p,'jump')
      return run(d.x+d.vx*lead,d.z+d.vz*lead,true)
    }
    if(off){
      let lead=p.i<3?8+press*2:-7+press*3
      let z=(homeZ[p.i]||Math.sin(this.elapsed)*3)*(this.cfg.formation===2?.77:1.17)
      if(Math.abs(z-f.z)<3)z+=f.z>0?-5:5
      return run(s*clamp(s*f.x+lead+Math.sin(p.id+this.elapsed*1.7)*2,-20,25),z,rank<3)
    }
    if(rank===0&&own){
      let u=unit(f.x-p.x,f.z-p.z)
      if(dist(p,f)<1.95&&p.think<=0){
        if(this.random()<.31+.67*skill)this.action(p,'check',u)
        p.think=.49-.31*skill
      }
      return run(f.x+f.vx*skill*.16,f.z+f.vz*skill*.16,true)
    }
    let mark=enemy[p.i],base=clamp(s*f.x-(p.i>2?10:3)+press*3,-25,15)
    return run(s*(base*.62+clamp(mark.x*s-2,-26,20)*.38),homeZ[p.i]*.47+mark.z*.31+f.z*.21,late||s*f.x<-10)
  }
  step(dt,input={}){
    if(this.state==='final')return
    if(this.state!=='live'){
      this.timer-=dt;if(this.timer<=0)this.advance();return
    }
    this.tick++;this.elapsed+=dt;this.clock+=this.q===5?dt:-dt
    if(this.q<5&&this.clock<=0){
      this.clock=0;this.emit('whistle',null)
      if(this.q===4&&(!this.cfg.overtime||this.score[0]!==this.score[1]))this.finish()
      else {this.state='break';this.timer=2.2}
      return
    }
    if(this.penalty){
      this.penalty-=dt
      if(this.penalty<.3&&!this.owner.action)this.prepare(this.owner,8,goal(this.owner.t),.3)
    }
    const ranks=[0,1].map(t=>this.players.slice(t*6,t*6+5).sort((a,b)=>dist(a,this.focus)-dist(b,this.focus)))
    for(const p of this.players){
      for(const key of ['wait','check','dive','stun','dodge','grab','cool','immune','think','throwing'])p[key]=Math.max(0,p[key]-dt)
      let px=p.x,pz=p.z;if(p===this.owner){p.held+=dt;p.stats.possession+=dt}
      let m=p===this.human?input:this.tactic(p,ranks[p.t].indexOf(p))
      if(this.penalty&&!p.gk)m={}
      let fast=m.sprint&&p.energy>.04
      let speed=(4.15+p.speed*1.52)*(fast?1.44:1)*(p.action?.77:1)
      let a=dt*(17+12*p.accel+7*p.agility)
      if(p.dive||p.stun){
        let f=Math.exp(-dt*(p.stun?5:p.dive<.38?9:2))
        p.vx*=f;p.vz*=f
      }else if(!p.check&&!p.dodge){
        p.vx=ease(p.vx,(m.x||0)*speed,a);p.vz=ease(p.vz,(m.z||0)*speed,a)
      }
      let r=len(p.vx,p.vz)
      p.energy=clamp(p.energy+dt*(fast&&r>5.6?-.17/p.stamina:.138),0,1)
      p.x=clamp(p.x+p.vx*dt,-29.55,29.55);p.z=clamp(p.z+p.vz*dt,-15.57,15.57)
      p.stats.distance+=len(p.x-px,p.z-pz);p.phase+=dt*r*(r>5.6?1.95:2.35)
      p.y=Math.max(0,p.y+p.vy*dt);p.vy=p.y?p.vy-12*dt:0
      let aim=p.action?.target||(p.gk&&p!==this.owner?this.focus:null)
      let angle=aim?Math.atan2(aim.x-p.x,aim.z-p.z):r>.36?Math.atan2(p.vx,p.vz):p.face
      let limit=dt*(12+5*p.agility);p.face+=clamp(Math.atan2(Math.sin(angle-p.face),Math.cos(angle-p.face)),-limit,limit)
      if(p.action&&(p.action.time-=dt)<=0)this.release(p)
    }
    for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)this.collision(this.players[i],this.players[j])
    if(this.state!=='live')return
    if(this.disc)this.flight(dt)
    else if(this.owner.x*side(this.owner.t)>=end&&!this.owner.stun)this.scoreFor(this.owner,2)
  }
}
