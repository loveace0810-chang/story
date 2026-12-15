'use strict'
const $=id=>document.getElementById(id),stage=$('stage'),bg=$('bg'),modal=$('modal'),hint=$('hint'),hud=$('hud')
const roundSeconds=15
const records=new Map()
const thresholds=[[3,6],[4,8],[3,6],[5,9],[3,6]]
function rating(i,score){
 const [two,three]=thresholds[i]
 return score>=three?3:score>=two?2:1
}
function finalSteps(){
 const bonus=Array.from(records,([i,s])=>rating(i,s)-1).reduce((a,b)=>a+b,0)
 return 16-Math.round(bonus*.4)
}
const assets=new Map()
function warm(...names){
 return Promise.all(names.map(name=>{
  if(!assets.has(name)){
   const image=new Image()
   image.src=name+'.webp'
   assets.set(name,image.decode().then(()=>image).catch(()=>{assets.delete(name);return null}))
  }
  return assets.get(name)
 }))
}
let lastSeason=0,waiting=false,sequence=0
function prepare(name,back){
 const serial=++sequence
 const files={
  room:$('rest')?['room','bedthings','extra','wake']:['room','sleep','bedthings'],
  race:['stadium','kids','friends','stride','sport','wake'],
  story:[back.split('.')[0]],park:['seasons','kit','stride','friends','sport'],
  result:['seasons','kit','stride','sport'],photos:['05','12','seasons'],
  demo:['kit','stride','sport','wake','friends','extra',back==='park'?'seasons':back==='trail'?'trail':'fields']
 }
 const needed=files[name]||[]
 waiting=needed.length>0
 $('world').classList.toggle('loading',waiting)
 if(!waiting)return
 warm(...needed).then(images=>{
  if(serial!==sequence)return
  if(images.includes(null)){
   $('loadmsg').textContent='圖片沒有載入，請再試一次。'
   $('controls').innerHTML=btn('reload','重新載入')
   return
  }
  waiting=false;last=performance.now();$('world').classList.remove('loading')
 })
}
const sports=['跳繩','足球','腳踏車','游泳','障礙跑'],seasons=['春天','夏天','秋天','冬天','春天']
const medals=[
 ['wake4','賴床剋星','叫醒阿力'],['things2','房間探險家','試過房間六種互動'],['stride4','跳繩小達人','連續跳五次'],['kit0','神射手','一輪踢進五球'],['sport0','單車高手','一輪撿六顆星星'],['sport3','小小游泳家','一輪撿六顆星星'],['kit3','障礙挑戰者','連續通過五個障礙'],['kit2','運動小英雄','完成五項運動'],['sport5','賽跑冠軍','決賽第一名']]
const earned=new Set(),eggs=new Set()
let gesture=null
let scene,round,clock=0,tick,action,held=false,paused=false,muted=false,last=0,notice=0,ac,beat=0,beatTime=0
const at=(x,y,body,id='',size=1,cls='')=>`<div id="${id}" class="at ${cls}" style="left:${x}%;top:${y}%;font-size:${size}em">${body}</div>`
const btn=(id,text,cls='')=>`<button class="${cls}" data-id="${id}">${text}</button>`
const pos=(id,x,y)=>{let el=$(id);if(x!=null)el.style.left=x+'%';if(y!=null)el.style.top=y+'%'}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const sprite=i=>'<span class="ali sprite s'+i+'"></span>'

const pig=()=>sprite(0)
const cell=(atlas,n)=>'<span class="ali sprite '+atlas+' s'+n+'"></span>'
const pose=(id,atlas,n)=>{
 const node=$(id).firstElementChild
 const cls='ali sprite '+atlas+' s'+n
 if(node.className!==cls)node.className=cls
}
const walk=t=>[0,1,2,1][Math.floor(t*10)%4]
const speech=new Audio()
let talking=false,continueVoice=false
let voiceIndex=0
function stopVoice(){voiceIndex++;speech.pause();talking=false;continueVoice=false}
function voice(key){
 stopVoice()
 if(muted)return
 speech.src='voice/'+key+'.mp3?v=el1';talking=true
 const id=voiceIndex
 speech.play().catch(()=>{if(id===voiceIndex)talking=false})
}
speech.onended=()=>talking=false
function initAudio(){
 if(!window.AudioContext)return
 ac??=new AudioContext()
 if(!paused&&!muted)ac.resume()
}
document.addEventListener('pointerdown',initAudio)
function tone(freq=520,length=.13,volume=.055,end=freq*1.25){
 if(!ac||muted||paused)return
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+length)
 g.gain.value=volume;g.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(g).connect(ac.destination);o.start();o.stop(t+length)
}
function ringAlarm(){
 if(!ac||muted||paused)return
 // Two alternating bells with short, inharmonic overtones.
 const start=ac.currentTime
 for(let k=0;k<7;k++){
  const t=start+k*.092
  for(const [ratio,level] of [[1,.068],[1.57,.024],[2.32,.012]]){
   const o=ac.createOscillator(),g=ac.createGain()
   o.frequency.value=(k%2?1590:1940)*ratio
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(level,t+.003)
   g.gain.exponentialRampToValueAtTime(.0001,t+.15)
   o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.16)
  }
 }
}
function startPop(){
 if(!ac||muted||paused)return
 const b=ac.createBuffer(1,Math.floor(ac.sampleRate*.32),ac.sampleRate)
 const samples=b.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-19*i/ac.sampleRate)
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
 noise.buffer=b;filter.frequency.value=3600;gain.gain.value=.32
 noise.connect(filter).connect(gain).connect(ac.destination);noise.start()
 tone(230,.44,.27,56)
}
function flash(s){$('toast').textContent=s;notice=clock+1.35}
function medal(n){
 if(earned.has(n))return
 earned.add(n);$('album').textContent='紀念冊 '+earned.size
 flash(medals[n][1]);tone(540,.49,.12,1450)
}
function reset(name,title,back,html,msg,controls,fn,preview=false){
 stopVoice();$('world').dataset.scene=name;scene=name;clock=notice=beatTime=0;held=false;gesture=null;tick=null;action=fn
 hud.classList.remove('urgent')
 $('title').textContent=title;hud.textContent=$('toast').textContent=''
 bg.replaceChildren();bg.style.cssText='';bg.className=back
 if(back==='park')bg.dataset.season=(name==='result'?lastSeason:round)%4
 if(back.endsWith('.webp')){bg.className='art';bg.style.backgroundImage='url('+back+')'}
 stage.className='';stage.innerHTML=html;hint.textContent=msg;$('controls').innerHTML=controls
 if(preview)scene='demo'
 prepare(scene,back)
 stage.animate([{opacity:.2},{opacity:1}],{duration:300})
}
function pause(html=''){
 continueVoice=!speech.paused;speech.pause();paused=true;held=false;gesture=null;ac?.suspend()
 document.body.classList.add('paused')
 modal.innerHTML=(html||'<h2>休息一下</h2><small>Voice by elevenlabs.io</small>')+btn('resume','繼續','go')+btn('restart','從頭玩')+'<a href="../index.html">回書架</a>'
 modal.showModal()
}
function resume(){
 if(modal.querySelector("#condition")&&!continueVoice)stopVoice()
 if(continueVoice&&!muted)speech.play().catch(()=>{});modal.close();paused=false;last=performance.now();document.body.classList.remove('paused');initAudio()
}
function album(){
 const eggNames=['鬧鐘','窗簾','早餐','枕頭','媽媽','棉被']
 pause(`<h2>成長紀念冊　${earned.size} / 9</h2><div class="badges">${medals.map(([icon,name],i)=>btn('badge'+i,'<big>'+cell(icon.slice(0,-1),icon.slice(-1))+'</big>'+name,earned.has(i)?'':'locked')).join('')}</div><p id="condition">點徽章看條件</p><p>房間探索　${eggNames.map((s,i)=>eggs.has(i)?'<span class="word">✓'+s+'</span>':'？').join(' ')}</p>`)
}
modal.oncancel=e=>{e.preventDefault();resume()}
$('pause').onclick=()=>pause()
$('album').onclick=album
$('sound').onclick=()=>{
 muted=!muted;$('sound').textContent=muted?'靜音':'聲音'
 if(muted){stopVoice();ac?.suspend()}else initAudio()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()})
