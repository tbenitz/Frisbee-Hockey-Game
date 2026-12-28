export const teams=[
  ['Denver','Surge','DEN','#0864ec','#65efff','M61 2 15 55 43 55 31 98 87 37 57 37 75 2Z'],
  ['Miami','Blaze','MIA','#f04416','#ffb749','M49 2Q51 34 24 40L28 25C-6 61 22 88 47 96Q30 71 53 51Q53 70 66 70L72 51Q84 74 60 94Q109 71 75 23L72 42Z'],
  ['Portland','Pines','PDX','#018252','#b7fa6f','M50 3 11 52 33 52 5 82 42 82 42 96 59 96 59 82 96 82 69 51 89 51Z'],
  ['Chicago','Fangs','CHI','#8228df','#f5aaff','M3 11 51 29 98 11 76 89 65 49 49 59 33 49 22 89Z'],
  ['Seattle','Tide','SEA','#00959e','#9bffdf','M4 68Q60 -30 93 41Q50 18 47 59Q60 85 97 55Q65 120 23 68L4 82Z'],
  ['Phoenix','Solar','PHX','#fa9e03','#fff389','M49 0 61 27 90 10 77 38 100 50 73 60 90 90 60 74 50 100 38 73 10 90 23 60 0 50 27 38 10 11 39 26Z'],
  ['Brooklyn','Royals','BKN','#243699','#ffd468','M4 18 33 44 51 8 70 44 96 18 80 76 21 76ZM23 83H79V94H23Z'],
  ['Austin','Raptors','ATX','#c11048','#ffacc0','M1 8 50 31 99 8 80 47 63 47 50 99 38 47 20 47Z']
].map(([city,name,id,color,accent,path],index)=>({city,name,id,color,accent,path,index}))
export const names='Hayes Cruz Okafor Park Reed Santos Blake Ellis Mori King Cole Walker Lane Grant Tan Brooks Price Hill Flynn Bell Davis Kim Moss Ford Boyd Zhou Lopez West Brown Diaz Hale Young Watts Cruz Lloyd Stone Rao Burke Green Nash Kerr Gray Singh Turner Hunt Moore Malik Ross'.split(' ')
export const techniques=['Quick pass','Power pass','Forehand','Backhand','Lob pass','Skip throw','Precision','Overhead','Goal shot']
export const cameras=['Broadcast','Player','Action','Behind goal','First person','Free']
export const levels=['Low','Balanced','High','Ultra','Photography']
export const difficulty=['Beginner','Easy','Normal','Hard','Professional']
export const roles=['Center','Left wing','Right wing','Left back','Right back','Keeper']
export const defaults={home:0,away:1,seconds:300,overtime:true,points:[3,5,2,2],difficulty:2,watch:false,camera:0,quality:1,wind:0,map:false,formation:0,fx:.7,crowd:.45,voice:.4}
export const statKeys=['points','goals','assists','attempts','passes','catches','interceptions','tackles','turnovers','saves','shots','onTarget','distance','possession','longest']
export const blank=()=>Object.fromEntries(statKeys.map(k=>[k,0]))
export const addStats=(a,b)=>{for(let k of statKeys)a[k]=k==='longest'?Math.max(a[k],b[k]):a[k]+b[k];return a}
export function athlete(team,i) {
  const id=team*6+i, attr=k=>.56+.42*(.5+.5*Math.sin(73*id+k*91))
  return {name:names[id],number:[7,12,23,44,18,1][i]+(team*3)%9,look:(id*7+Math.floor(id/6))%16,
    ...Object.fromEntries('speed accel strength agility stamina passing power catching shooting defense keeping'.split(' ').map((k,j)=>[k,k==='keeping'&&i!==5?.15:attr(j)]))}
}
export function time(t){t=Math.ceil(t);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const len=Math.hypot
export const dist=(a,b)=>len(a.x-b.x,a.z-b.z)
export const unit=(x,z)=>{let n=len(x,z)||1;return {x:x/n,z:z/n}}
export const side=t=>t?-1:1
