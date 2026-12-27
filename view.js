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
  const age=Math.max(0,(t-(g.impactTime??t))/1000)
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
    if(g.pair?.includes(c)){
      const other=g.pair.find(o=>o!==c)
      const heading=angleOffset(p.angle)
      const theta=angleOffset(other.r.at(other.s).angle)-heading
      const slide=(1-Math.exp(-5*age))/5
      const sign=Math.sign(Math.sin(theta))||1
      const dx=(.48*c.speed+.33*other.speed*Math.cos(theta))*slide*S
      const dy=(.48*other.speed*Math.sin(theta)+sign*14)*slide*S
      ctx.strokeStyle='#17283290';ctx.lineWidth=S
      for(const k of [-2,2]){
        ctx.beginPath();ctx.moveTo(-5*S,k*S);ctx.lineTo(dx-5*S,dy+k*S);ctx.stroke()
      }
      ctx.translate(dx,dy);ctx.rotate(sign*slide*3.1)
      ctx.scale(1-.16*Math.min(1,age*20),1)
    }
    ctx.fillStyle=c.wait>=21.999?'#080b10':c.wait>=15?'#ff352c':c.wait>=8?'#ffe600':'#1cff70'
    ctx.beginPath()
    ctx.roundRect(-6.5*S,-3.6*S,13*S,7.2*S,1.85*S)
    ctx.fill()
    if(delta>=-76&&delta<10&&t%640<340){
      ctx.fillStyle='#ffdd00'
      ctx.fillRect(1*S,(m.side>0?3:-6)*S,6*S,3*S)
    }
    ctx.restore()
  }
  for(const q of targets){
    ctx.save()
    ctx.translate(q.x,q.y)
    const pulse=Math.max(0,1-(t-(q.changed??-500))/220)
    ctx.beginPath()
    ctx.arc(0,0,q.rad*(.88+.18*Math.sin(pulse*Math.PI)),0,Math.PI*2)
    ctx.fillStyle=q.l[q.dir]?'#00db79':'#ff4744'
    ctx.fill()
    ctx.lineWidth=Math.max(1.6,q.rad*.19)
    ctx.strokeStyle='#20353b'
    ctx.stroke()
    ctx.rotate(q.a)
    ctx.scale(q.rad,q.rad)
    ctx.beginPath()
    ctx.moveTo(-.46,0);ctx.lineTo(.46,0)
    ctx.moveTo(.06,-.39);ctx.lineTo(.46,0);ctx.lineTo(.06,.39)
    ctx.strokeStyle='#122931'
    ctx.lineWidth=.21
    ctx.lineJoin=ctx.lineCap='round'
    ctx.stroke()
    ctx.restore()
  }
  if(g.hit){
    const explosionAge=age-(g.state==='timeout' ? .16 : 0)
    if(explosionAge>=0&&explosionAge<1.8)sparks(ctx,...project(g.hit),explosionAge,S)
  }
}
function sparks(ctx,x,y,t,S){ctx.save();
  if(t<.46){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(S,S)
    const u=t/.46, spread=1-(1-u)**5
    ctx.globalAlpha=(1-u)**2
    ctx.strokeStyle='#fff7c2'
    ctx.lineWidth=2.5*(1-u)
    ctx.beginPath();ctx.arc(0,0,5+25*spread,0,Math.PI*2);ctx.stroke()
    // Offset the flame lobes so the fire breaks up as it cools.
    for(let i=0;i<8;i++){
      const a=i*2.4,d=spread*(7+i%4*2)
      const r=(3+8*spread)*(1-u)*(1+(i%3)*.12)
      const px=Math.cos(a)*d,py=Math.sin(a)*d-u*8
      ctx.globalAlpha=1-u*u
      ctx.fillStyle='#ff6320'
      ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#ffbe28'
      ctx.beginPath();ctx.arc(px*.78,py*.8,r*.83,0,Math.PI*2);ctx.fill()
    }
    ctx.globalAlpha=Math.max(0,1-u*2)
    ctx.fillStyle='#ffffdf'
    ctx.beginPath();ctx.arc(0,0,7+7*spread,0,Math.PI*2);ctx.fill()
    ctx.restore()
  }
  const n=12;
  const dt=(1-Math.exp(-4*t))*.72;
  for(let i=0;i<n;i++){const a=i*2.4+0.3;
  const d=(i%3+1)*14*S*dt;
  const px=x+Math.cos(a)*d;
  const py=y+Math.sin(a)*d;
  const life=Math.max(0,1-t/.38);if(i<6){ctx.fillStyle=`rgba(255,${140+(i*10|0)},0,${life})`;ctx.fillRect(px-1,py-1,2*S,2*S)}else{if(Math.sin(i*1.7)>0){ctx.fillStyle='#222';ctx.fillRect(px,py,1.5*S,1.5*S)}}};
  for(let j=0;j<3;j++){const ox=x+Math.sin(j*2.1)*20*S*t;
  const oy=y-15*S*t-6*S;
  const r=(12+j*6)*S*t;
  const g=ctx.createRadialGradient(ox,oy,0,ox,oy,r);g.addColorStop(0,`rgba(80,80,80,${(0.3*(1-t/1.8)).toFixed(3)})`);g.addColorStop(1,'rgba(80,80,80,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ox,oy,r,0,6.28);ctx.fill();}ctx.restore()}



