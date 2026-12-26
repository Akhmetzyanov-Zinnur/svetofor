const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const city=document.createElement('canvas')
let pen, W,H,S,project,targets=[]
const ink='#172c40'
function rect(x,y,w,h,r,color){
  pen.fillStyle=color
  pen.beginPath()
  pen.roundRect(x,y,w,h,r)
  pen.fill()
}
function dot(x,y,r,color){
  pen.fillStyle=color
  pen.beginPath()
  pen.arc(x,y,r,0,Math.PI*2)
  pen.fill()
}
function layout(g){
  W=canvas.clientWidth; H=canvas.clientHeight
  if(!W||!H)return
  const d=Math.min(2,devicePixelRatio||1)
  city.width=canvas.width=W*d
  city.height=canvas.height=H*d
  pen=city.getContext('2d')
  pen.setTransform(d,0,0,d,0,0)
  const {cols:C,rows:R,level:L}=g
  S=Math.min(W/C,H/R,215)
  const sx=W/C,sy=H/R
  const f=1.15+L%4*.28, amp=[.12,.15,.09,0,.17][L%5]
  // Keep vehicle geometry constant near crossings. Stretch connecting roads.
  function axis(p,spacing){
    const u=p-Math.floor(p)-.5
    const z=Math.max(0,(Math.abs(u)-.33)/.17)
    return (Math.floor(p)+.5)*spacing+u*S+Math.sign(u)*z*z*(3-2*z)*(spacing-S)/2
  }
  project=(x,y)=>[axis(x,sx)+amp*S*Math.sin(f*y+L),
    axis(y,sy)+amp*S*Math.cos(f*x+L*.7)]
  rect(0,0,W,H,0,'#85c795')
  let seed=L
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<W*H/180;i++)dot(rand()*W,rand()*H,rand()*2,'#b9e49888')
  // City blocks
  for(let i=-Math.ceil(W/sx);i<=C+W/sx;i++)for(let j=-Math.ceil(H/sy);j<=R+H/sy;j++){
    const [x,y]=project(i,j)
    pen.save();pen.translate(x,y);pen.scale(S,S)
    rect(-.258,-.25,.516,.5,.09,'#a7d796')
    if(rand()>.26){
      const roof=['#ed916d','#699bbb','#ecc36c','#73b6b2'][Math.floor(rand()*4)]
      pen.rotate(rand()*.22-.11)
      rect(-.15,-.145,.4,.36,.04,'#407e7955')
      rect(-.2,-.16,.38,.34,.035,'#446078')
      rect(-.2,-.2,.38,.34,.035,'#fff0ce')
      rect(-.18,-.18,.34,.29,.024,roof)
      rect(-.15,-.15,.28,.035,.01,'#ffffff66')
      rect(.015,-.03,.1,.096,.012,'#32485866')
      rect(.005,-.05,.1,.09,.012,'#ffedcb')
      for(let q=0;q<4;q++)rect(-.16+q*.087,.14,.046,.026,.004,'#a6dcff')
    }
    for(let k=0;k<6;k++){
      const a=rand()*6.28,r=.18+rand()*.105,u=Math.cos(a)*r,v=Math.sin(a)*r,b=.04+rand()*.052
      dot(u+.018,v+.03,b,'#37696c66');dot(u,v,b,'#297c63')
      dot(u-.006,v-.016,b*.88,rand()<.5?'#48ab70':'#60b962')
      dot(u-b*.3,v-b*.44,b*.42,'#a4d96e')
    }
    pen.restore()
  }
  function roads(horizontal){
    for(let i=.5;i<(horizontal?R:C);i++){
      pen.beginPath()
      const extra=(horizontal?W/sx:H/sy)
      for(let k=-extra;k<extra+(horizontal?C:R);k+=.048)
        pen.lineTo(...(horizontal?project(k,i):project(i,k)))
      pen.stroke()
    }
  }
  for(const [w,color] of [[.36,'#53947a'],[.33,'#ebddbd'],[.277,'#455469'],[.243,'#657285'],[.226,'#414e60'],[.012,'#fff1c3aa']]){
    if(w<.02)pen.setLineDash([S*.085,S*.075])
    pen.lineWidth=S*w;pen.strokeStyle=color
    roads(true);roads(false)
  }
  pen.setLineDash([])
  targets=[]
  for(const l of g.lights){
    const [x,y]=project(l.x,l.y)
    dot(x,y,S*.137,'#414e60')
    for(const dir of ['h','v']){
      const h=dir==='h'
      const [u,v]=project(l.x-(h?.14:0),l.y-(h?0:.14))
      const angle=Math.atan2(y-v,x-u)
      pen.save();pen.translate(u,v);pen.rotate(angle)
      rect(-S*.009,-S*.098,S*.018,S*.196,1,'#fff6d9')
      pen.restore()
      const rad=Math.max(12,Math.min(26,S*.117))
      const tx=Math.max(rad+1,Math.min(W-rad-1,x+(h?-.245:.218)*S)),ty=Math.max(rad+1,Math.min(H-rad-1,y+(h?.218:-.245)*S))
      targets.push({l,dir,angle,rad,x:tx,y:ty})
    }
  }
  ctx.setTransform(d,0,0,d,0,0)
}
function paint(g,t){
  if(!project)return
  pen=ctx
  ctx.drawImage(city,0,0,W,H)
  for(const car of g.cars){
    const {x,y,wait,dir}=car
    const [u,v]=project(x,y),[a,b]=project(x+(dir==='h'?.01:0),y+(dir==='v'?.01:0))
    ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan2(b-v,a-u))
    ctx.scale(S/100,S/100)
    const color=wait>=21.999?'#050609':wait>=15?'#ff534a':wait>=8?'#ffce38':'#51f797'
    if(wait>=15)dot(0,0,12+2*Math.sin(t*.012),'#ff403d88')
    rect(-10,-5.9,20,11.8,3,ink)
    rect(-9,-5,18,10,2.3,color)
    rect(2,-4,3,8,1,'#234359')
    rect(-6,-3.8,1.8,7.6,.8,'#234359')
    for(const i of [-4,2])rect(7,i,1.8,2,.5,'#fffddd')
    ctx.restore()
  }
  for(const q of targets){
    const on=q.l[q.dir]
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.angle)
    ctx.scale(q.rad/20,q.rad/20)
    dot(0,2,20,ink);dot(0,0,19,ink);dot(0,0,15.8,on?'#43f89c':'#ff625d')
    ctx.strokeStyle=on?ink:'white';ctx.lineWidth=3.5;ctx.lineJoin=ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.moveTo(1,-7);ctx.lineTo(8,0);ctx.lineTo(1,7);ctx.stroke()
    ctx.restore()
  }
  if(g.hit){
    const [x,y]=project(g.hit.x,g.hit.y)
    ctx.strokeStyle='#ffde61';ctx.lineWidth=4
    ctx.beginPath();ctx.arc(x,y,S*.18+4*Math.sin(t*.018),0,Math.PI*2);ctx.stroke()
    if(g.state==='crash')for(let i=0;i<13;i++){
      const r=(.18+(t%650)/2200)*S
      dot(x+r*Math.cos(i*2.4),y+r*Math.sin(i*2.4),3,i%2?'#ff7742':'#fff5b3')
    }
  }
}


