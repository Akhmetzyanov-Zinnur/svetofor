// Routes are sampled once, then addressed by distance, in a 400 × 700 field.
class Route {
  constructor(dir){
    this.dir=dir
    this.points=[]
    this.stops=[]
    this.length=0
  }
  point(x,y){
    const last=this.points.at(-1)
    if(last)this.length+=Math.hypot(x-last.x,y-last.y)
    this.points.push({x,y,s:this.length})
  }
  at(s){
    let a=0,b=this.points.length-1
    while(b-a>1){
      const m=(a+b)>>1
      if(this.points[m].s<s)a=m
      else b=m
    }
    const p=this.points[a],q=this.points[b],k=(s-p.s)/(q.s-p.s)
    return {x:p.x+k*(q.x-p.x),y:p.y+k*(q.y-p.y),angle:Math.atan2(q.y-p.y,q.x-p.x)}
  }
}
class Traffic{
  constructor(level,coop){
    this.level=level;this.coop=coop
    this.seed=3571*level+(coop?981:0)
    this.total=26+4*(level-1)
    this.cars=[];this.done=0;this.timer=.6
    this.state='play';this.routes=[];this.lights=[]
    this.build()
    for(const r of this.routes){
      for(let i=0;i<2+(this.routes.indexOf(r)%2);i++)this.add(r,r.stops[0].s-24-i*16)
    }
    this.burst=0
  }
  rand(){return (this.seed=this.seed*16807%2147483647)/2147483647}
  build(){
    const level=this.level+(this.coop?8:0)
    const cols=level<10?2:level<34?3:4
    const rows=level<4?3:level<18?4:5
    const xs=Array.from({length:cols},(_,i)=>98+i*204/(cols-1)+(this.rand()-.5)*12)
    const ys=Array.from({length:rows},(_,i)=>122+i*456/(rows-1)+(this.rand()-.5)*34)
    const phase=this.rand()*6.28,shift=this.rand()*6.28
    // Two successive shears bend all routes together, preserving their intersections.
    const warp=(x,y)=>{
      const u=x+Math.min(1,Math.max(0,Math.min(x,400-x)/96))*((cols===4?24:35)*Math.sin(y/(57+level%6*6)+phase)+9*Math.sin(y/40+shift))
      const v=y+Math.min(1,Math.max(0,Math.min(y,700-y)/115))*(37*Math.cos(u/(58+level%5*6)+shift)+12*Math.sin(u/37+phase))
      const dx=u-200,dy=v-350
      const radius=Math.hypot(dx,dy)
      const twist=(level%2?1:-1)*(.45+.13*(level%5))*Math.max(0,1-radius/200)**2*2
      return [200+dx*Math.cos(twist)-dy*Math.sin(twist),350+dx*Math.sin(twist)+dy*Math.cos(twist)]
    }
    for(const y of ys)for(const x of xs){
      const [u,v]=warp(x,y)
      this.lights.push({x:u,y:v,h:false,v:false})
    }
    for(const h of [true,false]){
      const lanes=h?ys:xs,across=h?xs:ys,span=h?400:700
      const dir=h?'h':'v'
      for(let i=0;i<lanes.length;i++){
        const r=new Route(dir)
        this.routes.push(r)
        const reverse=(i+level+Number(h))%2===0
        const trace=(p,q)=>{
          const n=Math.ceil(Math.abs(q-p)/2)
          for(let j=1;j<=n;j++){
            const s=p+(q-p)*j/n
            r.point(...(h?warp(s,lanes[i]):warp(lanes[i],s)))
          }
        }
        const leg=(start,end)=>{
          let p=start
          for(let k=0;k<across.length;k++){
            const j=reverse?across.length-1-k:k
            trace(p,across[j]);p=across[j]
            r.stops.push({s:r.length,l:this.lights[h?i*cols+j:j*cols+i]})
          }
          trace(p,end)
        }
        const start=reverse?span+76:-76
        r.point(...(h?warp(start,lanes[i]):warp(lanes[i],start)))

        r.deadEnd=h&&(i+level)%3===1
        leg(start,r.deadEnd?(reverse?across[0]:across.at(-1)):span-start)
      }
    }
    for(const r of this.routes)for(const stop of r.stops){
      const out=this.routes.find(q=>q!==r&&q.stops.some(z=>z.l===stop.l))
      const index=out.stops.findIndex(z=>z.l===stop.l)
      const exit=out.stops[index]
      const delta=out.at(exit.s).angle-r.at(stop.s).angle
      stop.turn={out,index,exit,side:Math.sign(Math.sin(delta)),entry:stop,from:r}
    }
  }
  plan(c){
    const stop=c.r.stops[c.next]
    c.turn=null
    if(!stop||c.turned)return
    const required=c.r.deadEnd&&stop===c.r.stops.at(-1)
    if(required||(c.dir==='h'&&this.rand()<.32))c.turn=stop.turn
  }
  add(r,s){
    const c={r,dir:r.dir,s,old:s,wait:0,speed:0,next:0}
    this.plan(c)
    this.cars.push(c)
  }
  step(dt){
    if(this.state!=='play')return
    this.timer-=dt
    if(this.timer<=0&&this.cars.length+this.done<this.total){
      const free=this.routes.filter(r=>r!==this.source&&!this.cars.some(c=>c.r===r&&c.s<18))
      if(free.length){
        this.source=free[Math.floor(this.rand()*free.length)]
        this.add(this.source,0)
        this.timer=(.48+this.rand()*.79)*(1-this.level*.009)*(this.coop?1:1.15)
      }
    }
    this.cars.sort((a,b)=>b.s-a.s)
    const heads=new Map(),occupied=new Map()
    for(const c of this.cars){
      const r=c.r,front=heads.get(r)??Infinity
      const stop=r.stops[c.next]
      let limit=front-16
      if(stop){
        const m=c.turn
        const out=m?m.out:r,exit=m?m.exit:stop
        const after=out.stops[(m?m.index:c.next)+1]
        let blocked=false
        if(after){
          const count=this.cars.filter(o=>o!==c&&((o.r===out&&o.s>exit.s-23.999&&o.s<=after.s-23.999)||(o.maneuver&&o.maneuver.exit===exit))).length
          blocked=after.s-exit.s-24-count*16<15 && (!after.l[out.dir] || front<exit.s+36 || !!m)
        }
        if(!stop.l[c.dir]||blocked)limit=Math.min(limit,stop.s-24)
        else if(c.s>=stop.s-24-.001){
          c.next++;c.maneuver=c.turn;this.plan(c)
        }
      }
      const space=Math.max(0,limit-c.s)
      c.old=c.s
      c.speed=Math.min(59,c.speed+155*dt,Math.sqrt(360*space))
      c.s+=Math.min(space,c.speed*dt)
      heads.set(r,c.s)
      c.wait=c.s-c.old<1e-7?c.wait+dt:Math.max(0,c.wait-4*dt)
      if(c.wait>=22-1e-8){this.state='timeout';this.hit=r.at(c.s);return}
      const cross=r.stops[c.next-1]
      if(cross&&Math.abs(c.s-cross.s)<10.5){
        const other=occupied.get(cross.l)
        if(other&&other.dir!==c.dir){this.state='crash';this.hit=cross.l;this.pair=[other,c];return}
        occupied.set(cross.l,c)
      }
    }
    for(const c of this.cars){
      const m=c.maneuver
      if(!m||c.s<m.entry.s)continue
      const target=m.exit.s+c.s-m.entry.s
      const struck=this.cars.find(o=>o.r===m.out&&Math.abs(o.s-target)<13)
      if(struck){
        this.pair=[struck,c]
        this.hit=m.entry.l;this.state='crash';return
      }
      c.s=Math.min(target,...this.cars.filter(o=>o.r===m.out&&o.s>target).map(o=>o.s-16));c.old=Math.min(c.s,c.old+m.exit.s-m.entry.s)
      c.r=m.out;c.dir=m.out.dir;c.next=m.index+1
      c.turned=m;c.maneuver=null;c.turn=null
    }
    this.cars.sort((a,b)=>b.s-a.s);this.cars=this.cars.filter(c=>{
      if(c.s<c.r.length)return true
      this.done++;return false
    })
    if(this.done===this.total)this.state='win'
  }
}
if(typeof module!=='undefined')module.exports=Traffic








