// Standard gamepad mapping. Button edges share the keyboard action pipeline.
export class Pad {
 constructor(){this.old=[];this.move=null;this.aim=null}
 poll(keys,press,paused){
   let pad=navigator.getGamepads?.()?.[0]
   if(!pad?.connected||pad.mapping!=='standard'){this.old=[];this.aim=this.move=null;return}
   let axis=i=>Math.abs(pad.axes[i])>.19?pad.axes[i]:0
   this.move=axis(0)||axis(1)?[axis(0),axis(1)]:null
   this.aim=axis(2)||axis(3)?[axis(2),axis(3)]:null
   const actions=['pass','check','jump','dive','switch','tech','sprint','shot','view','pause','dodge','keeper','map','replay']
   actions.forEach((a,i)=>{
     let down=pad.buttons[i]?.pressed||false
     if(down!==!!this.old[i]&&(!paused||i===9))press(keys[a],down)
     this.old[i]=down
   })
 }
}