window.addEventListener('orientationchange',()=>{if(!paused)pause()})
document.onclick=e=>{
 const id=e.target.closest('[data-id]')?.dataset.id
 if(!id)return
 if(id==='shoot'&&e.detail)return
 if(id==='resume')return resume()
 if(id==='reload'){location.reload();return}
 if(id==='restart'){
  modal.innerHTML='<h2>要從頭開始嗎？</h2>'+btn('resume','繼續玩','go')+btn('confirm','從頭玩')
  modal.querySelector('button').focus()
  return
 }
 if(id==='confirm'){resume();return start()}
 if(id.startsWith('badge')){const txt=medals[+id.slice(5)][2];$('condition').textContent=txt;voice(id);return}
 if(!paused&&!waiting)action?.(id,e)
}
// Safari can show its selection menu during a sustained dive.
for(const type of ['selectstart','contextmenu','touchstart']){
 stage.addEventListener(type,e=>{
  if(scene==='swim'&&e.cancelable)e.preventDefault()
 },{passive:false})
}
stage.onpointerdown=e=>{
 if(paused||waiting||!e.isPrimary||e.button!==0)return
 if(scene==='race')action('l')
 if(scene==='rope')action('jump')
 if(scene==='soccer'&&e.target.closest('#net'))action('shoot',e)
 if(['bike','hurdle','swim'].includes(scene)){
  stage.setPointerCapture(e.pointerId)
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
  if(scene==='swim'){e.preventDefault();held=true}
 }
}
function swipe(e,released){
 if(gesture?.id!==e.pointerId||paused||waiting)return
 if(scene==='swim'){if(released){held=false;gesture=null}return}
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
 const bike=scene==='bike',delta=bike?dx:dy
 const threshold=clamp(stage.clientHeight*.05,16,28)
 if(Math.abs(delta)>=threshold&&Math.abs(delta)>Math.abs(bike?dy:dx)){
  action(bike?(dx<0?'l':'r'):(dy<0?'jump':'duck'))
 }else if(!released)return
 else if(Math.hypot(dx,dy)<threshold){
  const rect=stage.getBoundingClientRect()
  action(bike?(gesture.x<rect.left+rect.width/2?'l':'r'):'jump')
 }
 gesture=null
}
stage.onpointermove=e=>swipe(e,false)
stage.onpointerup=e=>swipe(e,true)
stage.onpointercancel=stage.onlostpointercapture=e=>{
 if(gesture?.id===e.pointerId){gesture=null;held=false}
}
document.onkeydown=e=>{
 if(paused)return
 const id=({ArrowLeft:'l',ArrowRight:'r',KeyA:'l',KeyD:'r',ArrowUp:'jump',ArrowDown:'duck',Space:scene==='race'?'l':'jump'})[e.code]
 if(e.code==='Escape')return pause()
 if(waiting||!id||!['race','rope','bike','swim','hurdle'].includes(scene))return
 e.preventDefault();if(e.repeat)return
 initAudio()
 if(scene==='swim'&&id==='jump')held=true
 else action(id)
}
document.onkeyup=e=>{if(e.code==='Space'||e.code==='ArrowUp')held=false}
function frame(t){
 // A scene can finish loading after this frame's timestamp was sampled.
 const dt=clamp((t-last)/1000,0,.1);last=Math.max(last,t)
 if(!paused&&!waiting){
  clock+=dt
  if(notice&&clock>notice){notice=0;$('toast').textContent=''}
  if(clock>=beatTime){
   beatTime=clock+.52
   const note=[262,330,392,523,440,392,330,294][beat++%8]
   tone(note,.42,talking ? .004 : .016,note)
  }
  tick?.(dt)
 }
 requestAnimationFrame(frame)
}
function start(){records.clear();round=0;bedroom(false)}

