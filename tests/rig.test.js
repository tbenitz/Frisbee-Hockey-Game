import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three.core.min.js'
import {loadBodies,makeAthlete} from '../src/athlete.js'
import {pose} from '../src/motion.js'
import {Match} from '../src/game.js'
import {teams} from '../src/league.js'
import {readFile} from 'node:fs/promises'

// No GPU needed. Ignore kit artwork here, but load the actual compressed mesh
// and use the same bone weights and poses as a live match.
test('athletes load, ground their feet and maintain finite bone transforms',async()=>{
 const orig=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.Path2D=class{}
 const ctx=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
   await loadBodies()
   let g=new Match()
   for(let j of [0,1,2,6,8]){
     let p=g.players[j],m=makeAthlete(p,teams[p.t],j===8)
     assert.equal(m.mesh.geometry.attributes.skinWeight.count,m.mesh.geometry.attributes.position.count)
     for(let i=0;i<24;i++){
       p.phase=i*Math.PI/12;p.vx=i%2?7:3
       pose(m,p,j===0,i/30,0,1)
       for(let b of m.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
       const sole=Math.min(...[8,14].flatMap(k=>[-.066,.214].map(z=>m.bones[k].localToWorld(new Vector3(0,-.075,z)).y)))
       assert.ok(sole>-.005&&sole<.075,'unsupported or buried foot at '+sole)
     }
     m.dispose()
   }
 }finally{
   globalThis.fetch=orig;delete globalThis.document;delete globalThis.Path2D
 }
})
