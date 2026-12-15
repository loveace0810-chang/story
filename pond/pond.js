'use strict'
const $=id=>document.getElementById(id),pond=$('pond'),layer=$('layer'),modal=document.querySelector('dialog'),msg=$('message'),actions=$('actions')
document.body.insertAdjacentHTML('afterbegin',defs)
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const places=['水草隧道','白鷺鷥淺灘','大石頭','柳樹下','荷葉池']
const names=['蜻蜓','小蝦子','螺螄','小螃蟹','青蛙','蝌蚪','小鴨子','鴨媽媽','烏龜媽媽','白鷺鷥','魚媽媽','阿力']
const badges=['捉迷藏高手','小小畫家','熱心小幫手','拼圖小達人','細心小畫家','泡泡高手','池塘探險家','小小觀察家','幸福一家人']
const stickers=new Set(),earned=new Set(),shown=new Set(),keys=new Set(),voice=new Audio()
let pops=0,muted=false,ac,age=0,song=0,beat=0,notice=0,state,zone,mode,level,flies,ducks,found,variants,seen,photo
let player,goal,pointer,idle=0,focusId='',after,delay=0,wrong=0
const saveKey='pond.album.v2'
try{
 const saved=JSON.parse(localStorage.getItem(saveKey)||'{}')
 for(const i of saved.stickers||[])if(names[i])stickers.add(i)
 for(const i of saved.earned||[])if(badges[i])earned.add(i)
 pops=clamp(+saved.pops||0,0,20)
}catch{}
function saveAlbum(){
 try{localStorage.setItem(saveKey,JSON.stringify({stickers:[...stickers],earned:[...earned],pops:Math.min(20,pops)}))}catch{}
}
function audioStart(){
 if(window.AudioContext&&!muted){ac??=new AudioContext();ac.resume()}
}
document.addEventListener('pointerdown',audioStart,true)
function tone(freq=620,end=1050,duration=.19,gain=.055){
 if(!ac||muted||modal.open)return
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.value=gain;g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(ac.destination);o.start();o.stop(t+duration)
}
const clipPath=key=>'voice/'+key+'.mp3?v=el1'
function say(key){
 voice.onended=null
 voice.pause()
 if(muted||!lines[key])return
 voice.src=clipPath(key);voice.play().catch(()=>{})
}
let spoken=''
function tell(key,play=true){
 spoken=key;msg.textContent=lines[key]||key;idle=age+8
 if(play)say(key)
}
function toast(text){
 $('toast').textContent=text;notice=age+2

}
function medal(n){
 if(earned.has(n))return
 earned.add(n);saveAlbum();toast('★ '+badges[n]);tone(470,1240,.6)
}
function collect(n){
 if(stickers.has(n))return
 stickers.add(n);saveAlbum();tone();toast('圖鑑　'+names[n])
 const el=document.createElement('div')
 el.className='reward';el.innerHTML=art(n);$('world').append(el)
 el.animate([{scale:.3,opacity:0},{scale:1,opacity:1,offset:.4},{translate:'-50% -120%',opacity:0}],1500).onfinish=()=>el.remove()
 if(names.slice(0,11).every((_,i)=>stickers.has(i)))medal(6)
}
function button(root,text,fn,cls=''){
 const b=document.createElement('button');b.textContent=text;b.className=cls
 b.onclick=()=>{if(!b.disabled){tone(430,680,.11);fn()}}
 root.append(b);return b
}
function choices(...items){
 actions.replaceChildren()
 for(const [text,fn,role] of items)button(actions,text,fn,role)
}
function cancel(){
 pointer=null;keys.clear();goal=null
 if(player)player.vx=player.vy=0
 document.querySelector('.dragcopy')?.remove()
}
function updateMemory(){
 const b=$('memory')
 if(b.dataset.level===String(level))return
 b.dataset.level=level;b.innerHTML=fish(level)+'回憶泡泡'
}
function clear(){
 document.querySelectorAll('.reward').forEach(el=>el.remove())
 cancel();after=null;choices();layer.classList.remove('success');layer.replaceChildren();layer.hidden=true
 $('map').hidden=true;$('advance').hidden=true;$('memory').disabled=false
 updateMemory()
 $('memory').onclick=memory
 focusId='';idle=age+8
}
function wait(seconds,fn){after=fn;delay=age+seconds}
function talk(queue,done){
 cancel();mode='talk';focusId=''
 pond.querySelectorAll('.pointer').forEach(el=>el.remove())
 pond.querySelectorAll('.guide').forEach(el=>el.classList.remove('guide'))
 $('advance').hidden=false
 $('advance').onclick=advance
 function advance(){
  if(mode!=='talk'||modal.open)return
  if(!queue.length){
   $('advance').hidden=true;$('advance').onclick=null
   done();return
  }
  tell(queue.shift());choices(['繼續 ›',advance])
 }
 advance()
}
function shuffled(a){
 for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function start(){
 crossing=null;flight=null;flightPath=shuffled([0,1,2]);returning=false;
 state=0;level=0;flies=0;found=new Set();seen=new Set();shown.clear()
 ducks=shuffled([0,1,2,3,4]).slice(0,3)
 variants=shuffled(['yellow','tiny','plain','one','mom']);photo=false
 swim(0,true)
 tell('intro');if(muted)msg.textContent=lines.swim
 voice.onended=()=>{voice.onended=null;if(mode==='swim'&&!state&&!modal.open)tell('swim')}
}
const unlocked=()=>[0,0,0,1,2,2,3,3,4,4,4][state]
function pos(el,x,y){el.style.left=x+'%';el.style.top=y+'%'}
// Reuse actors in the same pond. Keep their decoded images and animation timelines.
let retained=null
function place(id,x,y,size,html,fn,label,cls=''){
 const tag=fn?'button':'div'
 let el=retained?.get(id)
 const reuse=el?.localName===tag
 if(reuse)retained.delete(id)
 else el=document.createElement(tag)
 if(!reuse||id!=='player'&&!id.startsWith('bub'))el.className=(fn?'obj':'decor')+' '+cls
 el.id=id
 if(el.artwork!==html){el.innerHTML=html;el.artwork=html}
 el.style.setProperty('--size','min('+size+'cqw,'+(size*1.36)+'cqh)')
 pos(el,x,y);if(!reuse)(staging||pond).append(el)
 if(fn){
  el.setAttribute('aria-label',label)
  el.onclick=()=>{
   if(mode!=='swim'||modal.open||!el.isConnected)return
   if(id==='gate'||id==='family')return fn(el)
   if(id.startsWith('bub')||id==='ali'){fn(el);return}
   const near={mom:21,duck:0,egret:21,turtle:23,grass:22,family:24,friend:22}[id]??(id.startsWith('fish')?17:0)
   const side=x>50?-1:1
   approach(x+side*near,Math.max(41,y),()=>{if(el.isConnected){
    if(near){player.dir=-side;$('player').style.scale=side+' 1'}
    fn(el)
   }})
  }
 }
 return el
}
function petals(x,y,n=6){
 for(let i=0;i<n;i++){
  const f=document.createElement('i');f.className='foam'
  pos(f,x+Math.random()*9-4.5,y+Math.random()*8-4);pond.append(f)
  f.onanimationend=()=>f.remove()
 }
}
const hand='<svg viewBox="0 0 48 56"><path d="M16 32V8a4 4 0 0 1 8 0v15c1-5 8-5 8 0 2-4 7-2 7 2 4-2 7 1 7 5v7q-1 8-7 15H19L4 32c-3-6 3-10 7-5Z" fill="#fff9e6" stroke="#155a55" stroke-width="3"/></svg>'
function guide(id,key){
 if(staging)return
 focusId=id
 // A refreshed scene can change the target without changing the instruction.
 const prompt='guide:'+key
 const play=key!=='swim'&&!shown.has(prompt)
 tell(key,play)
 if(play)shown.add(prompt)
 if(id!=='mom'&&id!=='family'&&id!=='gate'&&id!=='homeGate')return
 showHand(id)
}
function showHand(id){
 if(!$(id)||shown.has(id+state))return
 shown.add(id+state)
 const tip=document.createElement('div');tip.innerHTML=hand;tip.className='pointer'
 pos(tip,clamp(parseFloat($(id).style.left),6,86),clamp(parseFloat($(id).style.top),10,78))
 pond.append(tip);tip.animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],2700).onfinish=()=>tip.remove()
}
function findable(id,n,x,y,cover='',size=16){
 place(id,x,y,size,cover||art(n),el=>{
  if(cover)el.innerHTML=art(n)
  collect(n);petals(x,y)
  if(n!==4)el.animate([{translate:'-50% -50%'},{translate:'-50% -94%',rotate:'14deg'},{translate:'-50% -50%'}],700)
  if(n===4)el.animate([{translate:'-50% -50%'},{translate:'20% -135%'},{translate:'60% 115%',opacity:0}],1050).onfinish=()=>{el.innerHTML=pic('pad');petals(x+8,38)}
  say('s'+n)
 },names[n])
}
function swim(z,enter=false,beforeTravel=[]){
 const same=!enter&&z===zone&&!!$('player')
 clear();mode='swim';zone=z
 if(same){
  pond.querySelectorAll('.pointer').forEach(el=>el.remove())
  retained=new Map([...pond.children].filter(el=>el.id&&el.id!=='place').map(el=>[el.id,el]))
 }else{
  pond.replaceChildren();pond.dataset.zone=z
 }
 try{renderZone(z,enter,beforeTravel)}
 finally{
  retained?.forEach(el=>el.remove())
  retained=null
 }
}
function placeTitle(z){
 const title=document.createElement('div');title.id='place';title.textContent=places[z];pond.append(title)
}
function renderActors(z){
 if(z===0)tunnel()
 if(z===1){
  shallowsActors()
  if(state===3)guide('egret','askBird')
 }
 if(z===2)rockDucks()
 if(z===3){
  findable('snail',2,20,87,'',11);findable('prawn',1,14,48,'',11);findable('littleCrab',3,46,85,'',12)
  const t=place('turtle',73,63,32,art(8),()=>state===7?talk(['ask','detail'],()=>work(['spot','line1','line2','wag'][level-3])):say('s8'),'烏龜媽媽')
  t.hidden=state===6
  if(state===6){
   for(const [i,x,y] of [[0,19,72],[1,75,66],[2,48,88]]){
    place(i===1?'grass':'clump'+i,x,y,32,(i===1?'<span class="peek">'+art(8)+'</span>':'')+pic('reeds'),el=>{
     if(i===1)return openGrass()
     el.style.width='11cqmin';el.innerHTML=art(i===0?1:3);collect(i===0?1:3);petals(x,y)
    },'水草','clump')
   }
   guide('grass','findT')
  }else if(state===7)guide('turtle','askTurtle')
 }
 if(z===4){
  findable('frog',4,15,30,pic('pad'),17);findable('tadpole',5,34,89,'',11)
  place('bigLeaf',62,30,37,pic('pad'),()=>{if(state===8){state=9;swim(4)}else tone()},'最大的荷葉','leaf')
  if(state===8)guide('bigLeaf','leaf')
  if(state===9){
   if(!staging)approach(49,77)
   variants.forEach((type,i)=>{
    const [x,y]=[[18,47],[48,51],[81,45],[22,71],[77,73]][i]
    place('fish'+i,x,y,29,fish(6,type),()=>inspect(type),'大魚 '+(i+1),'candidate '+(seen.has(type)?'seen':''))
   })
   guide('fish0','look')
  }
 }
}
function renderZone(z,enter,beforeTravel){
 if(z<4){
  const assets=z===0?['pond1','egret','shrimp','reeds']:['pond'+(z+1)]
  for(const name of assets){const pre=new Image();pre.src=name+'.webp'}
 }
 if(enter||!player)player={x:[17,19,74,23,47][z],y:[66,62,75,54,80][z],vx:0,vy:0,dir:1}

 if(!$('place'))placeTitle(z)

 place('player',player.x,player.y,19,fish(6,'kid'))
 renderActors(z)
 if(beforeTravel.length){
  talk(beforeTravel,()=>swim(z))
  return
 }
 if(state>=10){
  $('map').hidden=!photo
  const [mom,...kids]=familyPositions(z)
  place('family',...mom,31,fish(),()=>photo?crossPond(5,1,'photo'):rejoin(),'魚媽媽')
  kids.forEach((point,k)=>place('sib'+k,...point,14,fish(6,'kid')))
  if(!photo)guide('family','back')
  else tell('free')
 }else if(zone<unlocked()){
  const [x,y]=[[89,48],[14,72],[84,57],[13,64]][z]
  place('gate',x,y,14,'<b>'+(x>50?'›':'‹')+'</b>',()=>crossPond(zone+1,x>50?1:-1),places[zone+1],'gate')
  // Optional musical trail. Each note can be reached by steering or tapping.
  const trails=[[[38,66],[56,75],[72,61]],[[54,57],[43,70],[28,63]],[[54,44],[65,57],[76,70]],[[53,54],[39,47],[24,59]]]
  for(const [i,[a,b]] of trails[z].entries()){
   place('note'+i,a,b,10,'<span>♪</span>',el=>playNote(el,i,a,b),'音符泡泡','note')
  }
  guide('gate','travel'+(z+1))
 }
}
function openGrass(){
 if(state!==6||zone!==3)return
 state=7;swim(3);$('turtle').animate([{translate:'-15% -15%',opacity:0},{translate:'-50% -50%',opacity:1}],800)
}