const roomItems=['鬧鐘','窗簾','早餐','枕頭','媽媽','棉被']
function bedroom(end){
 const obj=(id,n,cls)=>'<button data-id="'+id+'" aria-label="'+roomItems[id]+'" class="thing '+cls+'">'+cell('things',n)+'</button>'
 const seen=new Set()
 let idle=6,awake=false,snore=0,returnAt=0,ending=0
 const objects=obj(0,2,'alarm')+obj(1,0,'curtain')+obj(2,4,'tray')+obj(3,1,'pillow')+obj(4,5,'mother')
 const sleeper='<div id="sleeper">'+cell('wake',0)+'</div>'
 reset('room',end?'換媽媽賴床了':'阿力，起床囉','room',
   (end?obj(0,2,'alarm')+'<div class="rest" id="rest">'+cell("extra",0)+'</div>'+at(82,71,cell('wake',5),'kid',5):objects+sleeper)+obj(5,3,'quilt'),
   end?'按一下鬧鐘，看看誰先起床！':'點點房間裡的東西，試四種方法叫醒阿力。','',id=>{
   if(end){
    if(id==='book')return album()
    if(id==='again')return start()
    if(id==='shelf'){location.href='../index.html';return}
    if(id==='0'&&!ending){
     ending=1;ringAlarm();voice('mom');hint.textContent='媽媽，去運動吧！'
     $('kid').classList.add('hop')
    }else if(id==='5'&&ending===2){
     ending=3;remove('quilt');voice('together')
     pose('rest','things',5);$('rest').className='rest upright'
     hint.textContent='好，今天一起跑！'
     $('controls').innerHTML=btn('book','紀念冊')+btn('again','再玩一次')+btn('shelf','回書架')
    }
    return
   }
   if(id==='school')return story(0)
   const n=Number(id)
   if(!roomItems[n])return
   const item=stage.querySelector('[data-id="'+id+'"]')
   if(item.disabled)return
   item.classList.remove('guide')
   idle=clock+6
   if(n===4)voice('wake')
   if(n===0){ringAlarm();item.animate([{rotate:'-9deg'},{rotate:'9deg'}],{duration:70,iterations:8,direction:'alternate'})}
   if(n===1){remove('curtain');bg.classList.add('sunny')}
   if(n===3)remove('pillow')
   if(n===5)remove('quilt')
   if(n===2){item.animate([{translate:'0 0'},{translate:'-20% -70%'},{translate:'0 0'}],1250);voice('toast')}
   if(n===4)item.animate([{scale:1},{scale:1.06},{scale:1}],500)
   const repeated=seen.has(n)
   seen.add(n);eggs.add(n)
   if(eggs.size===6)medal(1)
   hint.textContent=['叮鈴鈴！','陽光照進來了！','好香喔！','咦？枕頭呢？','起床囉！','棉被滑下來了！'][n]
   if(!awake){
     if(repeated)idle=clock+1.2
     pose('sleeper','wake',$('sleeper').classList.contains('sitting')?3:n===3?1:2)
     $('sleeper').animate([{translate:'0 0'},{translate:'0 -4%'},{translate:'0 0'}],580)
     returnAt=clock+1.1
     if(n===0&&!seen.has(4))voice('sleep')
     if(seen.size===4){awake=true;returnAt=clock+.9;medal(0)}
   }
 })
 function remove(cls){
   const el=stage.querySelector('.'+cls)
   el.disabled=true;el.classList.add('gone')
 }
 if(!end){
  const play=action
  const instructions=hint.textContent
  hint.textContent=''
  $('title').textContent='阿力的運動冒險'
  for(const item of stage.querySelectorAll('.thing'))item.disabled=true
  stage.insertAdjacentHTML('beforeend',
   '<div id="morning"><div><strong>天亮了！</strong><p>阿力還在睡覺，快叫他起床！</p>'+btn('begin','開始遊戲','go')+'</div></div>')
  action=id=>{
   if(id!=='begin')return
   $('morning').remove()
   for(const item of stage.querySelectorAll('.thing'))item.disabled=false
   $('title').textContent='阿力，起床囉'
   hint.textContent=instructions
   action=play
   clock=0
   tone(440,.42,.06,880)
   bg.animate([{filter:'brightness(.6)'},{filter:'brightness(.84)'}],650)
   stage.querySelector('.alarm').classList.add('guide')
  }
 }
 if(end)stage.querySelector('.quilt').disabled=true
 tick=()=>{
  if(end){
   if(ending===1&&!talking){
    $('rest').classList.add('waking');pose('rest','extra',1);ending=2;voice('late');hint.textContent='再躺一下嘛……　試著拉開棉被！'
    stage.querySelector('.quilt').disabled=false
   }
   return
  }
  if($('morning'))return
  hud.textContent=awake?'早安，阿力！':'起床 '+seen.size+' / 4'
  if(!awake&&seen.size<3&&clock>=snore){snore=clock+2.6;tone(88,.94,.05,160)}
  if(returnAt&&clock>=returnAt){
   if(awake&&talking)return
   returnAt=0
   if(awake){
    $('sleeper').classList.add('sitting')
    pose('sleeper','wake',4)
    voice('ready');hint.textContent='我起床了！'
    $('controls').innerHTML=btn('school','去上學 ›')
    warm('02')
   }else{
    pose('sleeper','wake',seen.size>=3?3:0)
    $('sleeper').classList.toggle('sitting',seen.size>=3)
   }
  }
  if(!awake&&clock>=idle){
    const k=[4,0,1,5,2,3].find(x=>!seen.has(x))
    hint.textContent='試著點點'+roomItems[k]+'！'
    stage.querySelector('[data-id="'+k+'"]').classList.add('guide');idle=clock+6
  }
 }
}
function story(n){
 const [art,msg,next,fn,key]=[
 ['02','運動會要到了，誰想參加賽跑？','我要參加賽跑！',()=>race(false),'class'],
 ['05','阿力，加油！你跑到終點了！','回家找媽媽',()=>story(2),'cheer'],
 ['06','媽媽，為什麼我跑最後一名？','聽媽媽說',()=>story(3),'ask'],
 ['06','小樹每天喝水才能長高。你每天動一動，也會越來越有力氣！','我要練習！',park,'answer'],
 ['08','一年過去，運動會又到了。','暖身出發！',()=>race(true),'year'],
 ['12','你每天的努力，讓你變強壯了！','看看比賽照片',photos,'hug']
 ][n]
 let reply=false
 reset('story','阿力的運動冒險',art+'.webp','',msg,btn('next',next)+btn('replay','再聽一次'),id=>{
  if(id==='replay')return voice(key)
  if(reply)return
  if(n!==0&&n!==3)return fn()
  reply=true;voice(n===0?'join':'train');hint.textContent=next
  $('controls').replaceChildren()
  const end=clock+.55
  tick=()=>{if(clock>=end&&!talking)fn()}
 })
 voice(key)
 if(n===0||n===4)warm('stadium','kids','friends','stride','sport','wake')
 if(n===1)warm('06')
 if(n===3)warm('seasons','kit','stride','sport')
}
function photos(){
 reset('photos','我長大了','park','<div class="photos"><div><img src="05.webp">第一次・跑完全程</div><div><img src="12.webp">一年後・第一名</div></div>'+at(50,81,cell('sport',5),'podium',1.9),'耶！我跑第一了！',btn('next','隔天早上 ›'),()=>bedroom(true))
 confetti()
}

