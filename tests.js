const assert=require('node:assert/strict')
const Traffic=require('./engine.js')
let minGap=Infinity
for(const mode of [true,false])for(let level=1;level<=50;level++){
  const g=new Traffic(level,mode)
  const label=level+' '+mode
  assert.equal(g.total,26+4*(level-1))
  assert.ok(g.lights.length>=6&&g.lights.length<=20)
  for(const l of g.lights){
    assert.ok(l.x>18&&l.x<382&&l.y>18&&l.y<682)
    assert.equal(g.routes.flatMap(r=>r.stops).filter(s=>s.l===l).length,2)
  }
  for(const r of g.routes){
    for(const s of r.stops){
      const p=r.at(s.s)
      assert.ok(Math.hypot(p.x-s.l.x,p.y-s.l.y)<.001)
    }
    for(let i=1;i<r.points.length;i++){
      const p=r.points[i],q=r.points[i-1]
      assert.ok(p.s>q.s)
      assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-(p.s-q.s))<1e-6)
    }
  }
  // Launch two perpendicular cars from equal distances at the same junction.
  const a=new Traffic(level,mode)
  a.cars=[]
  a.timer=100
  for(const r of a.routes){
    const j=r.stops.findIndex(s=>s.l===a.lights[0])
    if(j<0)continue
    a.add(r,r.stops[j].s-24)
    a.cars.at(-1).next=j
  }
  a.lights[0].h=a.lights[0].v=true
  for(let f=0;f<60;f++)a.step(1/60)
  assert.equal(a.state,'crash')
  for(let f=0;f<36000&&g.state==='play';f++){
    const phase=f%600
    for(const l of g.lights){
      l.h=phase<234;l.v=phase>=300&&phase<534
    }
    g.step(1/60)
    const front=new Map()
    for(const c of g.cars){
      assert.ok(c.s>=c.old&&c.s-c.old<=59/60+1e-7)
      if(front.has(c.r))minGap=Math.min(minGap,front.get(c.r)-c.s)
      front.set(c.r,c.s)
    }
  }
  assert.equal(g.state,'win',label+' '+g.state+' '+g.done)
  assert.equal(g.done,g.total)
}
assert.ok(minGap>=15.9999)
const blocked=new Traffic(1,false)
for(let i=1;i<=1320;i++){
  blocked.step(1/60)
  if(i===480||i===900)assert.ok(Math.abs(blocked.cars[0].wait-i/60)<1e-6)
  if(i<1320)assert.equal(blocked.state,'play')
}
assert.equal(blocked.state,'timeout')
console.log('100 maps passed, crashes, speeds, timers, minimum spacing',minGap)
