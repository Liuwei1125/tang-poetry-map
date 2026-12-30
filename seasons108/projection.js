import {$} from '../view.js'
import {prefs} from './preferences.js'
import {stage as river} from '../listening/stage.js'
import {stage as apricot} from '../trio/spring/stage.js'
import {stage as summit} from '../trio/summit/stage.js'
import {landscape} from './landscape.js'
import {direction} from './score.js'

const special={46:[river,26.004],30:[apricot,19.24],13:[summit,22.89]}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
function verses(p,r){
 const out=[]
 p.lines.forEach((line,i)=>{
   const phrase=line.replace(/[。！？]$/,'').split(/[，？！]/)
   let cut=p.id===1&&i===0?3:p.id===47&&i===1?2:1
   const start=r.times[i],end=r.times[i+1]??r.seconds
   const a=phrase.slice(0,cut).join('，'),b=phrase.slice(cut).join('，')
   out.push([start,a])
   if(b)out.push([r.mid?.[i]??(start+(end-start)*a.length/(a.length+b.length)),b])
 })
 return out
}
function button(id,html,label,fn){
 const el=document.createElement('button')
 el.innerHTML=html;el.id=id;el.title=label;el.setAttribute('aria-label',label);el.onclick=fn
 return el
}
export function projection(art,climate,audio){
 const body=document.body,holder=$('screening'),pool=$('pool'),letter=$('inscription')
 const sheet=button('fold','诗文','展开诗文、朗读与分享',()=>fold(!body.classList.contains('expanded')))
 $('sceneTop').append(sheet)
 $('player').prepend(button('prevShot',$('previous').innerHTML,'上一首',()=>$('previous').click()))
 $('player').append(button('nextShot',$('next').innerHTML,'下一首',()=>$('next').click()))
 const share=button('print',$('showArt').innerHTML,'分享诗笺与无字壁纸',()=>$('showArt').click())
 $('sceneTop').append(share)
 $('folio').onclick=()=>fold(true)
 const right=$('nextShot')
 let p,r,scope,token=0,clock=0,parts=[],last='',lastSec=0,bound,visited=false,layer
 function fold(v){
   body.classList.toggle('expanded',v)
   sheet.setAttribute('aria-expanded',v);sheet.innerText=v?'收起':'诗文'
   $('reading').inert=!v&&!!p&&prefs.mode!=='classic'
 }
 function line(sec){
   let j=-1
   for(let i=0;i<parts.length;i++)if(sec+.07>=parts[i][0])j=i
   const phrase=parts[j]?.[1]||''
   if(phrase===last)return
   last=phrase
   const el=$('sentence')
   el.textContent=phrase
   el.style.setProperty('--chars',Math.max(7,phrase.length))
   if(phrase)el.animate([{opacity:0},{opacity:1}],{duration:310,easing:'ease-out'})
 }
 const sounds={boat:'oar',water:'splash',flower:'leaves',leaf:'leaves',bird:'bird',falls:'gust',spray:'drip',rock:'step',flap:'bird',cloud:'gust',wing:'bird'}
 function tap(kind,pan=0,gain=1){audio.tap(sounds[kind]||kind,pan,gain)}
 function release(){
   ++token
   scope?.dispose();scope=null;pool.replaceChildren()
   holder.hidden=letter.hidden=true
   delete body.dataset.activeScene
   delete body.dataset.readyScene
   holder.style.backgroundImage=''
 }
 async function mount(){
   release()
   if(!p)return
   const id=p.id,key=token,flat=prefs.mode==='flat',d=direction(id)
   const classic=prefs.mode==='classic'
   fold(classic)
   if(classic){body.dataset.readyScene='classic';return}
   body.dataset.activeScene='true'
   holder.hidden=letter.hidden=false
   holder.style.backgroundImage='url("'+cleanArt[id]+'")'
   holder.style.backgroundPosition=d.x*100+'% 50%'
   const canvas=document.createElement('canvas')
   canvas.setAttribute('aria-label',p.title+'，轻触景物，拖动取景，双击复位')
   canvas.style.opacity=0;pool.append(canvas)
   const study=!flat&&special[id]
   try{
     const drawn=study?await study[0](canvas,null,id===46?passagePlates:{},tap):await landscape(canvas,id,flat,tap)
     if(token!==key){drawn.dispose();return}
     scope=drawn;bound=study?.[1]||0;layer=canvas
     let down
     canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?e:null})
     canvas.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>6)down=null})
     canvas.addEventListener('pointerup',e=>{
        if(e.isPrimary&&down&&e.button===0&&scope===drawn)drawn.touch(e.clientX/canvas.clientWidth,e.clientY/canvas.clientHeight)
        down=null
     })
     if(key===token){show(lastSec);canvas.style.opacity=1;body.dataset.readyScene=flat?'flat':study?'studio':'depth'}
   }catch(e){
     console.error('画面载入失败',id,e)
     if(key===token){canvas.remove();body.dataset.readyScene='still'}
   }
 }
 function show(sec){
   if(!scope)return
   const sky=climate.exposure
   const f=sec/r.seconds
   const dark=sky?.manual?sky.dark-sky.reference:0
   const shift=sky?.custom?[-4,10,-18,-8][Math.round(sky.season)%4]:0
   const grade=dark||shift?'brightness('+clamp(1-dark*.52,.48,1.6)+') hue-rotate('+shift+'deg) saturate('+(shift===-8?.52:1)+')':''
   if(layer.style.filter!==grade)layer.style.filter=grade
   scope.render(bound?f*bound:sec,clock,false,sky)
 }
 addEventListener('scenery',e=>{
   if(!p)return
   if(e.detail==='tone')art.setPoem(p)
   else if(e.detail==='mode')mount()
   else scope?.recenter()
 })
 return {
   open(poem,vis){
     p=poem;visited=!!vis;last='';lastSec=clock=0
     const d=direction(p.id)
     body.style.setProperty('--face',d.x*100+'%')
     body.dataset.side=d.side
     body.dataset.ink=d.ink
     $('captionTitle').textContent=p.title
     $('byline').textContent=p.author+' · '+p.place
     $('sentence').textContent=''
     $('folio').classList.toggle('long',p.title.length>8)
     $('prevShot').disabled=!vis&&$('previous').disabled
     right.disabled=!vis&&$('next').disabled
     right.title=vis?'跳过本首，继续行程':'下一首'
     right.setAttribute('aria-label',right.title)
     $('prevShot').title=vis?'重听本首':'上一首'
     mount()
   },
   track(rec){r=rec;parts=verses(p,r);scope?.track?.(r,parts)},
   frame(dt,sec,env){
     if(prefs.mode==='classic')return false
     if(!body.dataset.activeScene)return false
     clock+=dt
     lastSec=sec
     env.animateClimate?.(sec/r.seconds)
     if(scope&&scope.record!==r&&scope.track){scope.record=r;scope.track(r,parts)}
     line(sec);show(sec)
     return true
   },
   reset(){scope?.reset();scope?.recenter()},
   close(){release();p=null;fold(false);delete body.dataset.side;delete body.dataset.ink},
   get active(){return !!p&&prefs.mode!=='classic'}
 }
}
