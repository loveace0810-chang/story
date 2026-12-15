// The boulder grows out of the left bank. Travel above its shoulder only when crossing it.
function floorAt(x){
 if(zone!==2||returning)return 91
 return x<36?45:x<55?45+(x-36)*46/19:91
}
function approach(x,y,fn){
 x=clamp(x,8,92);y=clamp(y,39,floorAt(x))
 const path=[]
 if(zone===2&&!returning&&((player.x>36&&x<36)||(player.x<36&&x>36))&&Math.max(player.y,y)>45)
  path.push({x:54,y:42})
 path.push({x,y,fn});goal=path
}
function water(e){
 const r=pond.getBoundingClientRect()
 return {x:clamp((e.clientX-r.left)*100/r.width,5,95),y:clamp((e.clientY-r.top)*100/r.height,39,91)}
}
const world=$('world')
let draggedButton=null
world.addEventListener('click',e=>{
 if(e.detail&&draggedButton?.contains(e.target)){e.preventDefault();e.stopPropagation()}
 draggedButton=null
},true)
world.onpointerdown=e=>{
 if(!e.isPrimary||modal.open||e.button!==0)return
 draggedButton=null
 const piece=e.target.closest('.piece')
 const object=e.target.closest('button')
 if(mode!=='swim'&&!(mode==='work'&&(piece||e.target.closest('#board'))))return
 if(mode==='work'&&!piece&&['belly','tail'].includes(task))return
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,piece,object,grass:object?.id==='grass'}
 e.target.setPointerCapture(e.pointerId)
 if(mode==='work'&&!piece)draw(e)
 if(mode==='swim'){goal=null;idle=age+8}
}
world.onpointermove=e=>{
 if(!pointer||pointer.id!==e.pointerId)return
 const drag=Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>7
 if(drag)pointer.drag=true
 if(mode==='work'&&pointer.piece){
  if(!pointer.drag)return
  let copy=document.querySelector('.dragcopy')
  if(!copy){copy=pointer.piece.cloneNode(true);copy.className='dragcopy';document.body.append(copy)}
  copy.style.left=e.clientX+'px';copy.style.top=e.clientY+'px'
 }else if(mode==='work')draw(e)
 else if(mode==='swim'&&drag&&!goal?.[0]?.fn){
  draggedButton=pointer.object
  if(pointer.grass)return openGrass()
  goal=[water(e)]
 }
}
world.onpointerup=e=>{
 if(!pointer||e.pointerId!==pointer.id)return
 const p=pointer;pointer=null
 if(p.piece&&p.drag){
  document.querySelector('.dragcopy')?.remove()
  const r=$('board').getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  const inside=Math.hypot(x-(task==='belly'?.42:.81),y-(task==='belly'?.69:.5))<.34
  const fn=p.piece.onclick;p.piece.onclick=null
  if(inside)fn()
  setTimeout(()=>p.piece.onclick=fn,350)
 }else if(mode==='swim'&&!p.grass){
  if(p.drag){if(!goal?.[0]?.fn)goal=null}
  else if(!p.object){const q=water(e);approach(q.x,q.y);petals(q.x,q.y,2)}
 }
}
world.onpointercancel=cancel
document.onkeydown=e=>{
 if(modal.open||mode!=='swim'||!e.key.startsWith('Arrow'))return
 e.preventDefault();goal=null;keys.add(e.key)
}
document.onkeyup=e=>keys.delete(e.key)
window.addEventListener('blur',cancel)
window.addEventListener('orientationchange',cancel)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal.open)$('pause').click()})
let last=0,breathe=0,angle=0,turn=0
function move(dt){
 const p=player,to=goal?.[0]
 let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
 if(to){dx=to.x-p.x;dy=to.y-p.y}
 const dist=Math.hypot(dx,dy)
 if(to&&dist<(to.fn?4:2.4)){
  goal.shift()
  if(to.fn){p.vx=p.vy=0;if(dx)p.dir=Math.sign(dx);$('player').style.scale=(-p.dir)+' 1';to.fn();return}
 }
 const velocity=dist?Math.min(42,to?dist*7:42)/dist:0
 p.vx+=(dx*velocity-p.vx)*Math.min(1,dt*10);p.vy+=(dy*velocity-p.vy)*Math.min(1,dt*10)
 p.x=clamp(p.x+p.vx*dt,8,92);p.y=clamp(p.y+p.vy*dt,39,floorAt(p.x))
 const el=$('player'),fast=Math.hypot(p.vx,p.vy)>8
 if(Math.abs(p.vx)>2)p.dir=Math.sign(p.vx)
 el.style.scale=(-p.dir)+' 1';el.style.rotate=clamp(p.vy*p.dir,-18,18)+'deg'
 el.classList.toggle('fast',fast);pos(el,p.x,p.y)
 if(fast){
  const a=Math.atan2(p.vy,p.vx),delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle))
  angle=a;turn+=delta
  if(Math.abs(turn)>5.8){
   for(let i=0;i<15;i++)petals(p.x+12*Math.cos(i*.42),p.y+12*Math.sin(i*.42),1)
   turn=0
  }
 }
 if(returning){
  followFamily(dt)
  const next=$('homeGate')||$('friend')
  if(next&&!to?.fn){
   const x=parseFloat(next.style.left),y=parseFloat(next.style.top)
   if(Math.hypot(p.x-x,p.y-y)<(next.id==='friend'?21:9)){
    next.click()
   }
  }
 }
 if(!returning&&!to?.fn&&(fast||pointer?.drag)){
  const targets=state===2?['fly']:state===5&&found.size<3?ducks.map(i=>'hide'+i):['gate']
  for(const id of targets){
   const item=$(id)
   if(item&&Math.hypot(p.x-parseFloat(item.style.left),p.y-Math.max(40,parseFloat(item.style.top)))<6){
    item.click();return
   }
  }
 }

 if(age>breathe){breathe=age+(fast?.16:2);petals(p.x+p.dir*(fast?-6:6),p.y,1)}
 if(zone===0&&!returning){
  for(const b of pond.querySelectorAll('.bubble'))if(Number(b.dataset.until)<age)b.hidden=false
  $('ali').hidden=pops<4||age%12>5
  if(fast&&!to?.fn)for(const b of pond.querySelectorAll('.bubble:not([hidden])')){
   if(Math.hypot(p.x-parseFloat(b.style.left),p.y-parseFloat(b.style.top))<6)b.click()
  }
 }
 if(fast)for(const el of pond.querySelectorAll('.note')){
  const x=parseFloat(el.style.left),y=parseFloat(el.style.top)
  if(Math.hypot(p.x-x,p.y-y)<7)playNote(el,+el.id.slice(4),x,y)
 }
 if(focusId&&age>=idle&&$(focusId)){
  $(focusId).classList.add('guide');showHand(focusId)
  const reminder='help:'+state+':'+spoken
  if(!shown.has(reminder)){shown.add(reminder);say('help')}
  idle=Infinity
 }
}
function frame(now){
 const dt=Math.min(.08,(now-last)/1000);last=now
 if(!modal.open&&!document.hidden){
  age+=dt
  if(age>notice)$('toast').textContent=''
  if(after&&age>=delay){const fn=after;after=null;fn()}
  if(mode==='crossing')updateCrossing()
  if(mode==='flight'&&flight)updateFlight()
  if(mode==='swim')move(dt)
  if(age>song&&mode!=='welcome'){
   const note=[262,330,392,494,440,392,330,294][beat++%8]
   tone(note,note,1,voice.paused?(state===3?.005:.012):.002)
   song=age+.74
  }
 }
 requestAnimationFrame(frame)
}
mode='welcome'
pond.innerHTML='<div class="welcome"><h1>小魚找媽媽</h1>'+fish(6,'kid')+'</div>'
msg.textContent='一起游進池塘，找找媽媽！'
$('memory').disabled=true
button(pond.firstChild,'開始探險',start)
requestAnimationFrame(frame)
