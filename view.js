const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const sheet=document.createElement('canvas')
let W,H,S,targets=[],project,angleOffset
function layout(g){
  W=canvas.clientWidth;H=canvas.clientHeight
  if(!W||!H)return
  const d=Math.min(3,devicePixelRatio||1)
  canvas.width=sheet.width=Math.round(W*d)
  canvas.height=sheet.height=Math.round(H*d)
  const wide=W>H
  S=Math.min((wide?H:W)/400,(wide?W:H)/700)
  angleOffset=wide?-Math.PI/2:0
  const sx=(wide?H:W)/400,sy=(wide?W:H)/700
  project=({x,y})=>wide?[y*sy,H-x*sx]:[x*sx,y*sy]
  angleOffset=a=>Math.atan2(Math.sin(a)*sy,Math.cos(a)*sx)-(wide?Math.PI/2:0)
  const bg=sheet.getContext('2d')
  bg.setTransform(d,0,0,d,0,0)
  ctx.setTransform(d,0,0,d,0,0)
  bg.fillStyle='#dce8df'
  bg.fillRect(0,0,W,H)
  const points=[]
  bg.lineJoin='round';bg.lineWidth=14*S;bg.strokeStyle='#435961'
  for(const r of g.routes){
    bg.beginPath()
    for(const p of r.points){
      const xy=project(p)
      points.push(xy)
      bg.lineTo(...xy)
    }
    bg.stroke()
  }
  targets=[]
  const radius=Math.max(8.5,11*S)
  for(const r of g.routes)for(const stop of r.stops){
    const p=r.at(stop.s-24),a=angleOffset(p.angle)
    const [u,v]=project(p)
    let best=-Infinity,q
    for(const sign of [1,-1])for(const shift of [0,7,-7,14,-14]){
      const x=u-sign*Math.sin(a)*(radius+10*S)+shift*S*Math.cos(a)
      const y=v+sign*Math.cos(a)*(radius+10*S)+shift*S*Math.sin(a)
      const border=Math.min(x,y,W-x,H-y)
      let score=Math.min(0,border-radius-2)*8-Math.abs(shift)*.15
      for(const t of targets)score+=Math.min(0,Math.hypot(t.x-x,t.y-y)-Math.max(35,34*S))*2
      let dist=Infinity
      for(const [i,j] of points)dist=Math.min(dist,(x-i)**2+(y-j)**2)
      score+=Math.min(0,Math.sqrt(dist)-radius-8*S)*2
      if(score>best){best=score;q={x,y,a,l:stop.l,dir:r.dir,rad:radius}}
    }
    targets.push(q)
    bg.strokeStyle='#e6f1eb';bg.lineWidth=1.5*S
    bg.save();bg.translate(...project(r.at(stop.s-16)));bg.rotate(a)
    bg.beginPath();bg.moveTo(0,-6*S);bg.lineTo(0,6*S);bg.stroke();bg.restore()
  }
}
function paint(g,t){
  if(!project)return
  ctx.drawImage(sheet,0,0,W,H)
  for(const c of g.cars){
    const s=c.old+(c.s-c.old)*Math.min(1,elapsed*60)
    const p=c.r.at(s)
    const m=c.turned||c.maneuver||c.turn
    const delta=m?s-(c.turned?m.exit.s:m.entry.s):-Infinity
    if(Math.abs(delta)<11){
      const a=m.from.at(m.entry.s-11),b=m.out.at(m.exit.s+11),o=m.entry.l
      const u=(delta+11)/22,v=1-u
      for(const k of ['x','y'])p[k]=v*v*a[k]+2*u*v*o[k]+u*u*b[k]
      p.angle=Math.atan2(v*(o.y-a.y)+u*(b.y-o.y),v*(o.x-a.x)+u*(b.x-o.x))
    }
    ctx.save()
    ctx.translate(...project(p));ctx.rotate(angleOffset(p.angle))
    ctx.fillStyle=c.wait>=21.999?'#080b10':c.wait>=15?'#ff352c':c.wait>=8?'#ffe600':'#1cff70'
    ctx.fillRect(-6.5*S,-3.6*S,13*S,7.2*S)
    if(delta>=-76&&delta<10&&t%640<340){
      ctx.fillStyle='#ffdd00'
      ctx.fillRect(1*S,(m.side>0?3:-6)*S,6*S,3*S)
    }
    ctx.restore()
  }
  for(const q of targets){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.scale(q.rad,q.rad)
    ctx.fillStyle=q.l[q.dir]?'#007858':'#ca4044'
    ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='white';ctx.lineWidth=.16;ctx.lineJoin=ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(-.48,0);ctx.lineTo(.48,0);ctx.moveTo(.07,-.42);ctx.lineTo(.48,0);ctx.lineTo(.07,.42);ctx.stroke()
    ctx.restore()
  }
  if(g.hit){
    ctx.strokeStyle='#d93239';ctx.lineWidth=3
    ctx.beginPath();ctx.arc(...project(g.hit),S*(19+4*Math.sin(t*.015)),0,Math.PI*2);ctx.stroke()
  }
}

