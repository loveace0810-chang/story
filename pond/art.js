// Shared layered artwork. All fish face left in the same 300 × 180 coordinate space.
const bodyPath='M53 99 Q72 67 112 62 Q152 47 176 85 L165 111 Q125 94 106 113 Q91 84 76 96 L70 110 L56 111Z'
const bellyPath='M67 131 Q108 123 119 111 Q142 110 168 94 Q160 121 148 128 Q135 135 120 130 Q104 146 67 131Z'
const tailPath='M172 74 C188 70 176 41 217 18 Q254 -6 284 14 C258 36 269 70 233 80 Q279 78 292 161 C220 153 200 158 179 104 Q169 92 172 74Z'
const whiskers=['M59 117Q19 95 8 127','M60 120Q20 128 30 161']
const tailCut='M172 74 C183 65 174 28 179 0 H300 V180 H232 Q213 147 192 138 Q174 121 162 118 Q168 107 179 104 Q169 92 172 74Z'
const defs=`<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="orange" x2=".15" y2="1"><stop stop-color="#ffb33b"/><stop offset=".45" stop-color="#fc5623"/><stop offset=".92" stop-color="#ffd986"/></linearGradient>
<linearGradient id="leaf" x2=".45" y2="1"><stop stop-color="#c7eb6f"/><stop offset="1" stop-color="#418544"/></linearGradient>
<linearGradient id="gold" x2=".25" y2="1"><stop stop-color="#fff899"/><stop offset="1" stop-color="#ffaf29"/></linearGradient>
<linearGradient id="shell" x2=".3" y2="1"><stop stop-color="#b9cc54"/><stop offset="1" stop-color="#357859"/></linearGradient>
<linearGradient id="stone" x2=".2" y2="1"><stop stop-color="#b2cc65"/><stop offset=".28" stop-color="#627b50"/><stop offset="1" stop-color="#344c56"/></linearGradient>
<linearGradient id="pearl" x1=".5" x2=".55" y2="1"><stop stop-color="#ffe5bd" stop-opacity=".02"/><stop offset=".52" stop-color="#fff5df" stop-opacity=".72"/><stop offset=".82" stop-color="#fff9ed"/><stop offset="1" stop-color="#f1c7a2" stop-opacity=".32"/></linearGradient>
<radialGradient id="mark"><stop stop-color="#241b25"/><stop offset=".8" stop-color="#392b2c"/><stop offset="1" stop-color="#442d2e" stop-opacity=".64"/></radialGradient>
<clipPath id="finMask"><path d="${tailCut}"/></clipPath>
<clipPath id="trunkMask"><path clip-rule="evenodd" d="M0 0H300V180H0Z ${tailCut}"/></clipPath>
<clipPath id="tummyMask"><path d="${bellyPath}"/></clipPath>
<clipPath id="bodyMask"><path d="${bodyPath}"/></clipPath></defs></svg>`
const svg=(s,box='0 0 120 100')=>'<svg viewBox="'+box+'" aria-hidden="true">'+s+'</svg>'
const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>'
const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
const stroke=(d,c='#74332c',w=3)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"')
const group=(s,tf)=>'<g transform="'+tf+'">'+s+'</g>'
const red='url(#orange)',white='#fff9de',ghost='#b8d7d777',leaf='url(#leaf)',gold='url(#gold)'
// Drawing, memory and the final comparison all use the same painted fish.
const spotPath='M103 67Q113 54 138 60Q151 63 154 78Q145 91 124 85Q107 83 103 67'
function painted(filter='none',opacity=1){
 return '<image href="mama.webp" width="250" height="180" preserveAspectRatio="none" x="45" y="0" opacity="'+opacity+'" style="filter:'+filter+'"/>'
}
function clipped(id,content){return '<g clip-path="url(#'+id+')">'+content+'</g>'}
function pieceArt(belly,i){
 if(belly){
  const fill=['url(#pearl)','#ffcc3a','#ed84ab'][i]
  return svg(clipped('tummyMask',painted())+path(bellyPath,fill,'stroke="#bc8860" stroke-width="1.6" fill-opacity=".92"'),'48 76 140 78')
 }
 const tail=clipped('finMask',painted(i===2?'hue-rotate(190deg)':'none'))
 return svg(group(tail,i===1?'translate(109 42) scale(.51)':'translate(0)'),'75 -6 308 192')
}
function fish(level=6,type='mom',overlay=''){
 if(type==='kid')return pic('kid')
 const tiny=type==='tiny'
 const image=painted(type==='yellow'?'hue-rotate(19deg) saturate(1.55) brightness(1.15)':'none')
 const tail=group(clipped('finMask',level<3?painted('grayscale(1)',.25):image),tiny?'translate(89 49) scale(.49)':'translate(0)')
 const body=clipped('trunkMask',level===0?painted('grayscale(1)',.54):image)
 const spot=level>=4&&type!=='plain'?path(spotPath,'url(#mark)','opacity=".94"'):''
 const hairs=whiskers.map((d,k)=>level>=5+k&&!(k&&type==='one')?stroke(d,'#714321',3.8)+stroke(d,'#fff9df',2.25):'').join('')
 const belly=level>=2?path(bellyPath,'url(#pearl)','opacity=".67"'):level===1?path(bellyPath,'#bbd3d9'):''
 return svg(body+'<g class="tail" style="transform-origin:175px 95px">'+tail+'</g>'+belly+spot+hairs+overlay,'0 0 300 180')
}
const heart=path('M60 92C-48 24 32 -19 60 26C90 -19 168 24 60 92','#ff617e','stroke="white" stroke-width="5"')
function pic(name){return '<img draggable="false" alt="" src="'+name+'.webp">'}
function art(n){
 const key=({0:'dragon',1:'shrimp',2:'snail',3:'crab',4:'frog',5:'tadpole',6:'chick',7:'duck',8:'turtle',9:'egret'})[n]
 if(key)return pic(key)
 if(n===10)return fish()
 if(n===11)return '<i class="ali"></i>'
 return ''
}
