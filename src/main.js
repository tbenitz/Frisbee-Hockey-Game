import {teams,defaults,techniques,levels,difficulty,cameras,roles,time,unit,len,clamp,dist,side} from './league.js?v=3'
import {Pad} from './pad.js?v=3'
const pad=new Pad()
import {Match} from './game.js?v=3'
import {Tape} from './replay.js?v=3'
import {Sound} from './audio.js?v=3'
import {createView} from './view.js?v=3'
import {crest} from './art.js?v=3'
import {prefs,save,history,stats,table,aggregate,comparison} from './records.js?v=3'

const $=id=>document.getElementById(id)
const paths={
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',
 full:'M9 4H4V9M15 4H20V9M20 15V20H15M9 20H4V15',
 settings:'M3 7H9M13 7H21M3 17H13M17 17H21M9 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 close:'M6 6L18 18M6 18L18 6',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',
 controls:'M2 5H22V19H2ZM6 10H6.1M10 10H10.1M14 10H14.1M18 10H18.1M7 15H17',
 athletes:'M5 21V18A5 5 0 0 1 10 13H14A5 5 0 0 1 19 18V21M8 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 records:'M6 3H18V8Q18 15 12 15Q6 15 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17',
 location:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const button=(id,label,cls='secondary',alt='')=>'<button class="'+cls+'" data-act="'+id+'" '+(alt?'aria-label="'+alt+'"':'')+'>'+label+'</button>'
const opt=(label,input)=>'<label class="option">'+label+input+'</label>'
const baseKeys={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',pass:'Mouse0',shot:'Mouse2',jump:'Space',check:'KeyE',switch:'KeyQ',keeper:'KeyG',dive:'KeyF',dodge:'KeyC',tech:'KeyR',view:'KeyV',manual:'AltLeft',pause:'Escape',map:'KeyM',replay:'KeyH'}
const labels=['Forward','Back','Left','Right','Sprint','Pass / hold to charge','Goal shot','Jump / catch','Shoulder check','Switch defender','Control keeper','Dive','Dodge','Throw type','Camera','Manual aim','Pause','Tactical map','Last play']
const friendly=code=>code.replace(/^Key/,'').replace('Mouse0','Left click').replace('Mouse2','Right click').replace('Mouse1','Middle click').replace('Left','Left ').replace('ShiftLeft ','Shift').replace('AltLeft ','Alt')
let cfg={...defaults},keys={...baseKeys},view,g,tape,mode='menu',popup='',back='',remap,results=[],result,saveStatus='',muted=false
let angle=0,radius=11,tilt=.39,cam=0,showcase=0,animation=1,zoom=false,tech=0,intro=0,autoReplay=false,prior,skipScore=false
let mx=.44,my=0,charge=-1,receiver,cursor,current=0,held={},moved=false,drag=false,toastTimeout,recordIndex=-1
const audio=new Sound(cfg)
function toast(msg,delay=1850){
 $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,delay)
}
const persist=()=>prefs({cfg,keys,muted}).catch(()=>toast('Preferences unavailable in this browser'))
function home(){
 mode='menu';audio.amb?.gain.setTargetAtTime(0,audio.c.currentTime,.4);g=new Match(cfg);view?.lineup(g);tape=new Tape();charge=-1;held={};intro=0;result=null;tech=0;angle=0
 menu();closePanel()
}
function menu(){
 $('matchup').innerHTML=['home','away'].map((k,i)=>{
   let team=teams[cfg[k]]
   return '<div class="team" style="--team:'+team.color+'"><small>'+(i?'AWAY':cfg.watch?'HOME':'HOME · YOU')+'</small><div class="row">'+button(k+'-prev',icon('left'),'','Previous '+k+' team')+crest(team)+button(k+'-next',icon('right'),'','Next '+k+' team')+'</div><strong>'+team.city+' '+team.name+'</strong></div>'
 }).join('')+'<div class="vs">VS</div>'
 if(view){$('play').disabled=false;$('play').innerHTML='<span>'+(cfg.watch?'Watch exhibition':'Play exhibition')+'</span><b>→</b>'}
 $('sound').innerHTML=icon(muted?'mute':'sound');$('full').innerHTML=icon('full')
 $('setup').innerHTML=icon('settings')+'Match setup'
 $('links').innerHTML=button('studio',icon('athletes')+'Athletes','')+button('controls',icon('controls')+'Controls','')+button('history',icon('records')+'Records','')
 $('venue').innerHTML=icon('location')+'Championship Dome'
}
function screen(){
 $('landing').hidden=mode!=='menu';$('hud').hidden=!['play','replay'].includes(mode)
 $('studio').hidden=mode!=='show';$('transport').hidden=mode!=='replay'
 $('field').style.cursor=mode==='play'?'crosshair':'default'
}
function panel(title,body,tabs=[],active='',foot=''){
 $('overlay').hidden=false
 $('panel').innerHTML='<div class="heading"><h2>'+title+'</h2>'+button('back',icon('close'),'icon','Close')+'</div>'+
 (tabs.length?'<div class="tabs">'+tabs.map(([v,n])=>button(v,n,v===active?'active':'')).join('')+'</div>':'')+body+foot
 screen()
}
function closePanel(){
 remap=popup=back='';$('overlay').hidden=true;screen()
}
function select(label,k,choices,val=cfg[k]){
 return opt(label,'<select data-option="'+k+'">'+choices.map((x,i)=>{
   let [v,name]=Array.isArray(x)?x:[i,x];return '<option value="'+v+'" '+(v===val?'selected':'')+'>'+name+'</option>'
 }).join('')+'</select>')
}
function settings(tab){
 popup=tab;let paused=mode==='play',tabs=[['match','Match'],['rules','Scoring'],['video','Display'],['audio','Sound'],['controls','Controls']]
 if(paused)tabs=tabs.slice(2)
 let body=''
 if(tab==='match'){
   body=select('Mode','watch',[[false,'Player vs AI'],[true,'AI vs AI']])+select('Quarter length','seconds',[15,30,60,120,180,300,480,600].map(v=>[v,time(v)]))+
     select('Difficulty','difficulty',difficulty)+select('Formation','formation',['Balanced','High press','Compact'])+select('Sudden death','overtime',[[true,'On'],[false,'Off']])+
     select('Airflow','wind',[[0,'Still'],[-4,'Left crosswind'],[4,'Right crosswind']])+opt('Venue','Championship Dome · Indoor')
 }else if(tab==='rules'){
   body=['Goal','Beyond 15 m arc','End-zone carry','Penalty throw'].map((k,i)=>select(k,'pts'+i,[1,2,3,4,5,6,7,8,9].map(v=>[v,v+' pts']),cfg.points[i])).join('')+
   '<p>Attack the goal on the right in Broadcast. Run over the colored end line or shoot between the posts. A late check on a thrower awards a penalty. The boards rebound low throws. Above 3.65 m, a disc over the boards goes to the opposing side.</p>'
 }else if(tab==='video'){
   body=select('View','camera',cameras)+select('Graphics','quality',levels)+select('Tactical map','map',[[true,'On'],[false,'Off']])+opt('Renderer',view?.api||'Loading')+
    '<p>Balanced uses adaptive resolution and contact shadows. High adds a directional shadow map. Photography locks the resolution for close-ups.</p>'+button('fullscreen','Fullscreen')
 }else if(tab==='audio'){
   body=['fx','crowd','voice'].map((k,i)=>opt(['Match effects','Crowd','Score calls'][i],'<input type="range" min="0" max="1" step=".05" data-option="'+k+'" value="'+cfg[k]+'">')).join('')+button('mute',muted?'Enable audio':'Mute audio')
 }else {
   body='<div class="cols">'+Object.keys(keys).map((k,i)=>opt(labels[i],button('key-'+k,remap===k?'Press key':friendly(keys[k]),'bind'))).join('')+'</div>'+
   '<p>Point at a teammate to lead a pass. Hold Alt to aim freely. Aim toward either post for a shot. In Free view, scroll to zoom and Ctrl-drag to orbit. Select a binding to remap it.</p><p>Gamepad · Left stick moves, right stick aims. A passes, B checks, X jumps and Y dives. LT sprints, RT shoots, LB switches and RB selects throws.</p>'+button('resetkeys','Reset bindings')
 }
 panel(paused?'Options':'Match setup',body,tabs,tab,'<div class="btns"><span class="caption">IMPACT / UDL</span>'+button('back','Done','primary')+'</div>')
}
function studio(){
 mode='show';screen()
 let p=g.players[showcase],team=teams[p.t?cfg.away:cfg.home]
 $('studio').innerHTML='<div><div class="caption">Athlete showcase / '+team.name+'</div><h2>'+p.name+' #'+p.number+'</h2><p>'+roles[p.i]+'</p><div class="row">'+button('prev',icon('left'),'icon','Previous athlete')+button('next',icon('right'),'icon','Next athlete')+button('zoom',zoom?'Full body':'Close-up')+'</div><div class="row">'+['Idle','Run','Catch','Throw'].map((n,i)=>button('pose-'+i,n,animation===i?'primary':'secondary')).join('')+'</div><div class="row">'+button('front','Front')+button('side','Side')+button('turn','Turn')+'</div><p>Drag the athlete to rotate.</p>'+button('home','Back','secondary')+'</div>'
}
function pause(){
 if(mode!=='play')return
 popup='pause';back='';held={};charge=-1
 let body=scoreline(g.result())+comparison(g.result()).split('</tr>').slice(0,6).join('</tr>')+'</tr></tbody></table></div>'
 panel('Paused',body+'<div class="btns">'+button('resume','Resume','primary')+button('video','Options')+(tape.frames.length?button('instant','Replay'):'')+button('quit','End match')+'</div>')
}
function scoreline(r){
 let ts=r.teams.map(i=>teams[i])
 return '<div class="scoreline"><span>'+ts[0].name+'</span><b>'+r.score.join(' – ')+'</b><span>'+ts[1].name+'</span></div>'
}
function finalPanel(tab='summary',r=result){
 popup=tab
 const archive=r!==result
 let tabs=[['summary','Teams'],['roster','Players'],['scoring','Scoring']]
 if(!archive)tabs.push(['clips','Highlights'])
 let winner=r.score[0]===r.score[1]?'Draw':teams[r.teams[+(r.score[1]>r.score[0])]].city+' wins'
 let body=scoreline(r)+'<div class="caption">Player of the match · '+r.best.name+' #'+r.best.number+'</div>'
 if(tab==='summary')body+=comparison(r)
 if(tab==='roster')body+=stats(r.players.map(p=>({...p,name:teams[r.teams[p.t]].id+' · '+p.name})))
 if(tab==='scoring')body+=r.events.length?table(['Quarter','Clock','Team','Player','Play','Pts'],r.events.map(e=>[e.q===5?'OT':e.q,time(e.time),teams[r.teams[e.team]].id,e.name,e.kind,e.points])):'<p>No scores.</p>'
 if(tab==='clips')body+=tape.clips.map((c,i)=>opt(c.label,button('clip-'+i,'Watch'))).join('')||'<p>No highlights recorded.</p>'
 panel(winner,body,tabs,tab,'<div class="btns">'+(archive?button('history','All matches'):button('home','Home')+'<small>'+saveStatus+'</small>'+button('play','Rematch','primary'))+'</div>')
}
async function records(tab){
 popup=tab
 try{results=(await history()).reverse()}catch{toast('Browser storage unavailable');return}
 let {records,players,high}=aggregate(results),body=''
 if(!results.length)body='<p>Complete an exhibition to save the first result on this device.</p>'
 else if(tab==='history')body=results.map((r,i)=>opt(new Date(r.date).toLocaleDateString()+' · '+(r.watch?'Spectator':'Player'),button('result-'+i,teams[r.teams[0]].id+'  '+r.score.join(' – ')+'  '+teams[r.teams[1]].id))).join('')
 else if(tab==='teams')body=table(['Team','Games','W','L','Draw','Pts','Goals','Saves'],records.map(a=>[a.name,a.games,a.w,a.l,a.games-a.w-a.l,a.stats.points,a.stats.goals,a.stats.saves]))
 else if(tab==='players')body=stats(players.sort((a,b)=>b.stats.points-a.stats.points))
 else body=table(['Record','Team / player','Best'],Object.entries(high).map(([k,a])=>[k,a.title,Math.round(a.v*10)/10]))
 panel('Records',body,[['history','Results'],['teams','Teams'],['players','Players'],['bests','Best marks']],tab)
}
function start(){
 if(!view)return
 document.activeElement?.blur();audio.start();audio.set()
 if(mode!=='menu')home()
 else g=new Match(cfg)
 bank=0
 mode='play';closePanel();cam=cfg.camera;intro=.001;angle=0;tech=0;held={};skipScore=false;mx=.53;my=0;moved=false
}
function replay(i,auto=false){
 if(i===-1&&!tape.frames.length)return
 prior={mode,cam,popup};autoReplay=auto;mode='replay';cam=2;held={};charge=-1;tape.start(i);closePanel();transport()
}
function transport(){
 $('transport').innerHTML=button('frameback','−1','')+button('freeze',tape.playing?'Pause':'Play','')+button('frame','+1','')+button('speed',tape.speed+'×','')+button('view','Camera','')+button('exit','Exit','')
}
function endReplay(){
 mode=prior.mode;cam=prior.cam;screen()
 if(autoReplay){g.advance();skipScore=false}
 else if(mode==='final')finalPanel('clips')
 else if(prior.popup==='pause')pause()
}
function goBack(){
 if(remap){remap='';settings('controls');return}
 if(mode==='show'){mode='menu';angle=0;closePanel();return}
 if(mode==='replay')return endReplay()
 if(mode==='final')return home()
 if(mode==='play'){
   if(popup==='pause')return closePanel()
   return pause()
 }
 if(['summary','roster','scoring'].includes(popup))return records('history')
 closePanel()
}
function binding(code){
 if(!remap)return
 const other=Object.keys(keys).find(k=>keys[k]===code)
 if(other)keys[other]=keys[remap]
 keys[remap]=code;remap='';settings('controls');persist()
}
function action(id){
 let [a,k]=id.split('-')
 if(k==='next'||k==='prev'){
   do{cfg[a]=(cfg[a]+(k==='next'?1:7))%8}while(cfg.home===cfg.away)
   persist();home();return
 }
 if(['match','controls','rules','video','audio'].includes(id))return settings(id)
 if(['history','teams','players','bests'].includes(id))return records(id)
 if(['summary','roster','scoring','clips'].includes(id))return finalPanel(id,result||results[recordIndex])
 if(a==='result'){recordIndex=+k;return finalPanel('summary',results[recordIndex])}
 if(a==='key'){remap=k;return settings('controls')}
 if(a==='clip')return replay(+k)
 if(a==='pose'){animation=+k;return studio()}
 switch(id){
   case 'setup':settings('match');break
   case 'sound':case 'mute':muted=!muted;audio.muted=muted;audio.set();menu();if(popup==='audio')settings('audio');persist();break
   case 'full':case 'fullscreen':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()?.catch(()=>toast('Fullscreen unavailable'));break
   case 'home':home();break
   case 'quit':popup='quit';panel('End exhibition?','<p>This unfinished match will not be saved.</p><div class="btns">'+button('back','Keep playing')+button('home','End match','primary')+'</div>');break
   case 'back':goBack();break
   case 'resume':closePanel();break
   case 'play':start();break
   case 'studio':angle=0;showcase=0;studio();break
   case 'next':case 'prev':showcase=(showcase+(id==='next'?1:11))%12;studio();break
   case 'zoom':zoom=!zoom;studio();break
   case 'front':angle=0;break
   case 'side':angle=Math.PI/2;break
   case 'turn':angle+=Math.PI/4;break
   case 'resetkeys':keys={...baseKeys};remap='';settings('controls');persist();break
   case 'view':cam=(cam+1)%cameras.length;angle=0;toast(cameras[cam]);break
   case 'instant':replay(-1);break
   case 'exit':endReplay();break
   case 'freeze':tape.playing=!tape.playing;transport();break
   case 'frameback':case 'frame':tape.playing=false;tape.step(id==='frame'?1:-1);transport();break
   case 'speed':tape.speed=tape.speed>=1?.25:tape.speed===.25?.5:1;transport();break
 }
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(b&&!b.disabled)action(b.dataset.act||b.id)
})
document.addEventListener('input',e=>{
 let k=e.target.dataset.option
 if(!k)return
 let value=e.target.value,v=value==='true'?true:value==='false'?false:Number(value)
 if(k.startsWith('pts'))cfg.points[+k[3]]=v
 else cfg[k]=v
 if(mode==='play'&&k==='camera'){cam=v;angle=0}
 if(g)Object.assign(g.cfg,cfg)
 if(k==='quality')view?.lineup(g)
 audio.set();persist();menu()
})
function move(){
 let x=+!!held.right-!!held.left,z=+!!held.down-!!held.up
 if(pad.move)[x,z]=pad.move
 let a=cam===0?0:cam===2?-.59:cam===5?angle:-Math.PI/2+(cam===4?-angle:0)
 return {...unit(x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)),sprint:held.sprint}
}
function aim(){
 let p=g.human
 if(!p||g.owner!==p||intro){cursor=receiver=null;return}
 cursor=view.aim(mx,my)
 if(!moved)cursor={x:30,z:0}
 if(pad.aim){
   let [x,z]=pad.aim,a=cam===0?0:cam===2?-.59:cam===5?angle:-Math.PI/2
   cursor={x:p.x+15*(x*Math.cos(a)+z*Math.sin(a)),z:p.z+15*(z*Math.cos(a)-x*Math.sin(a))}
 }
 receiver=held.manual||tech===8?null:g.target(p,cursor)
}
function fire(shot=false){
 if(mode!=='play'||popup||!g.human||g.human!==g.owner)return
 aim()
 let p=g.human,k=shot||g.penalty?8:tech,power=charge<0?.18:clamp((current-charge)/.86,0,1)
 if(k===0&&power>.64)k=1
 let target=cursor
 if(k===8&&!held.manual){
  let z=clamp(cursor.z,-3.08,3.08)
  if(pad.aim)z=3*pad.aim[1];else if(!moved||Math.abs(z)<.28)z=g.players[11].z>=0?-2.5:2.5
  target={x:30,z}
 }
 g.prepare(p,k,target,power,k===8?null:receiver)
}
function press(code,down){
 if(remap){if(down)binding(code);return}
 let key=Object.keys(keys).find(k=>keys[k]===code)
 if(!down){
   held[key]=false
   if(key==='pass'&&charge>=0){fire();charge=-1}
   return
 }
 if(popup||mode==='show'){if(code==='Escape'||key==='pause')goBack();return}
 if(mode==='menu'){if(code==='Enter'&&!document.activeElement.closest('button'))start();return}
 if(key==='view')return action('view')
 if(mode==='replay'){
   if(key==='pause'||code==='Enter'){endReplay()}
   else if(code==='Space')action('freeze')
   else if(code==='ArrowRight'||code==='ArrowLeft')action(code==='ArrowLeft'?'frameback':'frame')
   return
 }
 if(mode!=='play')return
 if(key==='pause')return pause()
 if(code==='Enter'||code==='Space'&&(intro||g.state!=='live')){
   if(intro)intro=0
   else if(g.state!=='live'){skipScore=true;g.advance()}
   return
 }
 if(key==='map'){cfg.map=!cfg.map;persist()}
 if(key==='replay'&&tape.frames.length)return replay(-1)
 if(g.cfg.watch||intro||!key)return
 held[key]=true
 if(key==='tech')tech=(tech+1)%techniques.length
 if(key==='switch'||key==='keeper')g.switch(key==='keeper')
 if(key==='pass'&&g.human===g.owner)charge=current
 if(key==='shot'){charge=-1;fire(true)}
 if(['jump','dive','dodge','check'].includes(key))g.action(g.human,key,move())
}
document.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(remap||(!popup&&mode!=='menu'&&Object.values(keys).includes(e.code)))e.preventDefault()
 press(e.code,true)
})
document.addEventListener('keyup',e=>press(e.code,false))
document.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('pointerdown',e=>{
 if(remap){e.preventDefault();return binding('Mouse'+e.button)}
 if(e.target!==$('field')&&e.target!==$('studio'))return
 if(mode==='show'||cam===5&&(e.button===1||e.ctrlKey||cfg.watch||mode==='replay')){drag=true;return}
 press('Mouse'+e.button,true)
})
document.addEventListener('pointerup',e=>{drag=false;press('Mouse'+e.button,false)})
document.addEventListener('pointermove',e=>{
 mx=e.clientX/innerWidth*2-1;my=1-e.clientY/innerHeight*2;moved=true
 if(drag){angle+=e.movementX*.011;tilt=clamp(tilt+e.movementY*.007,.04,1.38)}
 if(!popup&&!drag&&mode==='play'&&(cam===4||cam===1))angle=mx*1.55
})
document.addEventListener('wheel',e=>{if(cam===5)radius=clamp(radius+e.deltaY*.011,2,32)})
window.addEventListener('blur',()=>{if(mode==='play'&&!popup)pause()})
function html(id,content){const n=$(id);if(n.dataset.last!==content){n.innerHTML=content;n.dataset.last=content}}
function hud(state){
 const s=state,p=s.players[s.sel],a=teams[cfg.home],b=teams[cfg.away],q=s.q===5?'OT':'Q'+s.q
 const sideBug=(team,i)=>'<span style="background:'+team.color+'">'+(s.carrier>=0&&+(s.carrier>=6)===i?'• ':'')+team.id+'<b>'+s.score[i]+'</b></span>'
 html('bug',sideBug(a,0)+'<span><small>'+q+'</small>'+time(s.clock)+'</span>'+sideBug(b,1))
 $('minimap').hidden=!cfg.map
 if(cfg.map){
   let c=$('minimap').getContext('2d')
   c.clearRect(0,0,300,160);c.fillStyle='#9fbad950';c.fillRect(149,0,2,160)
   for(let o of [...s.players,s.disc]){
     if(!o)continue
     c.beginPath();c.arc(150+o.x*4.8,80+o.z*4.72,o===s.disc?4:6,0,7)
     c.fillStyle=o===s.disc?'#fff29b':o.t?b.color:a.color;c.fill()
     if(o.id===s.sel||o.id===s.carrier){c.strokeStyle='white';c.lineWidth=2;c.stroke()}
   }
 }
 let spectator=cfg.watch||mode==='replay'
 $('stamina').hidden=$('throw').hidden=spectator||!!intro
 if(!spectator){
   html('stamina','<div class="caption">'+roles[p.i]+'</div>#'+p.number+' '+p.name+'<meter max="100" value="'+Math.round(p.energy*100)+'"></meter>')
   let power=charge===-1?0:clamp(Math.round((current-charge)*116),0,100)
   html('throw','<div class="caption">'+(s.carrier===p.id?(held.manual?'Manual':receiver?'To '+receiver.name:'Throw power'):'Off disc')+'</div>'+(power>64&&tech===0?'Power pass':techniques[tech])+'<meter max="100" value="'+power+'"></meter>')
 }
 let msg='',hint=''
 if(mode==='replay'){msg='Replay · '+tape.active.label}
 else if(intro){let t=intro<.52?0:1;msg=teams[t?cfg.away:cfg.home].city+' '+teams[t?cfg.away:cfg.home].name;hint=s.players.filter(p=>p.t===t).map(p=>p.name).join('  /  ')}
 else if(g.state==='ready'){msg=g.q===5?'Sudden death':g.next?b.name+' restart':a.name+' restart';hint=cfg.watch?'Exhibition':'Attack right  →'}
 else if(g.state==='score'){let ev=g.log.at(-1);msg=ev.kind+' +'+ev.points;hint=ev.name+' · '+teams[ev.team?cfg.away:cfg.home].name}
 else if(g.state==='break'){msg='End of Q'+s.q;hint=s.q===4?'Sudden death next':'Next up · Q'+(s.q+1)}
 else if(g.state==='foul'||g.penalty){msg='Penalty throw';hint=g.state==='foul'?'Late contact':Math.ceil(g.penalty)+' seconds'}
 $('moment').hidden=!msg;html('moment',msg+(hint?'<small>'+hint+'</small>':''))
 html('skip',mode==='replay'?'':intro||g.state!=='live'?'Enter · Skip':cfg.watch?'Spectator · '+cameras[cam]:'')
 let marker=$('indicator');marker.hidden=!!intro||cam===4&&p.id===s.carrier
 if(!marker.hidden){let v=view.project(view.disc.position);marker.style.left=v.x+'px';marker.style.top=v.y+'px'}
}
function finish(){
 mode='final';audio.amb?.gain.setTargetAtTime(0,audio.c.currentTime,.6);result=g.result();saveStatus='Saving…';finalPanel()
 const r=result
 save(r).then(()=>{saveStatus='Saved on this device'}).catch(()=>{saveStatus='Storage unavailable'}).finally(()=>{
   if(result===r&&mode==='final')finalPanel(popup)
 })
}
let last=0,bank=0,foot=0,rendered=-1
function step(dt){
 if(mode==='replay'){
   if(tape.update(dt)){
     if(autoReplay)return endReplay()
     if(tape.playing){tape.playing=false;transport()}
   }
   return
 }
 if(mode!=='play')return
 if(intro){intro+=dt*.22;if(intro>=1)intro=0;return}
 aim()
 bank+=dt
 while(bank>=1/120){
   bank-=1/120
   g.step(1/120,move());tape.capture(g)
   for(let e of g.events){
     audio.event(e);tape.mark(e)
     if(e.type==='whistle'&&e.label)toast(e.label)
     if(e.type==='score')skipScore=false
   }
   g.events.length=0
   if(g.state==='final')return finish()
   if(g.state==='score'&&!skipScore&&g.timer<1.15&&tape.clips[0]){
     skipScore=true;return replay(0,true)
   }
 }
 let p=g.human
 if(p&&g.state==='live'&&len(p.vx,p.vz)>2&&current>foot){foot=current+.25;audio.event({type:'step',x:p.x})}
}
function frame(now){
 current=now/1000
 if(mode==='menu'&&current-rendered<1/30){requestAnimationFrame(frame);return}
 rendered=current
 let dt=Math.min(.25,current-last);last=current
 if(mode==='play')pad.poll(keys,press,!!popup)
 if(!popup){
   step(dt)
   const r=mode==='replay'?tape.frame:g
   view.redraw(r,{time:mode==='replay'?tape.index/30:current,dt:mode==='replay'&&!tape.playing?1:dt,screen:mode,cam,angle,radius,tilt,receiver,cursor,showcase,animation,zoom,intro,replay:mode==='replay'})
   if(mode==='play'||mode==='replay')hud(r)
 }
 requestAnimationFrame(frame)
}
async function boot(){
 menu()
 try{
   const stored=await prefs()
   if(stored){Object.assign(cfg,stored.cfg);Object.assign(keys,stored.keys);audio.muted=muted=stored.muted}
 }catch{toast('Browser storage unavailable')}
 await Promise.all(['Impact','Cond','Bar'].map(n=>document.fonts.load('22px '+n)))
 view=await createView($('field'))
 home();requestAnimationFrame(frame)
}
boot().catch(e=>{
 console.error(e);$('play').textContent='Retry arena';$('play').disabled=false
 $('play').onclick=()=>location.search='webgl'
 toast('Could not load the arena. '+e.message,20000)
})
