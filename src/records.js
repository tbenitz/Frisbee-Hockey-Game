import {addStats,blank,teams,time,statKeys} from './league.js?v=3'
const db=new Promise((resolve,reject)=>{
  const r=indexedDB.open('impact-league',1)
  r.onupgradeneeded=()=>{
    const d=r.result;d.createObjectStore('matches',{keyPath:'date'});d.createObjectStore('preferences')
  }
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
})
async function query(store,data,key){
 const d=await db
 return new Promise((resolve,reject)=>{
   const t=d.transaction(store,data?'readwrite':'readonly'),s=t.objectStore(store)
   const q=data?s.put(data,key):key?s.get(key):s.getAll()
   t.oncomplete=()=>resolve(q.result)
   t.onabort=()=>reject(t.error)
 })
}
export const prefs=v=>query('preferences',v,'settings')
export const save=r=>query('matches',r)
export const history=()=>query('matches')
export function table(head,rows){
 return '<div style="overflow:auto"><table><thead><tr>'+head.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
export function stats(rows){
 let cols=['points','goals','assists','passes','attempts','catches','interceptions','tackles','turnovers','shots','onTarget','saves','distance','possession','longest']
 return table(['Player','Pts','G','A','Pass','Att','Catch','Int','Tkl','Lost','Shot','On goal','Save','Run (m)','Time','Long (m)'],rows.map(p=>[p.name,...cols.map(k=>k==='possession'?time(p.stats[k]):Math.round(p.stats[k]))]))
}
export function comparison(r){
 let rows=statKeys.map((k,i)=>[r.totals[0][k],['Points','Goals','Assists','Pass attempts','Completed','Catches','Interceptions','Tackles','Turnovers','Saves','Shots','On target','Distance (m)','Possession','Longest pass (m)'][i],r.totals[1][k]].map(v=>typeof v==='string'?v:k==='possession'?time(v):Math.round(v)))
 for(const [num,den,label] of [['passes','attempts','Pass accuracy'],['onTarget','shots','Shot accuracy']]){
   const v=r.totals.map(a=>a[den]?Math.round(100*a[num]/a[den])+'%':'—')
   rows.splice(num==='passes'?5:13,0,[v[0],label,v[1]])
 }
 return table([teams[r.teams[0]].name,'Match stats',teams[r.teams[1]].name],rows)
}
export function aggregate(list){
 let records={},players={},high={}
 for(let r of list){
  let match=r.teams.map(i=>teams[i].id).join(' vs '),test=(key,v,title)=>{if(v>0&&v>(high[key]?.v||0))high[key]={v,title}}
  test('Highest combined score',r.score[0]+r.score[1],match)
  test('Largest victory',Math.abs(r.score[0]-r.score[1]),match)
  for(let t of [0,1]){
    let id=teams[r.teams[t]].id,a=records[id]??={name:id,games:0,w:0,l:0,stats:blank()}
    a.games++;a.w+=+(r.score[t]>r.score[1-t]);a.l+=+(r.score[t]<r.score[1-t]);addStats(a.stats,r.totals[t])
  }
  for(let p of r.players){
    let name=teams[r.teams[p.t]].id+' · '+p.name,a=players[name]??={name,stats:blank()}
    addStats(a.stats,p.stats)
    for(let [key,label] of [['longest','Longest pass (m)'],['goals','Goals in a match'],['interceptions','Interceptions in a match'],['saves','Saves in a match']])test(label,p.stats[key],name)
  }
 }
 return {records:Object.values(records),players:Object.values(players),high}
}
