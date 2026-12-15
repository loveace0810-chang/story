
// Memory workshop: sample covered cells in illustration space instead of counting gestures.
const ctx=document.createElement('canvas').getContext('2d')
const colors=['#fb6728','#ffca28','#5cad52','#298acc','#9256b5','#fa709f']
let dots=[],outline=[],chosen=0,task,attempt=0
function work(kind){
 clear();mode='work';task=kind;layer.hidden=false;wrong=0;attempt=0
 const title={paint:'塗一塗',belly:'選肚子',tail:'選尾巴',spot:'畫黑斑',line1:'第一根鬍鬚',line2:'第二根鬍鬚',wag:'搖搖尾巴'}
 layer.innerHTML='<h2>'+title[kind]+'</h2><div id="board"></div><div id="choices"></div>'
 const box=$('board'),opts=$('choices')
 tell(kind)
 let extra=''
 const dashed='stroke="#184c54" stroke-width="2" stroke-dasharray="5 4"'
 if(kind==='paint'||kind==='spot'){
  const shape=new Path2D(kind==='paint'?bodyPath:spotPath)
  const belly=new Path2D(bellyPath)
  dots=[]
  for(let y=25;y<130;y+=2)for(let x=40;x<230;x+=2)
   if(ctx.isPointInPath(shape,x,y)&&!ctx.isPointInPath(belly,x,y))dots.push({x,y,c:-1})
  extra='<g id="ink" clip-path="url(#bodyMask)"></g>'+path(kind==='paint'?bodyPath:spotPath,'none',dashed)
  if(kind==='paint'){
   chosen=-1
   colors.forEach((c,i)=>{
    const b=button(opts,'',()=>{
     chosen=i;say('color'+i)
     for(const item of opts.children)item.setAttribute('aria-pressed',item===b)
     msg.textContent=lines['color'+i]+'，在魚身上塗一塗！'
    })
    b.setAttribute('aria-label',lines['color'+i]);b.style.background=c
   })
  }
  opts.insertAdjacentHTML('afterend','<output id="meter"><i></i><i></i><i></i><i></i><i></i></output>')
 }else if(kind.startsWith('line')){
  extra=path(whiskers[kind==='line1'?0:1],'none',dashed+' id="track"')+'<g id="ink"></g>'
 }else if(kind==='wag'){
  extra=path(tailPath,'none',dashed)
 }else{
  const belly=kind==='belly'
  extra=path(belly?bellyPath:tailPath,'none',dashed)
  for(const i of shuffled([0,1,2])){
   const b=button(opts,'',()=>choosePart(i),'piece')
   b.setAttribute('aria-label',(belly?['白肚子','黃肚子','粉紅肚子']:['大尾巴','小尾巴','藍尾巴'])[i])
   b.innerHTML=pieceArt(belly,i)
  }
 }
 box.innerHTML=fish(level,'mom',extra)

 if(kind.startsWith('line')){
  const p=$('track')
  dots=Array.from({length:24},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/23);return {x:q.x,y:q.y,c:-1}})
 }
 if(!['tail','belly'].includes(kind))choices(['提示',assist])
 demonstrate(kind)
}
function demonstrate(kind){
 if(shown.has(kind))return
 shown.add(kind)
 const tip=document.createElement('div')
 tip.className='pointer';tip.innerHTML=hand
 const paths={
  paint:[[23,55],[41,40],[54,46],[37,53]],
  spot:[[36,39],[48,40],[45,43]],
  line1:[[19,59],[9,56],[3,69]],line2:[[19,61],[11,72],[11,86]],
  wag:[[77,46],[93,46],[74,46]],belly:[[42,69],[42,69]],tail:[[84,51],[84,51]]
 }
 $('board').append(tip)
 const frames=paths[kind].map(([x,y])=>({left:x+'%',top:y+'%'}))
 const motion=tip.animate(frames,{duration:1450,iterations:2})
 motion.onfinish=()=>tip.remove()
 layer.addEventListener('pointerdown',()=>tip.remove(),{once:true})
}
function recall(key){
 tell(++attempt===1?'recall':key)
 if(attempt!==1)return
 const flash=document.createElement('div')
 flash.className='flash';flash.innerHTML=fish()
 layer.append(flash)
 flash.animate([{opacity:0,scale:.5},{opacity:1,offset:.15},{opacity:1,offset:.85},{opacity:0}],2300).onfinish=()=>flash.remove()
}
function choosePart(i){
 if(mode!=='work')return
 if(i===0)return solved()
 recall(task==='tail'?'remindTail':'remindBelly')
 $('board').animate([{translate:'0'},{translate:'-5%'},{translate:'0'}],460)
 $('board').querySelector('.tail').animate([{scale:1},{scale:.9},{scale:1}],{duration:160,iterations:3})
}
function updateInk(){
 const line=task.startsWith('line')
 const filled=dots.filter(p=>p.c===0).length/dots.length
 $('ink').innerHTML=dots.filter(p=>p.c>=0).map(p=>oval(p.x,p.y,line?2.7:1.6,line?2.7:1.6,task==='paint'?colors[p.c]:'#37333c')).join('')
 if($('meter')){
  const total=dots.filter(p=>p.c>=0).length/dots.length
  Array.from($('meter').children).forEach((el,i)=>{
   el.style.background=i<Math.ceil(filled*5)?'#ed7627':i<Math.ceil(total*5)?colors[chosen]:'#cee1dc'
  })
 }
 if(filled>=(task==='paint'?.83:line?.8:.65))solved()
}
function draw(e){
 const rect=$('board').getBoundingClientRect(),x=(e.clientX-rect.left)*300/rect.width,y=(e.clientY-rect.top)*180/rect.height
 if(task==='wag'){
  $('board').querySelector('.tail').style.transform='skewY('+clamp((pointer.x-e.clientX)*.3,-16,16)+'deg)'
  if(pointer.x>rect.left+rect.width*.57&&Math.abs(pointer.x-e.clientX)>rect.width*.1)solved()
  return
 }
 if(task==='paint'&&chosen<0){msg.textContent='先點下面的顏色！';return}
 const r=task==='paint'?12:task==='spot'?12:12
 const a=pointer.last||{x,y},dx=x-a.x,dy=y-a.y
 pointer.last={x,y}
 for(const p of dots){
  const k=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
  if(Math.hypot(p.x-a.x-k*dx,p.y-a.y-k*dy)<=r)p.c=task==='paint'?chosen:0
 }
 if(task==='paint'&&chosen!==0&&!pointer.recalled){pointer.recalled=true;recall('wrong')}
 updateInk()
}
function assist(){
 if(task==='wag')return solved()
 let left=Math.ceil(dots.length*.26)
 for(const p of dots)if(p.c!==0&&left>0){p.c=0;left--}
 updateInk()
}
function solved(){
 if(mode!=='work')return
 mode='reveal';cancel();choices()
 voice.pause();voice.onended=null;spoken=''
 if(task!=='wag')level++
 updateMemory()
 const swimming=task==='wag'
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const duration=swimming&&!reduced?2.95:1.55
 const result={
  paint:['橘紅色的身體',44,48],belly:['白白的肚子',43,69],tail:['大尾巴',81,49],
  spot:['背上的黑斑',43,36],line1:['第一根鬍鬚',10,59],line2:['第二根鬍鬚',11,80],
  wag:['媽媽游起來了！',80,50]
 }[task]
 const box=$('board')
 layer.querySelector('.flash')?.remove()
 layer.querySelector('h2').textContent=swimming?'回憶完成了！':'完成了！'
 msg.textContent=swimming?'看，媽媽搖著大尾巴游起來了！':result[0]+'，完成了！'
 layer.classList.add('success')
 $('memory').disabled=true
 // Reserve the controls' space so the drawing stays under the child's finger.
 $('choices').inert=true
 $('choices').style.visibility='hidden'
 if($('meter'))for(const dot of $('meter').children)dot.style.background='#14877a'
 box.innerHTML=fish(level)
 const finish={duration:duration*1000,fill:'forwards',easing:'ease-in-out'}
 const body=box.querySelector('svg')
 if(!reduced){
  const ring=document.createElement('span')
  ring.className='gleam'
  ring.style.left=result[1]+'%';ring.style.top=result[2]+'%'
  box.append(ring)
  ring.animate([{scale:.45,opacity:0},{scale:.85,opacity:1,offset:.32},{scale:1.35,opacity:0}],{duration:860,fill:'forwards'})
  if(swimming){
   box.classList.add('swimming')
   body.animate([
    {transform:'none'},
    {transform:'translate(17%,5%) scale(.60) rotate(5deg)',offset:.26},
    {transform:'translate(-1%,-10%) scale(.57) rotate(3deg)',offset:.57},
    {transform:'translate(-21%,3%) scale(.54) rotate(-5deg)',offset:.87},
    {transform:'translate(-22%,1%) scale(.54)'}
   ],finish)
   for(let i=0;i<9;i++){
    const bubble=document.createElement('i')
    bubble.className='wakeBubble'
    bubble.style.left=(87-i*4)+'%';bubble.style.top=(48+i%3*6)+'%'
    box.append(bubble)
    bubble.animate([{opacity:0,scale:.35},{opacity:.95,offset:.25},{opacity:0,translate:'3cqw -10cqmin',scale:1.4}],{duration:960,delay:560+i*155,fill:'both'})
   }
  }else body.animate([{scale:1},{scale:1.035},{scale:1}],650)
 }
 tone(523,659,.19)
 wait(.18,()=>{
  tone(784,1047,.36)
  wait(duration-.18,finishStep)
 })
 function finishStep(){
  if(task==='paint'){
   collect(9);medal(1);state=4
   swim(1,false,['stone','thanks'])
  }else if(task==='belly')work('tail')
  else if(task==='tail'){
   collect(7);medal(3);state=6
   swim(2,false,['shout','willow','realize','thanks'])
  }else if(task==='spot')work('line1')
  else if(task==='line1')work('line2')
  else if(task==='line2'){medal(4);work('wag')}
  else{
   collect(8);state=8
   swim(3,false,['lotus','thanks'])
  }
 }
}
function inspect(type){
 clear();mode='inspect';layer.hidden=false
 layer.innerHTML='<div class="solo">'+fish(6,type)+'</div>'
 layer.firstChild.animate([{scale:.35},{scale:1}],500)
 const compare=()=>{
  $('memory').onclick=memory
  mode='compare'
  layer.innerHTML='<div class="row"><div class="compare">回憶泡泡'+fish()+'</div><div class="compare">眼前的大魚'+fish(6,type)+'</div></div>'
  tell('match')
  const leave=()=>swim(4)
  choices(['是媽媽！',()=>{
   if(type!=='mom'){
    seen.add(type);talk([type],leave);return
   }
   collect(10);medal(7);state=10;layer.hidden=true
   pond.replaceChildren()
   place('mother',72,49,43,fish())
   place('child',20,55,24,fish(6,'kid')).style.scale='-1 1'
   talk(['mine','hug'],embrace)
  }],['再找找',leave,'back'])
 }
 $('memory').onclick=compare
 tell('compare')
 choices(['回憶泡泡',compare],['再找找',()=>swim(4),'back'])
}
function embrace(){
 mode='hug';choices();tell('heart')
 const h=place('heart',50,78,17,svg(heart),null)
 h.className='obj';h.setAttribute('role','button');h.tabIndex=0;h.setAttribute('aria-label','抱抱媽媽')
 const begin=()=>{
  if(mode!=='hug')return
  mode='reunion';h.remove();tone(420,850,.8)
  $('child').animate([{left:'20%'},{left:'41%'}],{duration:950,fill:'forwards'})
  $('mother').animate([{left:'72%'},{left:'66%'}],{duration:950,fill:'forwards'})
  for(let k=0;k<3;k++){
   const el=place('sibling'+k,15+k*14,68,15,fish(6,'kid'))
   el.animate([{left:'-10%'},{left:el.style.left}],1250)
  }
  wait(1,()=>{
   for(let k=0;k<5;k++)place('heart'+k,40+k*6,43,8,svg(heart)).animate([{translate:'-50% 0'},{translate:'-50% -280%',opacity:0}],{duration:1400,delay:k*125,fill:'forwards'})
   talk(['where','why','remember','yes'],()=>{
    place('fly',45,16,20,art(0),null,'','dragon').animate([{left:'95%'},{left:'45%'}],1000)
    talk(['together'],()=>{
    player={x:41,y:55,vx:0,vy:0,dir:1}
    swim(4)
    $('player').style.scale='-1 1'
   })
   })
  })
 }
 h.onpointerdown=begin;h.onclick=begin;h.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')begin()}
}
// Bring all four children home. The rest of the school trails the player's path.
let trail=[]
function followFamily(dt){
 const lead=trail[0]
 if(!lead||Math.hypot(lead.x-player.x,lead.y-player.y)>1){
  trail.unshift({x:player.x,y:player.y,dir:player.dir})
  if(trail.length>75)trail.pop()
 }
 for(let i=0;i<4;i++){
  const f=$('trail'+i),q=trail[(i+1)*11]
  if(!f||!q)continue
  const ease=Math.min(1,dt*7)
  pos(f,parseFloat(f.style.left)*(1-ease)+ease*q.x,parseFloat(f.style.top)*(1-ease)+ease*clamp(q.y+(i%2?7:-7),41,85))
  f.style.scale=-q.dir+' 1'
 }
}
function rejoin(stop=3){
 crossPond(stop,1,'home')
}
function arriveHomeward(stop){
 mode='swim';trail=[]
 if(stop){
  const pre=new Image()
  pre.src='pond'+(stop===1?5:stop-1)+'.webp'
  guide('friend','farewell')
  return
 }
 function cross(i){
  const [x,y]=[[65,79],[66,46],[86,67]][i]
  place('homeGate',x,y,16,svg(heart),el=>{
   el.remove();tone();petals(x,y)
   if(i<2)return cross(i+1)
   returning=false;photo=true;medal(8);finish()
  },'回家','homeGate')
  if(i===0)guide('homeGate','homeward');else{focusId='homeGate';idle=age+8}
 }
 cross(0)
}
function placeFriend(stop){
 const n=[0,9,7,8][stop]
 place('friend',stop===1?70:76,[0,52,33,63][stop],[0,42,24,30][stop],art(n),()=>{
  for(let i=0;i<4;i++){
   const el=$('trail'+i)
   el.style.scale='-1 1'
   const from={left:el.style.left,top:el.style.top}
   pos(el,...homeFormation[i])
   el.animate([from,{left:el.style.left,top:el.style.top}],{duration:460,easing:'ease-out',id:'arrange'})
  }
  $('player').style.scale='-1 1'
  talk(['bye'],()=>rejoin(stop-1));msg.textContent=names[n]+'，'+lines.bye
 },names[n],stop===1?'wader':stop===2?'surface':'')
}
function exploreAgain(){
 $('mother').id='family'
 $('group0').id='player'
 for(let i=0;i<3;i++)$('group'+(i+1)).id='sib'+i
 player={x:19,y:73,vx:0,vy:0,dir:1}
 crossPond(0,1)
}
function finish(){
 clear();mode='photo';pond.replaceChildren()
 pond.dataset.zone=5;place('fly',72,17,21,art(0),null,'','dragon')
 place('mother',60,51,46,fish())
 for(let k=0;k<4;k++)place('group'+k,19+20*k,73+k%2*6,18,fish(6,'kid')).style.scale=k<2?'-1 1':'1 1'
 tell('home')
 choices(['繼續探索',exploreAgain],['再玩一次',start],['回故事集',()=>location.href='../index.html','back'])
}
let resumeLine
function popup(title){
 if(!modal.open)resumeLine=voice.paused?'':spoken
 cancel();voice.pause();document.body.classList.add('paused')
 for(const anim of world.getAnimations({subtree:true}))anim.pause()
 modal.innerHTML='<button class="close back">關閉</button><h2>'+title+'</h2>'
 modal.firstChild.onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
}
modal.onclose=()=>{
 document.body.classList.remove('paused');idle=age+8
 if(resumeLine===spoken&&resumeLine)say(spoken)
 else if(!voice.src.endsWith('/'+clipPath(spoken)))voice.pause()
 resumeLine=''
 for(const anim of world.getAnimations({subtree:true}))if(anim.playState==='paused')anim.play()
}
function memory(){
 popup('回憶泡泡')
 modal.insertAdjacentHTML('beforeend','<div class="portrait">'+fish(level)+'</div><p>'+['媽媽在哪裡？','橘紅色','橘紅色、白肚子','橘紅色、白肚子、大尾巴','背上一塊黑斑','嘴旁一根鬍鬚','橘紅色、白肚子、大尾巴、黑斑、兩根鬍鬚'][level]+'</p><p>下一站　'+places[unlocked()]+'</p>')
 const key=level===6?'memory':'m'+level
 button(modal,'再聽一次',()=>say(key),'back');say(key)
}
$('map').onclick=()=>{
 if(mode!=='swim'||returning)return
 popup('池塘地圖')
 places.forEach((name,i)=>{
  const b=button(modal,(i===zone?'✓ ':'')+name,()=>{modal.close();crossPond(i,i>zone?1:-1)})
  b.disabled=i>unlocked()||i===zone
 })
}
$('album').onclick=()=>{
 popup('池塘圖鑑')
 const info=document.createElement('div');info.id='details';modal.append(info)
 const grid=document.createElement('div');grid.className='grid';modal.append(grid)
 names.forEach((name,i)=>{
  const open=stickers.has(i)
  const b=button(grid,'',()=>{
   info.textContent=lines['s'+i];say('s'+i)
   b.animate([{rotate:'-8deg'},{rotate:'8deg'},{rotate:'0deg'}],430)
  },open?'':'locked')
  b.disabled=!open;b.innerHTML=art(i)+(open?name:'？')
 })
 modal.insertAdjacentHTML('beforeend','<h2>徽章　'+earned.size+' / 9</h2>')
 const goals=['找三次蜻蜓','塗好橘紅色','找齊三隻小鴨','拼好肚子和尾巴','畫好黑斑和鬍鬚','戳泡泡　'+Math.min(20,pops)+' / 20','找到十一種動物','認出媽媽','全家回到家']
 badges.forEach((name,i)=>button(modal,(earned.has(i)?'★ ':'◇ ')+name,()=>toastBadge(i),earned.has(i)?'gold':''))
 function toastBadge(i){modal.querySelector('output').textContent=goals[i]}
 modal.insertAdjacentHTML('beforeend','<p><output></output></p>')
}
$('pause').onclick=()=>{
 popup('休息一下')
 modal.insertAdjacentHTML('beforeend','<small>Voice by elevenlabs.io</small>')
 button(modal,'繼續玩',()=>modal.close())
 if(mode==='swim'&&!returning&&unlocked()>0&&!photo)
  button(modal,'池塘地圖',()=>$('map').click())
 button(modal,'從頭玩',()=>{modal.close();start()},'back')
}
$('sound').onclick=()=>{
 muted=!muted;voice.pause();$('sound').textContent=muted?'靜音':'聲音'
 if(!muted){audioStart();say(spoken)}
}