function playNote(el,i,x,y){
 if(!el.isConnected)return
 el.remove();petals(x,y)
 const pitch=[523,659,784][i]
 tone(pitch,pitch,.52,.08)
 pops++;saveAlbum();if(pops>=20)medal(5)
 if(!pond.querySelector('.note')){
  for(let j=0;j<9;j++)petals(12+j*9,50+Math.sin(j)*12,2)
  $('gate')?.animate([{scale:1},{scale:1.3},{scale:1}],750)
 }
}

function shallowsActors(){
  findable('shrimp',1,32,81,'',11)
  place('egret',70,52,42,art(9),el=>{
   if(state!==3)return say('s9')
   el.animate([{rotate:'-8deg'},{rotate:'0deg'}],800)
   talk(['ask','egret'],()=>work('paint'))
  },'白鷺鷥','wader')
}


// Move the two banks under the same school, then enable the destination controls.
let crossing=null,staging=null
const homeFormation=[[24,51],[12,68],[27,81],[44,87]]
function familyPositions(z){
 if(!photo)return [[68,48],[14,68],[30,78],[47,83]]
 const mom=[[70,54],[36,49],[72,48],[70,45],[32,53]][z]
 const kids=z===2?[[51,52],[56,72],[85,86]]:[[32,80],[50,74],[70,85]]
 return [mom,...kids]
}
function crossPond(dest,dir,kind='explore'){
 if(crossing)return
 clear();mode='crossing'
 const swimmer=$('player'),school=[]
 const home=kind==='home'
 const arriving=home&&dest===0?5:dest
 const landing=home?[49,62]:dest===1?[clamp(player.x+18,34,49),59]:
   [[18,66],[38,59],[73,71],[24,58],[66,65],[20,75]][dest]
 if(photo&&kind==='explore')landing.splice(0,2,...[[16,59],[52,70],[73,70],[22,60],[76,62]][dest])
 if(dest===4&&state===9)landing.splice(0,2,49,77)
 if(home||photo){
  const formation=home?homeFormation:kind==='photo'?[[60,51],[39,79],[59,73],[79,79]]:
   familyPositions(dest)
  for(let i=0;i<4;i++){
   const el=$('trail'+i)||$(i?'sib'+(i-1):'family')
   const move=el.getAnimations().find(anim=>anim.id==='arrange')
   if(move){
    const {left,top}=getComputedStyle(el)
    move.cancel();pos(el,100*parseFloat(left)/pond.clientWidth,100*parseFloat(top)/pond.clientHeight)
   }
   el.id=home?'trail'+i:i?'sib'+(i-1):'family'
   el.inert=true
   el.style.scale=-dir+' 1'
   school.push({el,x:parseFloat(el.style.left),y:parseFloat(el.style.top),end:formation[i]})
  }
 }
 pond.querySelectorAll('.pointer,.gate,#place,.note').forEach(el=>el.remove())
 const outgoing=document.createElement('div'),incoming=document.createElement('div')
 outgoing.className='pan-bank upstream';incoming.className='pan-bank downstream'
 outgoing.style.backgroundImage='url(pond'+pond.dataset.zone+'.webp)'
 incoming.style.backgroundImage='url(pond'+arriving+'.webp)'
 incoming.style.setProperty('--side',dir===1?'right':'left')
 outgoing.inert=incoming.inert=true
 for(const el of [...pond.children])if(el!==swimmer&&!school.some(f=>f.el===el)){
  if(el.id==='friend')el.id='leavingFriend'
  outgoing.append(el)
 }
 pond.append(outgoing,incoming)
 staging=incoming
 try{
  if(home){if(dest)placeFriend(dest)}
  else if(kind!=='photo')renderActors(dest)
 }finally{staging=null}
 swimmer.classList.add('fast')
 player.dir=dir;swimmer.style.scale=-dir+' 1'
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 crossing={outgoing,incoming,swimmer,school,dir,dest,arriving,kind,landing,x:player.x,y:player.y,start:age,duration:reduced ? .28 : 2.25,bubbleAt:age}
 if(home){returning=true;msg.textContent=dest?'一起游去找'+names[[0,9,7,8][dest]]+'！':'一起游回家！'}
 if(!home)msg.textContent=kind==='photo'?'一起拍張合照！':'游向'+places[dest]+'…'
 updateCrossing()
}
function updateCrossing(){
 const {outgoing,incoming,swimmer,school,dir,dest,arriving,kind,landing,x,y,start,duration}=crossing
 const t=clamp((age-start)/duration,0,1),camera=t*t*(3-2*t)
 outgoing.style.transform='translateX('+(-dir*88*camera)+'%)'
 incoming.style.transform='translateX('+(dir*88*(1-camera))+'%)'
 incoming.style.setProperty('--blend',Math.min(12,88*(1-camera))+'%')
 const lead=kind==='home'?3:(x-landing[0])*dir>0 ? -Math.min(19,Math.abs(x-landing[0])*.38+5) : 5
 player.x=x+(landing[0]-x)*camera+dir*lead*Math.sin(Math.PI*t)**2
 const arc=kind==='home'&&dest===3?8:-5
 player.y=y+(landing[1]-y)*camera+arc*Math.sin(Math.PI*t)
 pos(swimmer,player.x,player.y)
 swimmer.style.rotate=(-9*dir*Math.cos(Math.PI*t))+'deg'
 school.forEach(({el,x,y,end},i)=>{
  const progress=camera-.09*Math.sin(Math.PI*camera)*(i%2)
  const lift=i===0&&kind==='home'? -7 : i%2?3:-3
  pos(el,x+(end[0]-x)*progress,y+(end[1]-y)*progress+Math.sin(Math.PI*t)*lift)
 })
 if(age>=crossing.bubbleAt&&duration>1){
  petals(player.x-dir*8,player.y,1);crossing.bubbleAt=age+.15
 }
 if(t<1)return
 outgoing.remove();pond.dataset.zone=arriving
 incoming.replaceWith(...incoming.children)
 swimmer.classList.remove('fast');swimmer.style.rotate='0deg'
 school.forEach(({el})=>el.inert=false)
 crossing=null;zone=dest
 if(kind==='home')arriveHomeward(dest)
 else if(kind==='photo')finish()
 else swim(dest)
}