function confetti(){
 for(let i=0;i<38;i++){
  const s=document.createElement('i')
  s.className='paper';s.style.left=Math.random()*100+'%';s.style.background=['#f55e49','#ffcf26','#35ac90','#8192ff'][i%4]
  s.style.animationDelay=Math.random()*.7+'s'
  stage.append(s)
 }
}
const tapHand='<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M16 32V8a4 4 0 0 1 8 0v15c1-5 8-5 8 0 2-4 7-2 7 2 4-2 7 1 7 5v7q-1 8-7 15H19L4 32c-3-6 3-10 7-5Z" fill="#fff9e6" stroke="#155a55" stroke-width="3" stroke-linejoin="round"/></svg>'
function race(final){
 const steps=final?finalSteps():24
 let count=0,lastStep=-1,done=0,go=4,distance=0,energy=100
 const runners=[0,0,0]
 reset('race',final?'決賽':'第一次賽跑','stadium','<div id="finish"></div><b id="countdown"></b><div id="touchCue" class="down">'+tapHand+'</div>'+
 [0,1,2].map(()=>cell('kids',1)).concat(cell('stride',1)).map((c,i)=>at(11,[50,62,74,88][i],c,'r'+i,2.15,'racer')).join('')+
 at(8,92,'','dust',.8),final?'練習有成果！這次只要 '+steps+' 步！':'聽到砰再出發！',
 btn('l','左腳')+btn('r','右腳'),id=>{
  if(done||clock<3||!['l','r'].includes(id))return
  lastStep=clock;count++
  energy=Math.max(0,energy-(final?1:5))
  tone(145,.13,.08,52)
  $('dust').classList.toggle('sweat',energy<30)
  $('dust').animate([{opacity:1},{opacity:0}],300)
  if(energy<30)hint.textContent='加油！繼續點！'
  if(count===steps){done=clock;$('controls').replaceChildren()}
 })
 tick=dt=>{
  const unit=Math.min(1,Math.min(innerWidth,innerHeight)/stage.clientWidth)
  if(clock<3){
   for(let i=0;i<4;i++)pos('r'+i,47-36*unit)
   pos('dust',47-42*unit)
   if(go!==Math.ceil(3-clock)){
    go=Math.ceil(3-clock);tone(400,.18,.08,400)
    hud.textContent='連點畫面就能跑！'
    $('countdown').textContent=go
    $('countdown').animate([{scale:1.35,opacity:0},{scale:.93,opacity:1,offset:.24},{scale:1}],430)
   }
   pose('r3','stride',final?walk(clock):3)
   return
  }
  if(go){go=0;$('touchCue').remove();startPop();$('countdown').textContent='砰！';$('countdown').className='bang';hint.textContent='連點畫面或按鈕，快跑！'}
  if(!done&&clock-lastStep>.8)energy=Math.min(100,energy+dt*(final?5:2))
  const elapsed=done?clock-done:0
  const progress=count/steps
  const target=final?progress:progress*(1.28-.28*progress)
  if(!final&&energy<30&&clock-lastStep<.38)$('r3').classList.add('tired')
  else $('r3').classList.remove('tired')
  distance=Math.min(target,distance+dt*2, distance+(target-distance)*Math.min(1,dt*12))
  if(done&&distance<.997)done=clock
  const camera=.64*distance
  const x=d=>47+(-36+196*(d-camera))*unit
  bg.style.backgroundPositionX=(-camera*196*unit)+'cqw'
  pos('finish',x(1))
  const player=x(distance)
  pos('r3',player);pos('dust',player-6*unit)
  runners.forEach((d,i)=>{
   const pace=(clock-3)/(6.4+i*.55)
   const targetRival=final
    ? (elapsed>.42?1:Math.min(.94-i*.045,distance+.14,Math.max(pace,distance*(.88-i*.055))))
    : Math.min(1,Math.max(pace,distance*(1.2-i*.05)))
   runners[i]=Math.min(targetRival,d+dt*2.5)
   pos('r'+i,x(runners[i]))
   const running=Math.abs(d-runners[i])>.0001
   pose('r'+i,'kids',running?(Math.floor(clock*(9+i*.45))+i)%4:1)
   $('r'+i).classList.toggle('run',running)
  })
  pose('r3','stride',clock-lastStep<.43?walk(clock*(energy<30?.68:final?1.25:1)):1)
  const rank=1+runners.filter(r=>r>distance+.001).length
  hud.textContent='體力 '+Math.floor(energy)+'　'+count+' / '+steps+' 步　第 '+(done?(final?1:4):rank)+' 名'
  if(!done||elapsed<.32)return
  const finishX=x(1)
  pos('r3',finishX+Math.min(6,(elapsed-.32)*10)*unit)
  if(!stage.classList.contains('arrived')){
   stage.classList.add('arrived')
   warm(final?'12':'05')
   tone(540,.6,.13,1200)
   if(final){confetti();voice('win');medal(8)}
   hint.textContent=final?'耶！我跑第一了！':'跑完了！朋友們都在等你！'
  }
  pose('r3',final?'sport':'wake',final?5:3)
  if(elapsed>2.2){
   tick=null
   $('controls').innerHTML=btn('continue',final?'上台領獎':'看看朋友')
   action=id=>{if(id==='continue')story(final?5:1)}
  }
 }
}
function park(){
 let selected=-1,leave=0
 const signs=[cell('stride',4),cell('kit',0),cell('sport',0),cell('sport',3),cell('kit',3)]
 const points=[[19,30],[51,26],[81,37],[25,67],[70,74]]
 reset('park',seasons[round],'park',points.map(([x,y],i)=>`<button class="at prop" style="left:${x}%;top:${y}%" data-id="${i}">${signs[i]}${records.has(i)?`<b>✓ ${"★".repeat(rating(i,records.get(i)))}</b>`:""}<small>${sports[i]}</small></button>`).join('')+at(50,53,pig(),'runner',3),
 round?'試試還沒打勾的運動吧！':'五項運動，各試一次吧！','',id=>{
 if(selected>=0)return
 selected=Number(id);leave=clock+.8
 warm(['wake','extra','trail','fields','fields'][selected])
 $('runner').classList.add('run');pos('runner',...points[selected]);tone()
 })
 hud.textContent='完成運動　'+round+' / 5'
 if(round===1)tone(2800,.65,.018,3600)
 tick=()=>{if(selected>=0){pose("runner","stride",walk(clock));if(clock>=leave)demo(selected)}}
}
const rules=['圓圈變綠時，點一下畫面跳起來！','瞄準小熊旁邊，點球門射門！','左右滑或點兩側，撿星星！','按住畫面下潛，放開上浮。','點畫面或上滑跳，下滑蹲！']
function demo(i){train(i,true)}
function result(i,score,best){
 const prior=records.get(i)
 const high=Math.max(prior??0,score)
 records.set(i,high)
 round=records.size
 const done=round===5
 const level=rating(i,score)
 const stars=Array.from({length:3},(_,k)=>'<i class="'+(k<level?'earned':'empty')+'" style="animation-delay:'+k*.21+'s">'+cell('kit',2)+'</i>').join('')
 const message=done?'五項都完成了！':sports[i]+'完成！'
 reset('result',message,'park',at(50,58,cell(done?'sport':'stride',done?5:4),'champ',5)+at(50,29,stars,'star',1.25),
 sports[i]+' '+score+' 分　最高 '+high+' 分　連擊 '+best,
 done?btn('year','一年過去了 ›'):btn('repeat','再玩一次')+btn('park','回公園'),id=>done?story(4):id==='repeat'?demo(i):park())
 $('star').setAttribute('aria-label',level+' 顆星')
 hud.textContent='完成運動　'+round+' / 5'
 if(done)hint.textContent+='　決賽 '+finalSteps()+' 步'
 if(done){confetti();medal(7);voice('done')}
 tone(750,.5)
}

