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
import {Tape} from '../src/replay.js'
import {athlete,teams} from '../src/league.js'
test('all 16 appearances are represented by the eight clubs',()=>{
 const looks=new Set()
 for(let team of teams)for(let slot=0;slot<6;slot++)looks.add(athlete(team.index,slot).look)
 assert.equal(looks.size,16)
})
test('a saved highlight is independent of future play and frame stepping is bounded',()=>{
 let g=live(),tape=new Tape()
 for(let i=0;i<60;i++){g.step(dt,{x:1,z:0});tape.capture(g)}
 tape.clip('Possession');tape.start(0)
 let x=tape.frame.players[0].x
 g.players[0].x=13
 assert.equal(tape.frame.players[0].x,x)
 tape.step(1);assert.ok(tape.frame.players[0].x>x)
 tape.step(900);assert.equal(tape.index,14)
 tape.step(-100);assert.equal(tape.index,0)
})
test('15-second quarter and custom values apply from the opening restart',()=>{
 let g=live({seconds:15,points:[4,6,7,1]})
 assert.equal(g.clock,15)
 g.owner.x=27.01;g.step(dt);assert.equal(g.score[0],7)
 g.advance();g.advance()
 assert.ok(g.clock<15)
})
test('the opposite team receives a high disc out of bounds',()=>{
 let g=live()
 g.prepare(g.owner,4,{x:3,z:18});g.release(g.owner)
 Object.assign(g.disc,{z:15.99,y:4.3,age:.7});g.flight(dt)
 assert.equal(g.owner.t,1);assert.equal(g.disc,null)
})
test('the keeper can save a shot and distribute',()=>{
 let g=live(),k=g.players[11]
 g.prepare(g.owner,8,{x:30,z:0});g.release(g.owner);g.random=()=>0
 Object.assign(g.disc,{x:k.x-.35,y:1.55,age:.5})
 g.flight(dt);assert.equal(k.stats.saves,1);assert.equal(g.owner,k)
 for(let i=0;i<120;i++)g.step(dt)
 assert.equal(k.stats.attempts,1)
})
