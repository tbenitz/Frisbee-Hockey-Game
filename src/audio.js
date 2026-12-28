export class Sound {
 constructor(settings){this.cfg=settings;this.muted=false}
 start(){
  if(!window.AudioContext)return
  if(this.c)return this.c.resume()
  const c=this.c=new AudioContext()
  this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
  let a=this.noise.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
  const n=c.createBufferSource(),f=c.createBiquadFilter()
  n.buffer=this.noise;n.loop=true;f.type='bandpass';f.frequency.value=610
  this.amb=c.createGain();n.connect(f).connect(this.amb).connect(c.destination);n.start();this.set()
 }
 set(){if(this.amb)this.amb.gain.setTargetAtTime(this.muted?0:this.cfg.crowd*.12,this.c.currentTime,.3)}
 tone(hz,end,duration,volume,pan,noise=false,delay=0){
   if(this.muted||!this.c)return
   const c=this.c,t=c.currentTime+delay,g=c.createGain(),s=c.createStereoPanner()
   let o=noise?c.createBufferSource():c.createOscillator(),f=c.createBiquadFilter()
   if(noise){o.buffer=this.noise;f.type='bandpass'}else o.type=hz<200?'triangle':'sine'
   let a=noise?f.frequency:o.frequency
   a.setValueAtTime(hz,t);a.exponentialRampToValueAtTime(end,t+duration)
   s.pan.value=Math.max(-1,Math.min(1,pan));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.013)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   o.connect(f).connect(g).connect(s).connect(c.destination);o.start(t);o.stop(t+duration+.02)
 }
 event(e){
   const s=e.x/30,v=this.cfg.fx,c=this.cfg.crowd
   if(['score','save','intercept','spectacular'].includes(e.type))this.tone(660,1300,1.97,c*.65,0,true)
   if(e.type==='score'){
     for(let f of [148,221,296])this.tone(f,f*1.03,1.45,.17*v,0)
     if(!this.muted&&this.cfg.voice&&window.speechSynthesis){
       const u=new SpeechSynthesisUtterance(e.label.replace('+',', ' )+' points');u.volume=this.cfg.voice;u.rate=1.13;window.speechSynthesis.speak(u)
     }
   }else if(['throw','power','slide'].includes(e.type))this.tone(650,4200,e.type==='slide'?.52:.26,v*.47,s,true)
   else if(['whistle','final'].includes(e.type)){
     this.tone(1850,2180,.39,.136*v,0);this.tone(2050,2310,.33,.093*v,0,false,.07)
   }else{
     const step=e.type==='step',hit=e.type==='tackle'
     this.tone(hit?95:180,43,.21,v*(step?.073:hit?.5:.23),s)
     this.tone(1300,220,.14,v*(step?.08:.48),s,true)
   }
 }
}
