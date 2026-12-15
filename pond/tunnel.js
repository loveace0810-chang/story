let flightPath, returning=false
const shore=[14,49,86]
function tunnel(){
 findable('crab',3,52,88,'',12)
 for(let k=0;k<4;k++)bubble(k)
 const ali=place('ali',79,78,14,art(11),el=>{
  collect(11);say('s11');el.animate([{translate:'-50% -50%'},{translate:'15% -80%'}],550)
 },'阿力')
 ali.hidden=pops<4
 // Keep the shoreline and family in place when the dragonfly arrives.
 shore.forEach((x,k)=>place('flower'+k,x,33,25,pic('lotus'),null,'','surface'))
 if(state>2)return
 const mom=place('mom',state?81:68,state?63:51,32,fish(),()=>{
  if(state===1){beginChase();return}
  state=1;swim(0)
 },'魚媽媽')
 mom.classList.add('school')
 for(let k=0;k<3;k++){
  const sib=place('sib'+k,29+12*k,57+k%2*7+(state?14:0),13,fish(6,'kid'),null,'','school')
  sib.style.scale='-1 1'
 }
 if(state===2)beginChase()
 else guide('mom',state?'follow':'swim')
}
let flight
function beginChase(){
 state=2
 pond.querySelectorAll('.pointer').forEach(el=>el.remove())
 const mom=$('mom')
 mom.classList.remove('guide')
 mom.inert=true
 focusId=''
 const fly=place('fly',0,14,20,art(0),null,'','dragon')
 fly.classList.replace('decor','obj')
 fly.setAttribute('role','button');fly.setAttribute('aria-label','蜻蜓');fly.tabIndex=0
 fly.onclick=()=>{
  if(modal.open||flies===3||state!==2)return
  if(mode==='flight'){flight.queued=true;return}
  if(mode!=='swim')return
  approach(parseFloat(fly.style.left),41,()=>{
   tone();flies++
   fly.classList.remove('guide')
   pond.querySelectorAll('.pointer').forEach(el=>el.remove())
   if(flies===1)mom.style.scale='-1 1'
   const shift=[0,19,40,95][flies]
   pos(mom,81+shift,63)
   for(let i=0;i<3;i++)pos($('sib'+i),29+12*i+shift,71+i%2*7)
   flyToFlower(fly)
  })
 }
 fly.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fly.click()}}
 flyToFlower(fly)
}
function flyToFlower(el){
 const first=flies===0,last=flies===3
 const stops=first?[35,51,66]:[19,54,81]
 const end=last?(parseFloat(el.style.left)>50?-15:115):stops[flightPath[flies]]
 const from=first?(end>50?-15:115):parseFloat(el.style.left)
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches ? .28 : first ? 1.65 : 1.28
 mode='flight';focusId=''
 flight={el,from,end,top:first?17:parseFloat(el.style.top),landing:last?12:first?16:23,start:age,duration}
 el.style.scale=from<end?'-1 1':'1 1'
 el.classList.remove('hiding','behind')
 pos(el,from,flight.top)
 $('player').animate([{rotate:'0deg'},{rotate:(-player.dir*24)+'deg',offset:.45},{rotate:'0deg'}],duration*1000)
 if(first)tell('dragon')
 else if(!last)tell('again')
}
function updateFlight(){
 const {el,from,end,top,landing,start,duration,queued}=flight
 const t=clamp((age-start)/duration,0,1),u=t*(2-t)
 pos(el,from+(end-from)*u,top+(landing-top)*u-6*Math.sin(Math.PI*t)+2*Math.sin(2*Math.PI*t))
 if(t>.5&&flies>0&&flies<3)el.classList.add('behind')
 if(t<1)return
 flight=null
 if(flies===3){
  el.remove();collect(0);medal(0);state=3
  $('player').animate([{rotate:'-15deg'},{rotate:'18deg'},{rotate:'0deg'}],960)
  talk(['lost','travel1'],()=>swim(0))
  return
 }
 mode='swim';focusId='fly';idle=age+8
 if(flies)el.classList.add('hiding')
 if(queued)el.click()
}
function bubble(k){
 const id='bub'+k,x=[12,27,43,58][k],y=[42,38,40,37][k]
 const b=place(id,x,y,11,k===3?svg(heart):'',el=>{
  if(el.hidden)return
  tone();pops++;saveAlbum();petals(x,y);el.hidden=true;el.dataset.until=age+2
  if(pops>=20)medal(5)
  if(k===1&&!pointer?.drag&&!goal?.length)approach(x,39)
  if(k===2)toast('彩虹泡泡！')
  if(k===3&&state<2&&$('mom'))$('mom').animate([{left:player.x+8+'%',top:player.y-7+'%'}],{duration:740,direction:'alternate',iterations:2})
 },'泡泡')
 b.className='bubble '+['','big','rainbow',''][k]
}
function rockDucks(){
 const searching=state===5&&found.size<3
 place('duck',58,33,23,art(7),()=>{
  if(state===4)talk(['ask','ducks'],()=>{state=5;swim(2)})
  else if(state===5&&found.size===3)talk(['more'],()=>work(level===2?'tail':'belly'))
  else say(state===5?'ducks':'s7')
 },'鴨媽媽','surface')
 for(let i=0;i<found.size;i++){
  place('line'+i,70+10*i,searching?27:33,10,art(6),null,'','surface')
 }
 if(state===4)guide('duck','askDuck')
 if(!searching){
  if(state===5)guide('duck','allFound')
  return
 }
 ;[9,26,42,76,92].forEach((x,k)=>{
  if(found.has(k))return
  const yes=ducks.includes(k)
  const hide=pic(k%2?'lotus':'reeds')
  place('hide'+k,x,34,17,(yes?'<span class="peek">'+art(6)+'</span>':'')+hide,el=>{
   if(!yes){
    el.disabled=true
    el.innerHTML=art(4);tone(380,740);petals(x,34);collect(4)
    el.animate([{translate:'-50% -100%'},{translate:'-30% -175%'},{translate:'-15% 15%',opacity:0}],{duration:650,fill:'forwards'}).onfinish=()=>el.remove()
    return
   }
   found.add(k);el.innerHTML=art(6);tone();mode='flight'
   el.animate([{left:x+'%'},{left:60+10*found.size+'%',top:found.size<3?'27%':'33%',width:'min(10cqw,13.6cqh)'}],{duration:740,fill:'forwards'})
   wait(.76,()=>{if(found.size===3){collect(6);medal(2)}swim(2)})
  },yes?'小鴨子':'水草','surface hideout')
 })
 guide('hide'+ducks.find(k=>!found.has(k)),'search')
 if(!staging)msg.textContent+='　'+found.size+' / 3'
}