function train(i,preview=false,repeat=false){
 if(!preview)lastSeason=round
 let score=0,best=0,combo=0,swimStars=0,lastWarning=0
 const good=(target=player)=>{
  if(preview){tone(690,.18,.09,1200);return}
  const point=document.createElement('b')
  point.className='point';point.textContent='+1'
  const a=target.getBoundingClientRect(),b=stage.getBoundingClientRect()
  point.style.left=clamp(a.left+a.width/2-b.left,24,b.width-24)+'px'
  point.style.top=Math.max(60,a.top-b.top)+'px'
  stage.append(point)
  point.onanimationend=()=>point.remove()
  score++;combo++;best=Math.max(best,combo);tone(690,.18,.09,1200)
  const progress=i===3?swimStars:i===0||i===4?combo:score
  if(progress>=[5,5,6,6,5][i])medal(i+2)
 }
 const fail=()=>{combo=0;tone(220,.25,.08,95)}
 const views=[
  at(13,62,sprite(3),'sq')+at(87,62,sprite(2),'bun')+'<div id="ring"></div>'+at(50,62,cell('wake',5),'player')+
  '<svg class="full" viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"><defs><linearGradient id="twine" x2="0" y2="100%"><stop stop-color="#b43528"/><stop offset=".5" stop-color="#f48137"/><stop offset="1" stop-color="#a8281b"/></linearGradient></defs><g fill="none" stroke-linecap="round"><path id="cord" stroke="#732611" stroke-width="5" vector-effect="non-scaling-stroke"/><path id="string" stroke="url(#twine)" stroke-width="3.5" vector-effect="non-scaling-stroke"/><path id="braid" stroke="#ffe098" stroke-dasharray="2 7" stroke-width="1.7" vector-effect="non-scaling-stroke"/></g></svg>',
  '<button id="net" aria-label="球門" data-id="shoot">'+cell('kit',1)+'</button>'+at(50,39,sprite(4),'bear')+at(45,81,cell('kit',0),'ball')+at(32,75,cell('extra',4),'player'),
  at(50,78,cell('sport',0),'player'),
  at(30,45,cell('sport',3),'player')+at(94,40,cell('kit',2),'item'),
  at(20,68,cell('stride',0),'player')+at(92,77,cell('kit',3),'item')
 ]
 const controls=[btn('jump','↑ 跳！'),'',btn('l','← 左')+btn('r','右 →'),'',btn('jump','↑ 跳')+btn('duck','↓ 蹲')]
 const name=['rope','soccer','bike','swim','hurdle'][i]
 const footer=preview?btn('go','開始 '+roundSeconds+' 秒')+btn('park','回公園'):controls[i]
 const view=i===0?'<div id="ropeCourt">'+views[i]+'</div>':views[i]
 reset(name,sports[i],['park','park','trail','swim','hurdle'][i],view,rules[i],footer,()=>{},preview)
 if(preview){
  stage.classList.add('preview')
  if(i===2||i===4){
   hud.innerHTML='<span>示範</span>'+controls[i]
   for(const key of hud.querySelectorAll('button')){
    key.disabled=true
    key.dataset.key=key.dataset.id
    delete key.dataset.id
   }
  }
  if(i===1)$('net').disabled=true
  if(!repeat)voice('rule'+i)
  stage.insertAdjacentHTML('beforeend','<div id="touchCue" hidden>'+tapHand+'</div>')
 }
 function showKey(key){
  for(const button of hud.querySelectorAll('button')){
   button.classList.toggle('pressed',button.dataset.key===key)
  }
 }
 function cue(text,x,y,down=false){
  const label='示範　'+text
  if(hud.textContent!==label)hud.textContent=label
  const finger=$('touchCue')
  finger.hidden=x==null
  if(!finger.hidden){pos('touchCue',x,y);finger.classList.toggle('down',down)}
 }
 const player=$('player')
 let phase=0,idx=0,miss=0,recover=0,jump=-1,hit=false,shot=null,keeper=50
 let lane=1,y=preview?25:46,slow=0,kind=0,move='',until=0,bonus=false,called=false
 const targets=preview?[74,24,74,24,74,24]:[30,54,74,42,22,58]
 const course=[]
 const obstacles=[0,1]
 for(let n=2;n<7;n++){
  const prev=obstacles[n-1]
  const options=prev===1?[0,2,3]:obstacles[n-2]!==1?[1]:[0,1,2,3].filter(k=>k!==prev)
  obstacles.push(options[Math.floor(Math.random()*options.length)])
 }
 if(i===3||i===4){
  bg.replaceChildren()
  for(let k=-1;k<7;k++){
   const panel=document.createElement('i')
   panel.style.left='calc('+k+' * max(100cqw, 300cqh))'
   bg.append(panel)
  }
  $('item').remove()

  for(let k=0;k<(i===3?9:7);k++){
   const high=obstacles[k]===1
   const level=i===3?targets[k%6]:high?57:76
   const art=i===3?cell('kit',2):high?cell('extra',3):cell('kit',[3,3,4,5][obstacles[k]])
   stage.insertAdjacentHTML('beforeend',at(110,level,art+(i===4?'<b>'+(high?'↓ 蹲':'↑ 跳')+'</b>':''),'mark'+k,1,'marker '+(high?'high':'low'))+(i===3?at(110,100-level,'<i class="bubble"></i>','foam'+k,1):''))
   course.push({item:$('mark'+k),foam:$('foam'+k)})
  }
 }
 function spawn(){
  hit=bonus=called=false
  kind=i===4?obstacles[idx]:Math.floor(Math.random()*3)


 }
 spawn()
 action=preview?id=>{
  if(id==='go')train(i)
  if(id==='park')park()
 }:input
 function input(id,e){
  if(i===0&&id==='jump'&&clock>=recover&&clock-jump>.74){
   jump=clock;tone(370,.15)
  }
  if(i===1&&id==='shoot'&&!shot&&clock<roundSeconds-.45){
   const rect=$('net').getBoundingClientRect()
   const x=e.type==='pointerdown'?clamp((e.clientX-rect.left)/rect.width,.03,.97):.3
   const h=e.type==='pointerdown'?clamp((e.clientY-rect.top)/rect.height,.04,.96):.4
   shot={post:x<.07||x>.93,t:clock,x:50+(x-.5)*100*rect.width/stage.clientWidth,y:100*(rect.top-stage.getBoundingClientRect().top+rect.height*h)/stage.clientHeight,from:keeper,resolved:false}
   pose('player','sport',2);tone(160)
  }
  if(i===2&&['l','r'].includes(id)){
   const next=clamp(lane+(id==='l'?-1:1),0,2)
   if(next===lane)return
   fromLane=steer
   lane=next
   turnTime=0
   tone(300)
  }
  if(i===4&&['jump','duck'].includes(id)&&clock>=recover){move=id;until=clock+.85;tone(340)}
 }
 let period=2.5
 const rotationPeriod=()=>[2.5,2,1.65][Math.floor((clock+.00001)/5)] + Math.min(.6,miss*.25)
 function rope(dt){
  if(clock<recover)return
  // Change speed only between rotations so the green window always lasts 660 ms.
  if(phase===0)period=rotationPeriod()
  phase+=dt/period
  // Never invite a jump whose scoring pass would occur after the final bell.
  const canFinish=preview||clock+(.65-phase)*period<roundSeconds-.02
  const open=canFinish&&phase>.65-.66/period&&phase<.65
  const ring=$('ring')
  ring.classList.toggle('ready',open)
  if(open&&!called){called=true;if(!preview)hint.textContent='現在起跳！';tone(460)}
  if(preview){
   if(open&&phase>=.65-.42/period&&clock-jump>.8)input('jump')
   cue(open?'點一下畫面':'看腳下的圓圈',72,70,clock-jump<.33)
  }
  const a=2*Math.PI*(phase-.65)
  const path='M18 61 Q50 '+(44+50*Math.cos(a))+' 82 61'
  for(const id of ['string','cord','braid'])$(id).setAttribute('d',path)
  stage.querySelector('svg').style.zIndex=Math.sin(a)<0?2:0
  player.style.zIndex=1
  const elapsed=clock-jump
  const height=elapsed<.74?Math.sin(Math.PI*elapsed/.74):0
  pose('player',height>.01?'stride':'wake',height>.01?4:5)
  pos('player',50,62-height*25)
  if(!hit&&phase>=.65){
   hit=true
   if(elapsed<=.7){
    good();miss=0;if(!preview)flash('跳過了！')
   }else{
    fail();miss++;pose('player','stride',5);pos('player',50,65)
    recover=clock+.92;phase=0;hit=called=false;jump=-1
    ring.classList.remove('ready')
    hint.textContent='絆到了，站起來再試一次！'
    player.animate([{rotate:'-14deg'},{rotate:'0deg'}],500)
   }
  }
  if(phase>=1){
   const extra=(phase-1)*period
   period=rotationPeriod()
   phase=extra/period;called=hit=false
   if(!preview)hint.textContent='準備好囉！'
  }
 }
 function soccer(){
  const bear=$('bear'),ball=$('ball')
  const extent=$('net').clientWidth/stage.clientWidth*100
  const origin=45-41*player.clientWidth/stage.clientWidth
  pos('player',origin)
  if(!shot){
   keeper=50+extent*(.16+.09*Math.floor(clock/5))*Math.sin(clock*1.65)
   pos('bear',keeper);return
  }
  const t=clock-shot.t,k=clamp(t/.35,0,1)
  pose('player',t>.41?'extra':'sport',t>.41?4:2)
  const reach=extent*(.13+.025*Math.floor(clock/5))
  keeper=shot.from+clamp(shot.x-shot.from,-reach,reach)*k
  const keeperY=39-Math.max(0,35-shot.y)*Math.sin(k*1.6)
  pos('bear',keeper,keeperY)
  bear.style.rotate=clamp(keeper-shot.from,-14,14)*2+'deg'
  pos('ball',45+(shot.x-45)*k,81+(shot.y-81)*k-10*Math.sin(k*Math.PI))
  ball.style.rotate=k*520+'deg';ball.style.scale=1-.44*k
  if(k===1&&!shot.resolved){
   shot.resolved=true
   const caught=Math.hypot((shot.x-keeper)*stage.clientWidth/100,(shot.y-keeperY)*stage.clientHeight/100)<bear.clientWidth*.48+ball.clientWidth*.24
   if(shot.post){
    fail();flash('碰到門柱了！');tone(640,.23,.07,260)
    ball.animate([{translate:'-50% -50%'},{translate:'-50% 90%'}],330)
   }else if(!caught){
    good(ball);$('net').animate([{scale:1.08},{scale:1}],310);flash('進球！')
   }else{fail();flash('小熊接到了！')}
  }
  if(t>.63){shot=null;bear.style.rotate='';pos('bear',50,39);pos('ball',45,81);ball.style.scale=1}
 }
 // World distance is measured in rows, with the camera following the rider.
 const road=[]
 let travelled=0,steer=1,trackLayer,fromLane=1,turnTime=0
 let roadWidth=0,laneStep=0
 if(i===2){
  trackLayer=document.createElement('canvas')
  trackLayer.width=960;trackLayer.height=600
  bg.append(trackLayer)
  let star=1
  for(let k=0;k<10;k++){
   // The next star is always within one lane of the previous one.
   star=preview?[0,1,2,1][k%4]:star===1?(Math.random()<.5?0:2):1
   const rock=(star+1+k%2)%3
   for(const [track,art] of [[star,2],[rock,3+k%3]]){
    const id='road'+road.length
    stage.insertAdjacentHTML('beforeend',at(50,30,cell('kit',art),id,1,'ground'))
    road.push({el:$(id),track,star:art===2,distance:k+.82,passed:false})
   }
  }
 }
 // Roadside posts, fallen leaves and pickups share a single vanishing point.
 const depth=gap=>1/(1+1.85*gap)
 function roadside(){
  const c=trackLayer.getContext('2d')
  c.clearRect(0,0,960,600)
  for(let k=15;k>=0;k--){
   const z=depth((k-(travelled*5)%1)/5)
   for(const sign of [-1,1]){
    c.setTransform(z,0,0,z,480,177+369*z)
    const marker=k+Math.floor(travelled*5)
    const leaf=sign*(430+88*Math.sin(marker*11+sign))
    c.fillStyle='#a0592552'
    c.beginPath();c.ellipse(leaf,1,13,4,0,0,7);c.fill()
    c.fillStyle='#ffd061'
    c.beginPath();c.ellipse(leaf,-2,11,4,sign*.54,0,7);c.fill()
    const edge=sign*223
    c.strokeStyle='#fff9e0';c.lineWidth=7
    c.beginPath();c.moveTo(edge,0);c.lineTo(edge*.91,-33);c.stroke()
    if(marker%3)continue
    const x=sign*724
    c.fillStyle='#66421b61';c.fillRect(x-14,-2,38,6)
    c.fillStyle='#895228';c.fillRect(x-10,-86,20,86)
    c.fillStyle='#fff6db';c.fillRect(x-8,-84,15,77)
    c.fillStyle='#d65729';c.fillRect(x-8,-73,15,23)
   }
  }
  c.resetTransform()
 }
 function bike(dt){
  travelled+=dt*(clock<slow?.42:1)/(2.05-.43*clock/roundSeconds)
  // Keep the painted lane lines, canvas and hit targets in the same perspective.
  if(roadWidth!==stage.clientWidth){
   roadWidth=stage.clientWidth
   const short=Math.min(innerWidth,innerHeight)
   const zoom=clamp(roadWidth/short*1.12,1.28,2.5)
   bg.style.backgroundSize='100% '+zoom*100+'%'
   trackLayer.style.transform='scaleX('+1/zoom+')'
   laneStep=36/zoom
  }
  turnTime+=dt
  const t=Math.min(1,turnTime/(.38*Math.max(1,Math.abs(lane-fromLane))))
  steer=fromLane+(lane-fromLane)*t*t*(3-2*t)
  roadside()
  pos('player',50+(steer-1)*laneStep,94+.35*Math.sin(travelled*32))
  player.style.transform='rotate('+(Math.sin(t*Math.PI)*Math.sign(lane-fromLane)*-9)+'deg)'
  player.style.zIndex=110
  pose('player','sport',Math.floor(travelled*10)%2)
  for(const obj of road){
   const gap=obj.distance-travelled
   obj.el.hidden=gap>1.56||gap<-.085||!!obj.picked
   if(obj.el.hidden)continue
   const z=depth(gap)
   obj.el.style.left=(50+(obj.track-1)*laneStep*z)+'%'
   obj.el.style.top=(29.5+61.5*z)+'%'
   obj.el.style.scale=Math.pow(z,.8)
   obj.el.style.zIndex=String(100-Math.floor(gap*10))
   obj.el.style.opacity=clamp((1.56-gap)*3,0,1)
   if(!obj.passed&&gap<.075){
    obj.passed=true
    if(Math.abs(steer-obj.track)>.45){if(obj.star)combo=0;continue}
    if(obj.star){obj.picked=true;good(player)}
    else{
     slow=clock+.61;fail();flash('慢一點，再出發！')
     player.animate([{rotate:'10deg'},{rotate:'-9deg'},{rotate:'0deg'}],420)
    }
   }
  }
 }
 function side(dt){
  const swim=i===3
  const duration=swim?1.8-.45*clock/roundSeconds:2.48-.65*clock/roundSeconds
  phase+=dt/duration
  const travel=idx+phase
  // Use the short viewport dimension for course distances in either orientation.
  const short=Math.min(innerWidth,innerHeight)
  const unit=Math.min(1,short/stage.clientWidth)
  const stride=60*unit
  const x=47+(74*clock/roundSeconds-37)*unit
  const camera=travel*stride-x
  const depthScale=Math.min(1,short*.71/stage.clientHeight)
  const waterY=value=>50+(value-50)*depthScale
  for(let k=0;k<course.length;k++){
   const projected=(k+.76)*stride-camera
   const marker=course[k]
   marker.item.style.left=projected+'%'
   if(!swim)marker.item.classList.toggle('behind',projected<x-2)
   if(marker.foam){
    const level=targets[k%targets.length]
    marker.item.style.top=waterY(level)+'%'
    marker.foam.style.top=waterY(100-level)+'%'
    marker.foam.style.left=(projected-.18*stride)+'%'
   }
  }
  bg.style.transform='translateX('+(-camera)+'cqw)'
  if(swim){
   y=clamp(y+(held?1:-1)*dt*45,14,85)
   pos('player',x,waterY(y))
   pose('player','sport',3+Math.floor(clock*4)%2)
   const target=targets[idx%6]
   if(!course[idx])return
   if(!hit&&Math.abs(phase-.76)<.15&&Math.abs(y-target)<16){hit=true;swimStars++;good();course[idx].item.style.opacity=0}
   if(!bonus&&Math.abs(phase-.58)<.1&&Math.abs(y-(100-target))<17){bonus=true;good(course[idx].foam);course[idx].foam.style.opacity=0;tone(920)}
  }else{
   const required=kind===1?'duck':'jump'

   if(clock>until)move=''
   const up=move==='jump'?Math.sin((until-clock)*Math.PI/.85):0
   pos('player',x,68-30*up+(move==='duck'?6:0))
   pose('player','stride',clock<recover?5:move==='duck'?3:move==='jump'?4:walk(clock))
   if(preview){
    if(phase>.57&&!called){called=true;input(required)}
    showKey(move)
    const finger=$('touchCue')
    finger.hidden=phase<.41||phase>.83
    pos('touchCue',66,50+(kind===1?1:-1)*clamp((phase-.48)*130,0,23))
   }
   if(!preview&&phase>.49&&!called&&(idx<2||combo===0)){called=true;hint.textContent=kind===1?'↓ 蹲下！':'↑ 跳過去！';document.querySelector('footer [data-id="'+required+'"]').classList.add('lit');tone(410)}
   if(phase>.69&&phase<.85&&move===required&&!hit){good();hit=true}
   if(phase>.85&&!hit){hit=true;fail();recover=clock+.43;flash(kind===1?'蹲低一點！':'再跳高一點！')}
  }
 }
 tick=dt=>{
  if(preview){
   if(clock>=[5,5,5.7,6.8,4.72][i])return train(i,true,true)
   if(i===1){
    const t=clock%2.5
    const left=clock<2.5
    const rect=$('net').getBoundingClientRect(),bounds=stage.getBoundingClientRect()
    const clientX=rect.left+rect.width*(left?.16:.84),clientY=rect.top+rect.height*.4
    if(t<.7)called=false
    if(t>=.85&&!called){
     called=true;input('shoot',{type:'pointerdown',clientX,clientY})
    }
    cue(t<.85?'瞄準空位':'點球門射門！',t>1.35?null:100*(clientX-bounds.left)/bounds.width,100*(clientY-bounds.top)/bounds.height,t>=.85)
   }
   if(i===2){
    const row=Math.floor(travelled),target=road[2*row].track
    if(travelled-row>.23&&target!==lane){
     const key=target<lane?'l':'r'
     input(key);showKey(key)
    }
    const finger=$('touchCue'),t=travelled-row
    finger.hidden=t<.08||t>.58
    pos('touchCue',50+(row%4===0||row%4===3?-1:1)*clamp((t-.1)*90,0,28),57)
    if(t>.58)showKey('')
   }
   if(i===3){
    held=(idx%2===0)===(phase<.69)
    cue(held?'按住畫面下潛':'放開上浮',78,held?56:44,held)
   }
  }else{
   if(clock>=roundSeconds)return result(i,score,best)
   const seconds=Math.ceil(roundSeconds-clock)
   if(seconds<=3&&seconds!==lastWarning){
    lastWarning=seconds
    hud.classList.add('urgent')
    hud.textContent='剩下 '+seconds+' 秒！'
    hud.animate([{scale:'1.24'},{scale:'1'}],{duration:330,easing:'ease-out'})
    tone(940-seconds*100,.26,.085,940-seconds*100)
   }else if(seconds>3){
    hud.textContent=seconds+' 秒　'+score+' 分　連擊 '+combo
   }
  }
  if(i===0)return rope(dt)
  if(i===1)return soccer()
  if(i===2)return bike(dt)
  side(dt)
  if(phase>=1){
   if(!hit&&!bonus)combo=0
   phase-=1;idx++;spawn()

   if(!preview&&i===4)hint.textContent='木頭和石頭要跳，樹枝要蹲！'
   document.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'))
  }
 }
}
start()
requestAnimationFrame(frame)
