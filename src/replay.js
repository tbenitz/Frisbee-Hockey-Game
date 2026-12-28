export class Tape {
 constructor(){this.frames=[];this.clips=[];this.pending=null;this.speed=.5;this.index=0;this.playing=false}
 capture(g){
   if((g.tick%4!==0&&g.state!=='score')||g.tick===this.lastTick)return
   this.lastTick=g.tick
   this.frames.push({players:g.players.map(p=>({...p,stats:null,action:null})),score:[...g.score],q:g.q,clock:g.clock,
     log:g.log.slice(-1),state:g.state,carrier:g.carrier,sel:g.sel,disc:g.disc?{...g.disc}:null,cfg:g.cfg})
   if(this.frames.length>180)this.frames.shift()
   if(this.pending&&--this.pending.left<=0)this.clip(this.pending.label)
 }
 clip(label){
   this.pending=null
   if(!this.frames.length)return
   this.clips.unshift({label,frames:this.frames.slice()});this.clips.length=Math.min(this.clips.length,16)
 }
 mark(e){
   if(e.type==='score')this.clip(e.label)
   else if(['intercept','save','power','spectacular','tackle'].includes(e.type))this.pending={label:({intercept:'Interception',save:'Keeper save',power:'Power throw',spectacular:'Diving or aerial catch',tackle:'Tackle'})[e.type],left:13}
 }
 start(i){this.active=i===-1?{label:'Last play',frames:this.frames.slice()}:this.clips[i];this.index=0;this.speed=.5;this.playing=true}
 get frame(){return this.active.frames[Math.floor(this.index)]}
 step(n){this.index=Math.max(0,Math.min(this.index+n,this.active.frames.length-1))}
 update(dt){if(this.playing)this.step(dt*30*this.speed);return this.index>=this.active.frames.length-1}
}
