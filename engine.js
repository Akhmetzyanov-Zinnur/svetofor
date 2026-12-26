class Traffic {
  constructor(level, coop) {
    this.level=level
    this.coop=coop
    const stages=[[1,2],[1,3],[2,2],[2,3],[2,4],[3,3],[3,4],[3,5],[4,4],[4,5]]
    const [a,b]=stages[[2,4,7,11,16,21,28,35,42,50].findIndex(n=>level<=n)]
    this.cols=coop?Math.max(3,b):a
    this.rows=coop?Math.max(2,a):b
    this.lights=Array.from({length:this.cols*this.rows},(_,i)=>({
      x:i%this.cols+.5,y:Math.floor(i/this.cols)+.5,h:false,v:false
    }))
    this.total=10+4*(level-1)
    this.done=0
    this.state='play'
    this.timer=1.8
    this.cars=[]
    this.add(0,.265)
    this.add(this.rows,.265)
    this.seed=level*3571
  }
  add(lane,pos){
    const h=lane<this.rows
    this.cars.push({lane,dir:h?'h':'v',x:h?pos:lane-this.rows+.5,y:h?lane+.5:pos,wait:0})
  }
  step(dt){
    if(this.state!=='play')return
    this.timer-=dt
    if(this.timer<=0 && this.done+this.cars.length<this.total){
      this.seed=this.seed*16807%2147483647
      const n=this.rows+this.cols
      for(let i=0;i<n;i++){
        const lane=(this.seed+i)%n
        if(this.cars.some(c=>c.lane===lane&&(c.dir==='h'?c.x:c.y)<.14))continue
        this.add(lane,-.09)
        this.timer=(1.65-.014*this.level)*3/n
        break
      }
    }
    const heads=[]
    for(const c of this.cars){
      const h=c.dir==='h', k=h?'x':'y', p=c[k]
      const j=Math.ceil(p-.265-1e-7)
      const light=j<(h?this.cols:this.rows)?this.lights[h?c.lane*this.cols+j:j*this.cols+c.lane-this.rows]:null
      let next=Math.min(p+.55*dt,(heads[c.lane]??Infinity)-.22)
      if(light&&(!light[c.dir] || heads[c.lane]<j+.89))next=Math.min(next,j+.265)
      heads[c.lane]=c[k]=Math.max(next,p)
      c.wait=next-p<1e-7?c.wait+dt:Math.max(0,c.wait-4*dt)
      if(c.wait>=22-1e-8){this.hit=c;this.state='timeout';return}
    }
    for(const a of this.cars)if(a.dir==='h'){
      for(const b of this.cars)if(b.dir==='v'&&Math.abs(a.x-b.x)<.1425&&Math.abs(a.y-b.y)<.1425){
        this.state='crash'
        this.hit={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
        return
      }
    }
    this.cars=this.cars.filter(c=>{
      if(c.x<=this.cols+.09&&c.y<=this.rows+.09)return true
      this.done++
      return false
    })
    if(this.done===this.total)this.state='win'
  }
}
if(typeof module!=='undefined')module.exports=Traffic

