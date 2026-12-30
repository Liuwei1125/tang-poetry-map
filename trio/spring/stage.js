import * as T from 'three'
import {grove} from './grove.js'
import {breeze} from './breeze.js'
import {framing} from '../../listening/framing.js'
import {passage,clamp,ease,mix} from '../../listening/path.js'
import poemFile from '../../docs/scene/spring/poem.webp'
import pathFile from '../../docs/scene/spring/path.webp'
import sprayFile from '../../docs/scene/spring/spray.webp'
const {min,max,atan,PI,abs,sin,cos,exp,hypot}=Math
const A=1672/941
const step=(a,b,v)=>ease((v-a)/(b-a))
const name='大林寺桃花 · 寻春.jpg'
const uni=value=>({value})
function makeNoise(rand){
  const b=Uint8Array.from({length:256*256*4},()=>rand()*256)
  const t=new T.DataTexture(b,256,256)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
function issue(canvas){
  const link=document.createElement('a')
  link.download=name;link.href=canvas.toDataURL('image/jpeg',.982);link.click()
}
function view(aspect,pose){
  const portrait=step(1.624,.523,aspect)
  const span=min(.936*pose.zoom,.976,(A-.046)/aspect)
  const half=span*aspect*.5,wide=span*.5
  const desiredX=.5+.102*portrait+.008*step(1,.59,aspect)
  const x=clamp((desiredX-.5)*A+pose.pan,half-A*.5+.012,A*.5-half-.012)
  const y=clamp(.003-.055*step(1.965,2.65,aspect)+pose.tilt,wide-.489,.489-wide)
  return {span,x,y}
}
function lite(canvas,quiet,hit){
 const c=canvas.getContext('2d',{alpha:false}),img=new Image()
 img.src=poemFile
 return img.decode().then(()=>{
    let W=1,H=1,last=0
    const ctl=new AbortController()
    const {pose,recenter}=framing(canvas,()=>render(0,last))
    function draw(w,h){
      const a=w/h,{x,y,span}=view(a,pose)
      c.drawImage(img,836+(x-a*span*.5)*941,470.5+(-y-span*.5)*941,a*span*941,span*941,0,0,w,h)
      if(quiet)return
      for(let i=0;i<40;i++){
        const r=last/(6+(i%7)*.5)+i*.719,u=r-Math.floor(r)
        const px=(.294+sin(i*2.543)*.369-.214*u+.043*cos(i+u*9.))*1.77
        const py=.41-u
        const z=min(w,h)*(.002+.004*abs(sin(i)))
        c.fillStyle='rgba(255,192,185,.72)';c.beginPath()
        c.ellipse(w*.5+(px-x)*h/span,h*.5-(py-y)*h/span,z,z*(.1+.6*abs(sin(i+last))),i+2*last,0,PI*2);c.fill()
      }
    }
    function render(t,clock){
       last=clock;draw(canvas.width,canvas.height)
    }
    function resize(){
       W=max(1,canvas.clientWidth);H=max(1,canvas.clientHeight)
       const k=min(2,devicePixelRatio||1)
       canvas.width=W*k;canvas.height=H*k;render(0,last)
    }
    function save(){const k=2560/max(W,H);canvas.width=W*k;canvas.height=H*k;draw(canvas.width,canvas.height);issue(canvas);resize()}
    resize();window.addEventListener('resize',resize,{signal:ctl.signal})
    document.documentElement.dataset.surface='spring-lite'
    return {render,save,quiet,recenter,reset(){},touch(x,y){hit(y<.33?'flower':y>.7?'step':'bell',x*2-1,.8)},dispose(){ctl.abort()}}
 })
}
export async function stage(canvas,_,plates,hit){
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
  const opts={alpha:false,antialias:true,powerPreference:'high-performance'}
  const gl=canvas.getContext('webgl2',opts)
  if(!gl)return lite(canvas,quiet,hit)
  const renderer=new T.WebGLRenderer({...opts,canvas,context:gl})
  let seed=1733
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const loader=new T.TextureLoader()
  const [path,poem,spray]=await Promise.all([pathFile,poemFile,sprayFile].map(f=>loader.loadAsync(f)))
  for(const map of [path,poem,spray])map.anisotropy=4
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.05,62)
  const uniforms={clock:uni(0),breeze:uni(0),gleam:uni(0),quiet:uni(quiet?0:1),gaze:uni(0),stride:uni(0),px:uni(1),grain:uni(makeNoise(rand))}
  const ctx={scene,uniforms,rand,path,poem,spray,small:canvas.clientWidth<700}
  const {height,travel}=grove(ctx)
  const air=breeze(ctx,height)
  let w=1,h=1,aspect=1,elapsed=0,t0=0,stamp=-50,wave=-50,alive=true,first=false
  const {pose,recenter}=framing(canvas,()=>{if(first&&alive)render(t0,elapsed,true)})
  const ctl=new AbortController()
  let load=0,budget=1
  function resolution(scale){
    uniforms.px.value=scale*h/940
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
  }
  function precision(){resolution(min(2.25,devicePixelRatio||1,Math.sqrt(2850000/(w*h)))*budget)}
  function resize(){
    w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);aspect=w/h
    precision();if(first&&alive)render(t0,elapsed,true)
  }
  function frame(t){
    const {x,y,span}=view(aspect,pose)
    // Only two axial camera moves, with a long static hold in between.
    // The meter scale is calibrated at the traveler's staff, 7.4 m away.
    if(!pose.manual&&!quiet&&window.cineMove)pose.travel=.247*passage(t,8.91,12.14)+.242*passage(t,15.63,19.24)
    const ax=pose.pan*.253,ay=pose.tilt*.239
    camera.position.set(ax,ay,-pose.travel)
    camera.clearViewOffset()
    camera.fov=360/PI*atan(span*.5)
    camera.setViewOffset(w,h,h*(x-ax*.113)/span,h*(-y+ay*.113)/span,w,h)
    camera.updateMatrixWorld()
  }
  function render(t,c,force=false){
    if(!alive)return
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);aspect=w/h;precision()}
    const dt=c-elapsed
    t0=t;elapsed=c
    const ct=quiet?0:c
    const rush=step(8.79,10.91,t)*(1.-step(11.02,14.7,t))+.49*step(16.18,17.95,t)*(1.-step(18.07,21.61,t))
    const dtap=c-stamp
    const puff=step(0,.21,dtap)*(1.-step(.23,2.71,dtap))
    uniforms.clock.value=ct
    uniforms.breeze.value=quiet?0:rush+1.26*puff
    uniforms.gaze.value=quiet?0:step(8.91,11.55,t)*(1.-step(14.38,18.3,t))
    uniforms.gleam.value=quiet?.28:.71*rush+.41*step(.1,1.05,c-wave)*(1.-step(1.,4.21,c-wave))+.17*sin(.61*ct)
    frame(t);travel(quiet?5:t);air.frame(ct,t,quiet)
    renderer.render(scene,camera)
    first=true
    if(!force&&!quiet&&dt>0&&dt<.24){
      load=clamp(load+(dt>.07?1:-.54),0,72)
      if(load>50&&budget>.68&&canvas.width*canvas.height>800000){budget*=.84;load=0;precision()}
    }
  }
  const cast=new T.Raycaster()
  function touch(px,py){
    if(!alive)return
    cast.setFromCamera({x:px*2-1,y:1-py*2},camera)
    const ray=cast.ray,pan=px*1.72-.86
    let d=7.5,x=0,y=0
    for(let n=0;n<5;n++){
      const p=ray.at((-d-ray.origin.z)/ray.direction.z,new T.Vector3())
      x=836+941*p.x/d;y=470.5-941*p.y/d;d=height(x,y)
    }
    if((x>843&&x<1392&&y>236&&y<578)||(x>1061&&x<1396&&y>171&&y<311)){
       wave=elapsed
       hit('bell',pan,.9)
       if(!quiet)air.bird(548,379,elapsed)
    }else if((x<376&&y>326||x<257&&y<363||x<529&&y>418&&y<616)){
       hit('bird',pan,.8)
       if(!quiet)air.bird(x,y,elapsed)
    }else{
       stamp=elapsed
       const steps=y>576&&x>588&&x<1328
       hit(steps?'step':y<391?'flower':'leaf',pan,.85)
       if(!quiet)air.shower(x,steps?y-68:y,min(7.74,d-.21),elapsed)
    }
  }
  function save(){
    if(!alive)return
    try{
      resolution(2560/max(w,h))
      renderer.render(scene,camera);issue(canvas)
    }finally{precision();renderer.render(scene,camera)}
  }
  function reset(){
    wave=stamp=-50;air.abandon()
  }
  function dispose(){
    if(!alive)return
    alive=false;ctl.abort()
    const objects=new Set([path,poem,spray,uniforms.grain.value])
    scene.traverse(m=>{
       if(m.geometry)objects.add(m.geometry)
       if(m.material)objects.add(m.material)
       if(m.isInstancedMesh)objects.add(m)
    })
    for(const obj of objects)obj.dispose()
    scene.clear();renderer.dispose();renderer.forceContextLoss()
  }
  resize()
  for(const [el,type] of [[window,'resize'],[canvas,'webglcontextrestored']])el.addEventListener(type,resize,{signal:ctl.signal})
  document.documentElement.dataset.surface='spring'
  return {render,recenter,touch,quiet,reset,save,dispose}
}
