// Freeze the dolly at its actual position on the first deliberate gesture.
import {clamp} from './path.js'
export function framing(canvas,redraw){
  const pose={pan:0,tilt:0,zoom:1,manual:false,travel:0}
  const points=new Map()
  let pinch=0,moved=false
  function gap(){
    const [p,q]=points.values()
    return Math.hypot(p.x-q.x,p.y-q.y)
  }
  function setZoom(z){
    pose.manual=true
    pose.zoom=clamp(z,.55,1.14)
    redraw()
  }
  function recenter(){
    pose.pan=pose.tilt=0;pose.zoom=1;pose.manual=false
    redraw()
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    if(points.size===0)moved=false
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(points.size>1){pinch=gap();moved=true}
  })
  canvas.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId)
    if(!p)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(!moved&&Math.hypot(dx,dy)<6)return
    moved=true;p.x=e.clientX;p.y=e.clientY
    if(points.size===2){
      const next=gap()
      if(next>8&&pinch>8)setZoom(pose.zoom*pinch/next)
      pinch=next
    }else if(points.size===1){
      pose.manual=true
      pose.pan=clamp(pose.pan-dx/canvas.clientWidth*.395*pose.zoom,-.235,.235)
      pose.tilt=clamp(pose.tilt+dy/canvas.clientHeight*.27*pose.zoom,-.135,.135)
      redraw()
    }
  })
  function release(e){
    points.delete(e.pointerId)
    if(points.size===2)pinch=gap()
    if(moved&&e.type==='pointerup')e.stopPropagation()
  }
  for(const kind of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(kind,release)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const dy=e.deltaMode===1?e.deltaY*16:e.deltaY
    setZoom(pose.zoom*Math.exp(clamp(dy*.00112,-.38,.38)))
  },{passive:false})
  canvas.addEventListener('dblclick',recenter)
  return {pose,recenter}
}
