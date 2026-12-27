const $=s=>document.querySelector(s)
const panel=$('article'),overlay=$('aside')
let prefs={solo:1,team:1,mode:'solo',sound:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('svetofor-v1')))}catch{}
function save(){try{localStorage.setItem('svetofor-v1',JSON.stringify(prefs))}catch{}}
let game,active=false,elapsed=0,last=0,finishTime=0
const audio=name=>{if(prefs.sound)sfx(name)}
function toggle(){
  prefs.sound=!prefs.sound
  save();audio('tap')
  $('#sound').textContent=soundText()
}
const soundText=()=>prefs.sound?'Звук ✓':'Без звука'
function button(text,fn,style=''){
  const b=document.createElement('button')
  b.textContent=text;b.className=style;b.disabled=!fn
  b.onclick=()=>{if(fn!==toggle)audio('tap');fn?.()}
  return b
}
function row(...buttons){
  const r=document.createElement('div');r.className='row';r.append(...buttons);return r
}
function dialog(title,desc,...buttons){
  active=false
  overlay.hidden=false
  panel.className=''
  panel.innerHTML='<h2>'+title+'</h2>'+(desc?'<p>'+desc+'</p>':'')
  panel.append(...buttons)
  overlay.scrollTop=0
}
function home(){
  document.body.className='home'
  game=new Traffic(12,true)
  for(const l of game.lights)l.h=true
  layout(game)
  const sound=button(soundText(),toggle)
  sound.onclick=()=>{toggle();sound.textContent=soundText()}
  dialog('','',button('Один игрок  ·  '+prefs.solo,()=>choose('solo'),'primary'),
    button('С друзьями  ·  '+prefs.team,()=>choose('team'),'secondary'),
    button('Выбор уровня',()=>levels(prefs.mode)),
    row(button('Как играть',()=>help(home)),sound))
  panel.className='menu'
  panel.querySelector('h2').remove()
  panel.insertAdjacentHTML('afterbegin','<h1><span class="lamps" aria-hidden="true"><i></i><i></i><i></i></span>Светофор</h1>')
}
function choose(mode){
  const go=()=>start(prefs[mode],mode)
  if(!prefs[mode+'help'])help(()=>{prefs[mode+'help']=true;go()},mode)
  else go()
}
function help(back,mode){
  dialog('Как играть', (mode==='team'?'Поверните телефон горизонтально и поделите карту между игроками. Можно нажимать одновременно.<br><br>':'')+
    'Жёлтый огонёк показывает сторону поворота. Стрелка на светофоре указывает направление потока. Коснитесь её, чтобы сменить сигнал. Зелёный открывает проезд, красный останавливает поток.<br><br>Закройте одно направление и дайте машинам проехать, прежде чем открыть другое. Столкновение завершит игру.<br><br>Через 8 секунд ожидания машина желтеет, через 15 краснеет, через 22 чернеет. Это проигрыш. Проведите все машины за край карты.',
    button(mode?'Поехали':'Понятно',back,'primary'))
}
function levels(mode){
  const grid=document.createElement('div');grid.className='grid'
  for(let i=1;i<=50;i++) grid.append(button(i,i<=prefs[mode]?()=>start(i,mode):null,i===prefs[mode]?'primary':''))
  dialog('Уровни','',row(...['solo','team'].map((m,i)=>button(i?'С друзьями':'Один игрок',()=>levels(m),mode===m?'secondary':''))),grid,button('В меню',home))
  grid.children[prefs[mode]-1].scrollIntoView({block:'nearest'})
}
function start(n,mode){
  prefs.mode=mode;save()
  document.body.className=''
  game=new Traffic(n,mode==='team')
  $('#stage').textContent='Уровень '+n
  $('#sound').textContent=soundText()
  finishTime=0;elapsed=0
  layout(game);resume()
}
function resume(){active=true;overlay.hidden=true;last=performance.now()}
function retry(){start(game.level,prefs.mode)}
function pause(){
  if(active)dialog('Пауза','',button('Продолжить',resume,'primary'),button('Заново',retry),button('Как играть',()=>help(()=>{active=true;pause()})),button('В меню',home))
}
function finish(){
  const n=game.level,win=game.state==='win'
  if(win){
    prefs[prefs.mode]=Math.max(prefs[prefs.mode],Math.min(50,n+1))
    save()
  }
  audio(game.state==='timeout' ? 'crash' : game.state)
  if(!win)navigator.vibrate?.(90)
  active=false
  game.impactTime=performance.now()
  finishTime=game.impactTime+(win ? 950 : 1850)
}
function results(){
  const n=game.level,win=game.state==='win'
  const title=win?(n===50?'Все дороги свободны!':'Уровень пройден!'):game.state==='crash'?'Авария!':'Пробка!'
  const desc=win?(n===50?'Все 50 уровней пройдены. ':'')+'Проехало машин — '+game.done:
    game.state==='crash'?'Дождитесь, когда перекрёсток освободится.':'Машина простояла 22 секунды.'
  dialog(title,desc,win&&n<50?button('Дальше  →',()=>start(n+1,prefs.mode),'primary'):button('Ещё раз',retry,'primary'),button('Уровни',()=>levels(prefs.mode)),button('В меню',home))
}
canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  e.preventDefault()
  const b=canvas.getBoundingClientRect()
  let best,dist=Infinity
  for(const q of targets){
    const d=Math.hypot(q.x-e.clientX+b.left,q.y-e.clientY+b.top)
    if(d<dist&&d<=Math.max(q.rad+9,S*20)){best=q;dist=d}
  }
  if(best){
    const {l,dir}=best
    l[dir]=!l[dir];best.changed=performance.now()
  }
})
$('#pause').onclick=pause
$('#sound').onclick=toggle
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('keydown',e=>{if(e.key==='Escape')pause()})
new ResizeObserver(()=>layout(game)).observe(canvas)
function frame(t){
  const demo=document.body.className==='home'
  if(active||demo){
    elapsed+=Math.min(.12,Math.max(0,(t-last)/1000))
    while(elapsed>=1/60){
      game.step(1/60)
      elapsed-=1/60
      if(demo){
        game.cars=game.cars.filter(c=>c.dir==='h'&&!c.r.deadEnd);for(const c of game.cars)c.turn=null
        game.done=0;if(game.source?.dir==='v')game.source=game.routes[0]
      }else if(game.state!=='play'){finish();break}
    }
    if(!demo)$('#score').textContent=game.done+' / '+game.total
  }
  last=t
  if(finishTime&&t>=finishTime){finishTime=0;results()}
  paint(game,t)
  requestAnimationFrame(frame)
}
home()
requestAnimationFrame(frame)
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})







