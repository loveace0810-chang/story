const app=document.querySelector('#app'), audio=document.querySelector('audio')
const books=[
 {title:'小豬阿力變強壯',dir:'pig',times:[0,23.667,38.25,51.625,63.583,75.375,94.542,109.5,128,140.583,152.125,166,185.875]},
 {title:'小魚找媽媽',dir:'fish',times:fishTimes,covers:true,ext:'png'}
]
const imagePath=(b,p)=>b.dir+'/'+p+'.'+(b.ext||'jpg')
const icons=['M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[i]}"/></svg>`
let book,page,mode
function home(){
 mode='home'
 audio.pause()
 app.className=''
 app.innerHTML='<h1>亦宸的<span>原創故事集</span></h1><div class="library">'+books.map((b,i)=>`
 <article><button class="cover" onclick="readBook(${i})"><img src="${imagePath(b,0)}" alt="${b.title}"></button>
 <div class="actions"><button onclick="readBook(${i})">${icon(0)}看故事</button></div></article>`).join('')+'</div>'
}
const back='<button onclick="home()">‹ 回書架</button>'
function readBook(i){
 book=books[i]
 mode='read'
 audio.src=book.dir+'/story.mp3'
 app.className='reader '+book.dir
 app.innerHTML=`<nav>${back}<strong>${book.title}</strong><button id="listen" class="primary" onclick="listen()">▶ 聆聽</button></nav>
 <div class="spread"><div class="binding"></div></div>
 <footer><button onclick="turn(-1)">‹ 上一頁</button><output></output><button onclick="turn(1)">下一頁 ›</button></footer>
 <small>點左右頁或滑動翻頁　·　聆聽時自動翻頁${book.covers?'　<a href="fish/story.mp4" target="_blank" rel="noopener" onclick="audio.pause()">看影片</a>':''}</small>`
 const area=app.querySelector('.spread')
 let start
 area.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   start=e.clientX
   area.setPointerCapture(e.pointerId)
 }
 area.onpointercancel=()=>{start=undefined}
 area.onpointerup=e=>{
   if(!e.isPrimary||start===undefined)return
   const diff=e.clientX-start
   start=undefined
   const tap=page===0?1:page===book.times.length-1?-1:e.clientX>innerWidth/2?1:-1
   turn(Math.abs(diff)>32?Math.sign(-diff):tap)
 }
 page=null
 show(0)
}
// Each opening has an even left page and an odd right page.
function sheet(p,cover=false){
 if(!cover&&(p<1||p>24))return ''
 const label=cover?(p===0?'封面':'封底'):'第 '+p+' 頁'
 return `<div class="sheet ${p%2?'right':'left'}"><img draggable="false" src="${imagePath(book,p)}" alt="${label}"></div>`
}
const offset=n=>n===0||n===13?'-25%':n===12||n===-1?'25%':'0%'
function show(index){
 const shift=book.covers?1:0
 const prev=page===null?null:page-shift
 page=index
 const n=index-shift
 const binding=app.querySelector('.binding')
 const left=2*n
 const cover=n===-1||n===13
 const still=cover?sheet(n===-1?0:25,true):sheet(left)+sheet(left+1)
 binding.getAnimations().forEach(a=>a.cancel())
 binding.style.transform='translateX('+offset(n)+')'
 if(!cover&&prev!==null&&prev>=0&&prev<=12&&Math.abs(prev-n)===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const first=2*Math.min(prev,n)
   // The turning leaf carries the odd page on its front and the next even page on its back.
   binding.innerHTML=sheet(first)+sheet(first+3)+
    '<div class="leaf">'+sheet(first+1)+sheet(first+2)+'</div>'
   const leaf=binding.querySelector('.leaf')
   const timing={duration:610,easing:'cubic-bezier(.38,.06,.24,1)',fill:'both'}
   const frames=[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}]
   binding.animate([{transform:'translateX('+offset(prev)+')'},{transform:binding.style.transform}],{duration:timing.duration,easing:timing.easing})
   const flip=leaf.animate(n>prev?frames:frames.reverse(),timing)
   flip.onfinish=()=>{if(leaf.isConnected)binding.innerHTML=still}
 }else binding.innerHTML=still
 for(const p of [left-2,left-1,left+2,left+3]){
   if(p>=1-shift&&p<=24+shift)new Image().src=imagePath(book,p)
 }
 app.querySelector('output').textContent=cover?(n===-1?'封面':'封底'):(n===0?'1':n===12?'24':left+'–'+(left+1))+' / 24'
 app.querySelector('footer button').disabled=index===0
 app.querySelector('footer button:last-child').disabled=index===book.times.length-1
}
function turn(d){
 if(page+d<0||page+d>=book.times.length)return
 show(page+d)
 audio.currentTime=book.times[page]
 update()
}
function update(){
 if(mode==='read')app.querySelector('#listen').textContent=audio.ended?'↻ 重聽':audio.paused?'▶ 聆聽':'Ⅱ 暫停'
}
async function listen(){
 if(!audio.paused)return audio.pause()
 if(audio.ended){audio.currentTime=0;show(0)}
 try{await audio.play()}catch(e){if(mode==='read'&&e.name!=='AbortError')app.querySelector('small').textContent='無法播放，請確認音檔是否存在。'}
}
audio.onplay=audio.onpause=audio.onended=update
audio.ontimeupdate=()=>{
 if(mode!=='read'||audio.paused||audio.seeking)return
 const n=book.times.findLastIndex(t=>t<=audio.currentTime+.001)
 if(page!==n)show(n)
}
document.onkeydown=e=>{
 if(e.key==='Escape')home()
 if(mode==='read'&&['ArrowLeft','ArrowRight'].includes(e.key))turn(e.key==='ArrowLeft'?-1:1)
}
home()
