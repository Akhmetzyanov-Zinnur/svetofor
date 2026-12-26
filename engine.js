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
      for(let i=0;i<3;i++)this.add(r,r.stops[0].s-24-i*16)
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
        let reverse=this.rand()<.5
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
        // Join neighbouring legs with a continuous hairpin along the outside.
        if(i+1<lanes.length&&(h ? (level%3!==1&&i===level%2) : (i===0||this.rand()<.55))){
          const edge=reverse?56:span-56
          leg(start,edge)
          const a=lanes[i],b=lanes[i+1]
          for(let j=1;j<=96;j++){
            const t=Math.PI*j/96
            const lateral=a+(b-a)*(1-Math.cos(t))/2
            const axial=edge+(reverse?-1:1)*(h?19:33)*Math.sin(t)
            r.point(...(h?warp(axial,lateral):warp(lateral,axial)))
          }
          i++;reverse=!reverse
          leg(edge,start)
        }else leg(start,span-start)
      }
    }
  }
  add(r,s){
    this.cars.push({r,dir:r.dir,s,old:s,wait:0,speed:0,next:0})
  }
  step(dt){
    if(this.state!=='play')return
    this.timer-=dt
    if(this.timer<=0&&this.cars.length+this.done<this.total){
      if(!this.burst){
        this.source=this.routes[Math.floor(this.rand()*this.routes.length)]
        this.burst=3+Math.floor(this.rand()*3)
      }
      if(!this.cars.some(c=>c.r===this.source&&c.s<16)){
        this.add(this.source,0)
        this.burst--;this.timer=this.burst ? .31 : Math.max(.45,2.1-this.level*.033)
      }
    }
    const heads=new Map(),occupied=new Map()
    for(const c of this.cars){
      const r=c.r,front=heads.get(r)??Infinity
      const stop=r.stops[c.next]
      let limit=front-16
      if(stop){
        if(!stop.l[c.dir]||front<stop.s+36)limit=Math.min(limit,stop.s-24)
        else if(c.s>=stop.s-24-.001)c.next++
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
        if(other&&other!==c.dir){this.state='crash';this.hit=cross.l;return}
        occupied.set(cross.l,c.dir)
      }
    }
    this.cars=this.cars.filter(c=>{
      if(c.s<c.r.length)return true
      this.done++;return false
    })
    if(this.done===this.total)this.state='win'
  }
}
if(typeof module!=='undefined')module.exports=Traffic


