import * as T from '../vendor/three.core.min.js'
export function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d');draw?.(ctx,w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function crest(team,size=60){
 return '<svg width="'+size+'" height="'+size+'" viewBox="-6 -6 112 112" aria-hidden="true"><path d="'+team.path+'" fill="'+team.color+'" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="'+team.path+'" fill="'+team.accent+'" transform="translate(18 16) scale(.63)" /></svg>'
}
export function print(c,text,x,y,size,color='white',style='Impact',max=1e4){
 c.font=size+'px '+style+', sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=color;c.fillText(text,x,y,max)
}
export function kit(team,p,light){
 const primary=light?'#f3faff':team.color,ink=light?team.color:'#ffffff'
 const tex=canvas(1024,512,c=>{
   c.fillStyle=primary;c.fillRect(0,0,1024,512)
   for(let x=0;x<1024;x+=512){
     c.save();c.translate(x,0)
     for(let i=-9;i<25;i++){
       c.fillStyle=i%2?'#02142b13':'#ffffff0a'
       c.beginPath();c.moveTo(0,i*27);c.lineTo(256,112+i*27);c.lineTo(512,i*27);c.lineTo(512,i*27+15);c.lineTo(256,127+i*27);c.lineTo(0,i*27+15);c.fill()
     }
     for(let s of [-1,1]){
       c.save();c.translate(256,0);c.scale(s,1);c.fillStyle='#091a34'
       c.beginPath();c.moveTo(150,0);c.lineTo(263,0);c.lineTo(263,512);c.lineTo(178,512);c.lineTo(143,361);c.lineTo(217,184);c.fill()
       c.strokeStyle=team.accent;c.lineWidth=11;c.stroke();c.restore()
     }
     c.fillStyle=team.accent;c.fillRect(0,460,512,15)
     c.fillStyle='#08172d';c.fillRect(0,483,512,30)
     c.restore()
   }
   c.save();c.translate(223,57);c.scale(.64,.64);c.fillStyle=ink;c.fill(new Path2D(team.path));c.restore()
   print(c,team.name.toUpperCase(),256,167,80,ink,'Impact',320)
   print(c,p.number,256,305,208,ink,'Cond')
   print(c,p.name.toUpperCase(),768,106,57,ink,'Cond',280)
   print(c,p.number,768,268,295,ink,'Cond',300)
   for(let y=0;y<512;y+=4)for(let x=0;x<1024;x+=4){c.fillStyle='#07102522';c.fillRect(x+(y%8?1:0),y,1.4,1.8)}
   c.fillStyle='white';c.fillRect(0,0,16,16)
 })
 return tex
}
export function discModel(){
 let g=new T.Group()
 const tex=canvas(512,512,c=>{
   c.fillStyle='#ff5715';c.fillRect(0,0,512,512)
   for(let r of [239,218,140,130]){
     c.beginPath();c.arc(256,256,r,0,7);c.lineWidth=r===218?14:6;c.strokeStyle='#fffbea';c.stroke()
   }
   c.fillStyle='#171c31';c.fillRect(236,0,40,110);c.fillRect(236,402,40,112)
   print(c,'IMPACT',256,256,78,'#fff','Impact')
 })
 let face=new T.MeshStandardMaterial({map:tex,emissive:0xff661b,emissiveIntensity:.23})
 let body=new T.Mesh(new T.CylinderGeometry(.165,.179,.031,56),[new T.MeshStandardMaterial({color:0xff691a,emissive:0xfd4203,emissiveIntensity:.51}),face,face])
 g.add(body)
 let rim=new T.Mesh(new T.TorusGeometry(.174,.008,8,52),new T.MeshBasicMaterial({color:0xfff7cb}))
 rim.rotation.x=Math.PI/2;g.add(rim);return g
}
