import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/game.js'
import {launch,integrate} from '../src/disc.js'
const dt=1/120
function live(options){
  let n=82
  const g=new Match(options,()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296))
  g.advance()
  return g
}
test('6 v 6 regulation and real totals',()=>{
  const g=live({watch:true,seconds:30,overtime:false})
  assert.equal(g.players.filter(p=>p.gk).length,2)
  for(let i=0;i<25000&&g.state!=='final';i++)g.step(dt)
  assert.equal(g.state,'final');assert.equal(g.q,4)
  for(let t of [0,1]){
    const a=g.result().totals[t]
    assert.equal(a.points,g.score[t]);assert.ok(a.passes>0&&a.passes<=a.attempts)
    assert.equal(g.log.filter(v=>v.team===t).reduce((s,v)=>s+v.points,0),a.points)
    assert.ok(a.distance>0&&a.onTarget<=a.shots)
  }
})
test('rolling clock stops for celebrations and restarts',()=>{
  const g=live();g.owner.x=27.1;g.step(dt)
  assert.equal(g.score[0],2);const c=g.clock
  g.step(dt);assert.equal(g.clock,c);g.advance();assert.equal(g.carrier,6)
})
test('throws split, curve and skip',()=>{
  let g=live()
  const trial=k=>{
    let d=launch(g.owner,{x:20,z:0},k,0,.5,0)
    for(let i=0;i<65;i++)integrate(d,dt,0)
    return d
  }
  assert.ok(trial(2).z>1&&trial(3).z<-1)
  assert.ok(trial(4).y>trial(0).y&&trial(5).ground)
})
test('goal plane, arc, penalty, crossbar and backstop',()=>{
  for(let [x,y,z,pen,val] of [[14,1,0,false,5],[17,1,0,false,3],[18,1,0,true,2],[18,2.75,0,false,0],[18,1,5,false,0]]){
    const g=live();g.owner.x=x
    g.penalty=pen;g.prepare(g.owner,8,{x:30,z:0});g.release(g.owner)
    Object.assign(g.disc,{x:29.79,z,y,age:1})
    g.flight(dt);assert.equal(g.score[0],val)
    if(!val)assert.ok(g.disc.vx<0)
  }
})
test('sudden death ends on first score',()=>{
  const g=live();g.clock=.001;g.q=4;g.step(dt);g.advance();g.advance()
  assert.equal(g.q,5);g.owner.x=27.1;g.step(dt);g.advance()
  assert.equal(g.state,'final')
})
test('a check can dislodge the disc and it can be recovered',()=>{
  const g=live(),b=g.players[6];b.x=.7;g.owner.immune=0
  g.action(b,'check',{x:-1,z:0});g.collision(g.owner,b)
  assert.equal(g.carrier,-1);assert.equal(b.stats.tackles,1)
  g.take(b);assert.equal(g.owner,b)
})
