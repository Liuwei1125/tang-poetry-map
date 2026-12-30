import {$} from '../view.js'
import {direction} from './score.js'
export const prefs={mode:'depth',tone:'clear',push:!matchMedia('(prefers-reduced-motion: reduce)').matches}
const key='poem.scenery.1'
export function init(){
 const body=document.body,look=$('look')
 try{
  const o=JSON.parse(localStorage.getItem(key))
  if(['depth','flat','classic'].includes(o?.mode))prefs.mode=o.mode
  if(o?.tone==='aged')prefs.tone=o.tone
  if(typeof o?.push==='boolean')prefs.push=o.push
 }catch{}
 window.aim=id=>direction(id).x
 window.frameImage=(img,id)=>{
   img.src=artThumbs[id]
   img.style.objectPosition=(prefs.tone==='aged'?50:100*window.aim(id))+'% 48%'
 }
 const notes={depth:'近处与远处分层。拖动看视差，滚轮或双指缩放，轻触画中景物。',flat:'在同一平面欣赏画面，保留风物动效与声音。可拖动取景，双击还原。',classic:'使用原版三维模型与运镜，可拖动环视。'}
 function select(changed){
   window.cineMove=prefs.push
   body.dataset.mode=prefs.mode
   body.dataset.tone=prefs.tone
   if(!changed||changed==='tone'){
     Object.assign(paintings,prefs.tone==='aged'?oldPrint:cleanArt)
     Object.assign(artThumbs,prefs.tone==='aged'?oldThumb:cleanThumb)
     if(changed){dispatchEvent(new Event('art-changed'));dispatchEvent(new Event('poem-cards-changed'))}
   }
   for(const btn of look.querySelectorAll('button[data-mode],button[data-tone]')){
     const k=btn.dataset.mode?'mode':'tone'
     btn.setAttribute('aria-pressed',prefs[k]===btn.dataset[k])
     btn.onclick=()=>{if(prefs[k]!==btn.dataset[k]){prefs[k]=btn.dataset[k];select(k)}}
   }
   $('modeNote').textContent=notes[prefs.mode]
   $('moveRow').hidden=prefs.mode==='classic'
   $('moveSwitch').setAttribute('aria-pressed',prefs.push)
   if(changed){
     try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
     dispatchEvent(new CustomEvent('scenery',{detail:changed}))
   }
 }
 $('settings').onclick=()=>{
   const id=+body.dataset.poem||30
   look.querySelector('[data-tone=clear] img').src=cleanThumb[id]
   look.querySelector('[data-tone=aged] img').src=oldThumb[id]
   $('applyLook').textContent=body.dataset.poem?'回到诗境':'回到地图'
   look.showModal()
 }
 $('applyLook').onclick=$('done').onclick=()=>look.close()
 look.onclick=e=>{if(e.target===look&&(e.offsetX<0||e.offsetY<0||e.offsetX>look.clientWidth||e.offsetY>look.clientHeight))look.close()}
 $('moveSwitch').onclick=()=>{prefs.push=!prefs.push;select('push')}
 select()
}
