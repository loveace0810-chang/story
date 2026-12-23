const $=q=>document.querySelector(q), app=$('main'), audio=$('audio')
const books=[
 {title:'小豬阿力變強壯',dir:'pig',game:'ali',ext:'jpg',times:[0,7,23.667,28.865,38.25,45,51.625,58.6,63.583,69.102,75.375,89.346,94.542,102.832,109.5,119.442,128,132.596,140.583,145.81,152.125,159.288,166,171.776,185.875]},
 {title:'小魚找媽媽',dir:'fish',game:'pond',ext:'png',times:[0.0, 4.667, 10.417, 14.042, 21.125, 24.833, 31.292, 37.542, 44.792, 51.625, 57.917, 63.417, 70.708, 75.833, 86.583, 97.958, 105.958, 114.625, 122.917, 134.167, 141.833, 149.208, 158.125, 166.833, 181.667, 191.042]},
 {title:'動物過中秋節',dir:'moon',count:34,version:'32'}
]
const icons={
 game:'M7 6H17Q21 6 22 17Q22 22 16 16H8Q2 22 2 17Q3 6 7 6ZM6 11H10M8 9V13M15 12h.3M18 10h.3',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 one:'M5 3H19V21H5Z',prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',
 listen:'M3 16V12a9 9 0 0 1 18 0v4M3 13h4v7H5q-2 0-2-2zM21 13h-4v7h2q2 0 2-2z',
 pause:'M8 5V19M16 5V19',video:'M3 5H21V19H3ZM10 9L15 12L10 15Z',
 expand:'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15',
 close:'M5 5L19 19M5 19L19 5'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const src=(b,p,w=540)=>b.dir+'/'+p+'-'+w+'.webp'+(b.version?'?v='+b.version:'')
const cache=new Map()
let revision=0
function load(url,priority='high'){
 const hit=cache.get(url)
 if(hit){
  cache.delete(url);cache.set(url,hit)
  if(priority==='high')hit.image.fetchPriority='high'
  return hit.ready
 }
 const image=new Image()
 image.fetchPriority=priority
 image.src=url
 const ready=image.decode().then(()=>image).catch(err=>{cache.delete(url);throw err})
 cache.set(url,{image,ready})
 if(cache.size>8)cache.delete(cache.keys().next().value)
 return ready
}
const portrait=matchMedia('(orientation:portrait) and (max-width:1000px)')
let book,page,single,selected=0
function home(){
 if(book&&location.hash==='#moon')history.replaceState(null,'',location.href.split('#')[0])
 revision++
 audio.pause()
 if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
 book=null
 app.className='home'
 app.innerHTML=`<div class="shelf-surface"><svg class="plane" viewBox="0 0 220 64" aria-hidden="true"><path d="M2 51C49 64 95 28 68 21S52 71 148 28" fill="none" stroke="#d79458" stroke-dasharray="4 6"/><path fill="#e96a46" d="M139 19L205 4L173 51L160 30Z"/><path fill="#ffb674" d="M160 30L205 4L166 35L159 44Z"/></svg>
 <h1>亦宸的<span>原創故事集</span></h1>
 <div class="library">${books.map((b,i)=>`<article>
 <button class="cover" onclick="openBook(${i})"><img draggable="false" src="${src(b,0)}" alt="${b.title}"></button>
 <div class="actions"><button onclick="openBook(${i})">${icon('book')}看故事</button>${b.times?`<button onclick="openBook(${i},true)">${icon('listen')}聆聽</button>`:''}${b.game?`<a href="${b.game}/index.html">${icon('game')}玩遊戲</a>`:''}</div>
 </article>`).join('')}</div>
 <div class="dots">${books.map((b,i)=>`<button aria-label="${b.title}" onclick="choose(${i})"></button>`).join('')}</div></div>`
 const list=$('.library')
 bindShelf(list)
 choose(selected,false)
}
function choose(i,smooth=true){
 const list=$('.library')
 if(!list)return
 selected=Math.max(0,Math.min(books.length-1,i))
 const cards=[...list.children]
 const active=cards[selected]
 const shift=list.scrollWidth>list.clientWidth?active.offsetLeft+(active.offsetWidth-list.clientWidth)/2:0
 list.scrollTo({left:shift,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'})
 cards.forEach((card,n)=>card.classList.toggle('selected',n===selected))
 document.querySelectorAll('.dots button').forEach((el,n)=>el.setAttribute('aria-pressed',n===selected))
}
function bindShelf(list){
 let drag,blockClick=false,wheel=0,lastWheel=0
 const shelf=list.parentElement
 shelf.ondragstart=e=>e.preventDefault()
 shelf.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  blockClick=false
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:list.scrollLeft,dx:0}
 }
 shelf.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!blockClick){
   if(Math.max(Math.abs(dx),Math.abs(dy))<9)return
   if(Math.abs(dx)<Math.abs(dy)){drag=null;return}
   blockClick=true
   shelf.setPointerCapture(e.pointerId)
   list.classList.add('dragging')
  }
  drag.dx=dx
  if(list.scrollWidth>list.clientWidth)list.scrollLeft=drag.left-dx
  else list.style.translate=Math.max(-22,Math.min(22,dx*.15))+'px'
 }
 function finish(e,cancel){
  if(!drag||drag.id!==e.pointerId)return
  const dx=drag.dx
  drag=null
  list.classList.remove('dragging')
  list.style.translate=''
  if(blockClick)choose(selected-(cancel||Math.abs(dx)<32?0:Math.sign(dx)))
 }
 shelf.onpointerup=e=>finish(e,false)
 shelf.onpointercancel=e=>finish(e,true)
 shelf.onlostpointercapture=e=>{if(e.target===shelf)finish(e,true)}
 shelf.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopPropagation();blockClick=false}
 },true)
 shelf.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
  e.preventDefault()
  if(e.timeStamp-lastWheel>180)wheel=0
  lastWheel=e.timeStamp
  if(Math.abs(wheel)>=30)return
  wheel+=e.deltaX*(e.deltaMode?16:1)
  if(Math.abs(wheel)>=30)choose(selected+Math.sign(wheel))
 },{passive:false})
 list.onfocusin=e=>{
  const n=[...list.children].indexOf(e.target.closest('article'))
  if(n>=0&&n!==selected&&e.target.matches(':focus-visible'))choose(n,false)
 }
}
function openBook(i,play=false){
 selected=i;book=books[i];page=0;single=portrait.matches
 // The shelf cover is already cached. Prioritize the first story page alongside it.
 load(src(book,1,pageWidth(1))).catch(()=>{})
 app.className='reader '+book.dir
 app.innerHTML=`<nav><button onclick="home()" aria-label="回書架">${icon('prev')}<span>書架</span></button>
 <strong>${book.title}</strong>
 <div>${book.dir==='fish'?'<a href="fish/story.mp4" onclick="audio.pause()" target="_blank" rel="noopener" aria-label="看影片">'+icon('video')+'</a>':''}
 <button id="layout" onclick="single=!single;render()"></button>
 <button id="zoom" aria-label="放大閱讀" aria-pressed="false" onclick="zoomBook()"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path class="plus" d="M10 7v6"/></svg></button>
 <button aria-label="專心閱讀" onclick="focusBook()">${icon('expand')}</button></div></nav>
 <section><div class="paper"></div></section>
 <footer><div class="progress"><input type="range" min="0" max="${pageCount()-1}" aria-label="跳到指定頁" oninput="go(+this.value)"><output></output></div>
 <div class="controls"><button id="prev" onclick="turn(-1)" aria-label="上一頁">${icon('prev')}</button>${book.times?'<button id="listen" onclick="listen()"></button>':''}<button id="next" onclick="turn(1)" aria-label="下一頁">${icon('next')}</button></div></footer>
 <button class="exit" aria-label="顯示工具列" onclick="focusBook()">${icon('close')}</button>`
 const area=$('section')
 let start
 area.onpointerdown=e=>{
  if(!e.isPrimary){start=null;return}
  if(e.button===0){start=[e.clientX,e.clientY];area.setPointerCapture(e.pointerId)}
 }
 area.onpointercancel=()=>start=null
 area.onpointerup=e=>{
  if(start==null||!e.isPrimary)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx))return
  if(Math.abs(dx)>30){
   if(!app.classList.contains('zoom')||area.scrollWidth<=area.clientWidth+1)turn(-Math.sign(dx))
   return
  }
  const x=(e.clientX-area.getBoundingClientRect().left)/area.clientWidth
  if(x>.37&&x<.63)return focusBook()
  turn(x>.5?1:-1)
 }
 render();update()
 if(play)listen()
}
function focusBook(){app.classList.toggle('focus')}
function zoomBook(){
 const zoom=app.classList.toggle('zoom')
 $('#zoom').setAttribute('aria-pressed',zoom)
 $('#zoom').setAttribute('aria-label',zoom?'還原大小':'放大閱讀')
 $('section').scrollTo(0,0)
}
const pageCount=()=>book.count??book.times.length
const pair=p=>!single&&p>=2&&p<pageCount()-2
const first=p=>pair(p)?p-p%2:p
function pageWidth(p){
 const available=Math.min(innerWidth/(pair(p)?2:1),innerHeight*.75)
 if(p===0&&available<=460)return 540
 if(book.dir==='moon')return 957
 return book.dir==='pig'&&available>460?1200:750
}
async function render(direction=0){
 const request=++revision
 const n=first(page),two=pair(n),paper=$('.paper')
 const label=n===0?'封面':n===pageCount()-1?'封底':(two?n+'–'+(n+1):n)+' / '+(pageCount()-2)
 $('output').textContent=label
 $('input').value=page
 $('input').setAttribute('aria-valuetext',label)
 $('input').style.setProperty('--read',100*page/(pageCount()-1)+'%')
 $('#prev').disabled=n===0
 $('#next').disabled=n===pageCount()-1
 $('#layout').innerHTML=icon(single?'book':'one')+'<span>'+(single?'雙頁':'單頁')+'</span>'
 $('#layout').setAttribute('aria-label',single?'改看雙頁':'改看單頁')
 const width=pageWidth(n)
 const key=n+':'+two+':'+width
 if(paper.dataset.key===key){paper.removeAttribute('aria-busy');return}
 paper.setAttribute('aria-busy','true')
 const pages=document.createElement('div')
 pages.className='pages'
 const currentBook=book
 async function prepare(p){
  let image
  try{image=await load(src(currentBook,p,width))}
  catch(err){if(!currentBook.ext)throw err;image=await load(currentBook.dir+'/'+p+'.'+currentBook.ext)}
  image.draggable=false
  image.alt=p===0?'封面':p===pageCount()-1?'封底':'第 '+p+' 頁'
  return image
 }
 let images
 try{images=await Promise.all((two?[n,n+1]:[n]).map(prepare))}
 catch{
  if(request===revision){
   paper.removeAttribute('aria-busy')
   audio.pause()
   const retry=document.createElement('button')
   retry.textContent='再試一次';retry.onclick=()=>render()
   $('output').replaceChildren(retry)
  }
  return
 }
 if(request!==revision)return
 pages.append(...images)
 paper.removeAttribute('aria-busy')
 paper.className='paper'+(two?' pair':'')
 paper.dataset.key=key
 const old=paper.firstElementChild,flip=old&&two&&old.children.length===2&&direction
 paper.replaceChildren(pages)
 if(app.classList.contains('zoom'))$('section').scrollTo(0,0)
 if(direction&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(flip){
   const leaf=document.createElement('div')
   leaf.className='leaf'
   const current=paper.firstChild
   const under=old.children[direction>0?0:1].cloneNode()
   under.style.cssText='position:absolute;width:50%;height:100%;top:0;left:'+(direction>0?0:50)+'%'
   paper.append(under)
   leaf.append((direction>0?old:current).lastChild.cloneNode(),(direction>0?current:old).firstChild.cloneNode())
   paper.append(leaf)
   const frames=[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}]
   leaf.animate(direction>0?frames:frames.reverse(),{duration:470,easing:'ease-in-out',fill:'both'}).onfinish=()=>{leaf.remove();under.remove()}
  }else paper.firstChild.animate([{opacity:.45,transform:'translateX('+direction*5+'%) rotateY('+direction*14+'deg)'},{opacity:1,transform:'none'}],250)
 }
 const next=n+(two?2:1)
 const ahead=navigator.connection?.saveData?1:two?4:3
 for(let p=next;p<Math.min(next+ahead,pageCount());p++)
  load(src(book,p,pageWidth(p)),'low').catch(()=>{})
}
function go(p){
 if(p<0||p>=pageCount())return
 const d=Math.sign(p-page);page=p;render(d)
 if(audio.hasAttribute('src'))audio.currentTime=book.times[p]
}
function turn(d){const n=first(page);go(first(n+(d>0&&pair(n)?2:d)))}
function update(){
 if(book?.times)$('#listen').innerHTML=icon(audio.paused?'listen':'pause')+(audio.ended?'重聽':audio.paused?'聆聽':'暫停')
}
async function listen(){
 if(!book?.times)return
 if(!audio.paused)return audio.pause()
 if(audio.ended)go(0)
 if(!audio.hasAttribute('src')){
  audio.src=book.dir+'/story.mp3'
  audio.currentTime=book.times[page]
 }
 try{await audio.play()}catch(e){if(book?.times&&e.name!=='AbortError')$('#listen').textContent='再試一次'}
}
audio.onplay=audio.onpause=audio.onended=update
audio.ontimeupdate=()=>{
 if(!book?.times||audio.paused||audio.seeking)return
 const p=book.times.findLastIndex(t=>t<=audio.currentTime+.001)
 if(p!==page){const d=Math.sign(p-page);page=p;render(d)}
}
portrait.onchange=()=>{if(book){single=portrait.matches;render()}else choose(selected,false)}
window.addEventListener('resize',()=>{if(!book)choose(selected,false)})
document.onkeydown=e=>{
 if(!book){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   choose(selected+(e.key==='ArrowLeft'?-1:1))
  }
  return
 }
 if(e.key==='Escape')return app.classList.contains('focus')?focusBook():home()
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
}
home()
if(location.hash==='#moon')openBook(books.findIndex(b=>b.dir==='moon'))
