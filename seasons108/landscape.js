import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {framing} from '../listening/framing.js'
import {clamp,ease,passage} from '../listening/path.js'
import {almanac} from '../almanac.js'
import {air} from './air.js'
import {flight} from './flight.js'
import {direction} from './score.js'
import fragmentShader from './light.glsl'
const {min,max,abs,sin,exp,PI,atan}=Math
const unit=value=>({value})
const vertexShader=`
  varying vec2 st;
  varying float nearField;
  attribute float proximity;
  void main(){
     st=uv;
     nearField=proximity;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
// Unproject along the source camera's rays. Disparity changes perspective under
// translation. The 2D edition keeps the original field of view on a single plane.
async function readDepth(id){
 const src=meshData[id]
 let data
 if(src.startsWith('./')){
   const response=await fetch(src)
   if(!response.ok)throw Error('无法载入景深 '+id)
   data=new Uint8Array(await response.arrayBuffer())
 }else data=Uint8Array.from(atob(src),c=>c.charCodeAt(0))
 const depth=unzlibSync(data)
 if(depth.length!==384*216)throw Error('景深尺寸错误 '+id)
 return depth
}
function relief(depth,aspect,flat){
 const w=384,h=216
 const geo=new T.PlaneGeometry(1,1,w-1,h-1)
 const pos=geo.attributes.position,uv=geo.attributes.uv
 const proximity=new Float32Array(pos.count)
 for(let i=0;i<pos.count;i++){
   const side=i%w
   let q=depth[i]
   if(side>0&&side<w-1&&i>=w&&i<pos.count-w)q=(q*4+depth[i+1]+depth[i-1]+depth[i+w]+depth[i-w])*.125
   const n=proximity[i]=q/255
   const D=flat?7:1/(.039+.188*n)
   pos.setXYZ(i,(uv.getX(i)-.5)*D*aspect,(uv.getY(i)-.5)*D,-D)
 }
 geo.setAttribute('proximity',new T.BufferAttribute(proximity,1))
 return geo
}
export async function landscape(canvas,id,flat,tap){
 const [tex,depth]=await Promise.all([new T.TextureLoader().loadAsync(cleanArt[id]),readDepth(id)])
 if(!canvas.isConnected){tex.dispose();return {dispose(){}}}
 const A=tex.image.width/tex.image.height
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 let seed=id*1428+3
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const d=direction(id),scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.1,52)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
 renderer.setClearColor(0x182228)
 tex.anisotropy=4
 const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*256),256,256)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 const sky=almanac(id),night=+(sky.h>18.7||sky.h<5.4)
 const smoke={8:[.951,.661,.109,.3],59:[.588,.578,.203,.24],82:[.894,.462,.32,.22],85:[.822,.407,.36,1]}
 const uniforms={
    clockT:unit(0),aspect:unit(A),life:unit(0),clouds:unit(noise),negative:unit(tex),
    source:unit(new T.Vector3(...d.sun)),lake:unit(new T.Vector4(...(d.water||[-1,-1,0,0]))),
    plume:unit(new T.Vector4(...(smoke[id]||[0,0,0,0]))),brook:unit(id===13?new T.Vector4(.535,.20,.044,.795):new T.Vector4(0,0,0,0)),
    twilight:unit(0),flurry:unit(+(d.kind==='rain')),fish:unit(+(id===1)),
    impact:unit(new T.Vector3(0,0,-100)),weather:unit(new T.Vector4(0,0,0,0)),
    pulse:unit(0),gust:unit(0),split:unit(flat?0:1),wind:unit(d.wind),
    night:unit(night),fire:unit(+([4,8,34,41,44,45,46,48,51,58,59,63,68,74,76,81,82,89,90,91,95,97,100,107].includes(id))),
    storm:unit(+(d.kind==='rain'||d.kind==='snow')),dawn:unit(0)
 }
 const surface=new T.Mesh(relief(depth,A,flat),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide}))
 surface.frustumCulled=false
 scene.add(surface)
 const particles=air(scene,d,rand,uniforms)
 const fly=flight(scene,d,A,flat,rand)
 const {pose,recenter}=framing(canvas,()=>{if(alive)render(t0,c0,true,climate)})
 const ray=new T.Raycaster()
 let alive=true,t0=0,c0=0,w,h,aspect,climate,then=0,flow=0,visit=-100
 let begin=4,end=18,peak=8,first=6,second=14,flightTime=7.6,stop1,stop2
 let quality=innerWidth<760?1.2:2.2,load=0
 function track(record,parts){
   const pick=i=>parts[clamp(i,0,parts.length-1)][0]
   begin=pick(0);end=record.seconds;peak=pick(d.beat)
   const main=clamp(d.beat,1,parts.length-2)
   const gap=min(4,.22*(end-begin))
   first=pick(min(main,Math.floor(parts.length*.33)))+.12
   second=max(first+gap+1.16,pick(max(main+1,parts.length-1))-.23)
   second=min(end-.68*gap,second)
   stop1=min(first+gap,second-.33)
   stop2=min(end,second+gap*1.18)
   flightTime=max(0,peak-(d.bird==='egret'?3.5:3.95))
 }
 function resize(){
   w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);aspect=w/h
   const px=min(devicePixelRatio,Math.sqrt(quality*1e6/(w*h)))
   renderer.setSize(Math.round(w*px),Math.round(h*px),false)
 }
 function render(t,c,force=false,skyState){
   if(!alive)return
   if(canvas.clientWidth!==w||canvas.clientHeight!==h)resize()
   climate=skyState
   t0=t;c0=c
   const elapsed=quiet?0:c,dt=max(0,min(.2,elapsed-then));then=elapsed
   const wave=quiet?0:exp(-(((t-peak-1.09)/1.68)**2))
   const breeze=quiet?0:wave+exp(-(((c-uniforms.impact.value.z-.56)/1.12)**2))
   flow+=dt*(1+breeze*(d.kind==='rain'?.04:.97))
   uniforms.clockT.value=elapsed;uniforms.gust.value=breeze;uniforms.pulse.value=wave
   const light=skyState&&!skyState.manual?skyState.reference-skyState.dark:0
   uniforms.dawn.value=max(0,light)
   uniforms.twilight.value=max(0,-light)
   uniforms.flurry.value=d.kind==='rain'?(1.-.89*uniforms.dawn.value):0
   const mix=skyState?.custom?Array.from({length:4},(_,i)=>max(0,1-abs(((skyState.season-i+6)%4)-2))):[0,0,0,0]
   uniforms.weather.value.set(...mix)
   particles(elapsed,flow,mix[3])
   fly(quiet?-1:c-visit<11?c-visit:t-flightTime,elapsed)
   if(!pose.manual&&stop1)pose.travel=!quiet&&window.cineMove?.16*passage(t,first,stop1)+.205*passage(t,second,stop2):0
   const span=min(.987,.988*A/aspect,min(.949,.935*A/aspect)*pose.zoom)
   const width=span*aspect
   const x=clamp((d.x-.5)*A+pose.pan*A,-.5*(A-width)+.004,.5*(A-width)-.004)
   const y=clamp((.5-d.y)+pose.tilt,-.5*(1-span)+.003,.5*(1-span)-.003)
   const dx=flat?0:clamp(.89*pose.pan,-.08,.08),dy=flat?0:clamp(pose.tilt*.7,-.044,.044)
   camera.position.set(dx,dy,-pose.travel)
   camera.clearViewOffset()
   camera.fov=atan(.5*span)*360/PI
   // At 2D the exact same planar movement applies at every depth.
   const edgeX=max(.001,(A-width)*.5-abs(dx)*.23-.002)
   const edgeY=max(.001,(1-span)*.5-abs(dy)*.23-.002)
   camera.setViewOffset(w,h,h*clamp(x-.105*dx,-edgeX,edgeX)/span,-h*clamp(y-.105*dy,-edgeY,edgeY)/span,w,h)
   camera.updateMatrixWorld()
   renderer.render(scene,camera)
   if(!force&&!quiet&&dt>0&&dt<.19&&quality>.74){
      load=clamp(load+(dt>.061?1:-.37),0,64)
      if(load>43){quality*=.78;load=0;resize()}
   }
 }
 let lastTap=-10
 function touch(x,y){
   if(c0-lastTap<.19||!alive)return
   lastTap=c0
   ray.setFromCamera({x:2*x-1,y:1-y*2},camera)
   const uv=ray.intersectObject(surface,false)[0]?.uv
   if(!uv)return
   const u=uv.x,v=1-uv.y
   const [cx,cy,rx,ry]=d.water||[-1,-1,.01,.01]
   const wet=((u-cx)/rx)**2+((v-cy)/ry)**2<1
   uniforms.impact.value.set(u,v,c0)
   if(v<.48&&d.bird)visit=c0-.86
   tap(wet?'splash':(v<.48&&d.bird&&!['bee','dragonfly','butterfly'].includes(d.bird))?'bird':d.voice,1.6*x-.8,.87)
 }
 function reset(){visit=-100;uniforms.impact.value.z=-100}
 function dispose(){
   if(!alive)return
   alive=false
   scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   tex.dispose();noise.dispose();scene.clear();renderer.dispose();renderer.forceContextLoss()
 }
 return {track,touch,render,reset,dispose,recenter}
}
