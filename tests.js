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
    a.cars.at(-1).next=j;a.plan(a.cars.at(-1))
  }
  a.lights[0].h=a.lights[0].v=true
  for(let f=0;f<60;f++)a.step(1/60)
  assert.equal(a.state,'crash')
  assert.equal(new Set(a.pair).size,2)
  for(let f=0;f<36000&&g.state==='play';f++){
    const phase=f%420
    for(const l of g.lights){
      l.h=phase<154;l.v=phase>=210&&phase<364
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


const sides=new Set()
for(let n=1;n<=50;n++){
  const g=new Traffic(n,false)
  for(const r of g.routes){
    assert.equal(r.stops.length,new Set(r.stops.map(s=>s.l)).size)
    for(const s of r.stops)sides.add(s.turn.side)
  }
  g.timer=100
  g.cars=[]
  const r=g.routes.find(r=>r.dir==='v')
  g.add(r,r.stops[0].s-65)
  for(const l of g.lights)l.v=true
  for(let i=0;i<70;i++){
    g.step(1/60)
    if(i>25)assert.equal(g.cars[0].speed,59)
  }
}
assert.deepEqual([...sides].sort(),[-1,1])
console.log('Left, right, no U-turns, nonstop green passed')

