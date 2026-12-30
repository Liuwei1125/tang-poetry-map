import {framing} from './framing.js'
import * as T from 'three'
import {clamp,layout,mix,ease,approach} from './path.js'
import {flock} from '../passage/flight.js'
import vertex from '../passage/geometry.glsl'
import surface from '../still/water.glsl'
import skySource from '../passage/sky.glsl'
import layerSource from '../still/light.glsl'
const {PI,abs,min,max,sin,cos,exp,tan}=Math
const V=(...v)=>new T.Vector3(...v)
const u=value=>({value})
const random=n=>{let f=sin(n*134.32+41.012)*73574.11;return f-Math.floor(f)}
function noise(){
 let seed=403,bytes=new Uint8Array(256*256*4)
 for(let i=0;i<bytes.length;i++)bytes[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
 const texture=new T.DataTexture(bytes,256,256)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}
export async function stage(canvas,_,plates,hit){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 const loader=new T.TextureLoader()
 const maps=Object.fromEntries(await Promise.all(Object.entries(plates).map(async ([key,path])=>{
   const tex=await loader.loadAsync(path)
   tex.anisotropy=2
   return [key,tex]
 })))
 if(!canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})){
   return (await import('./fallback.js')).flat(canvas,maps,hit)
 }
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(37,1,.058,440)
 const reflected=camera.clone()
 const mirror=new T.WebGLRenderTarget(1024,668,{depthBuffer:true})
 const globe=new T.SphereGeometry(285,56,32)
 const waves=Array.from({length:9},()=>new T.Vector4(0,0,-20,0))
 const common={t:u(0),wind:u(noise()),moon:u(V()),impact:u(-1),focus:u(0)}
 const keyLights={torch:u(V()),fire:u(V()),farFire:u(V()),temple:u(V()),leaf:u(V())}
 const mainSky=new T.Mesh(globe,new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 ray; void main(){ ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
   fragmentShader:skySource,uniforms:{...common,tex:u(maps.sky)}
 }))
 mainSky.renderOrder=-200
 scene.add(mainSky)
 const water=new T.Mesh(new T.PlaneGeometry(550,550),new T.ShaderMaterial({
   uniforms:{...common,...keyLights,mirror:u(mirror.texture),waves:u(waves),pixels:u(new T.Vector2()),aperture:u(.68)},
   vertexShader:'varying vec3 point; void main(){point=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}',
   fragmentShader:surface
 }))
 water.rotation.x=-PI/2;water.renderOrder=-150;scene.add(water)
 function layer(name,kind,grade,z,segments=1){
   const map=maps[name], mesh=new T.Mesh(new T.PlaneGeometry(1,1,segments,Math.max(1,Math.ceil(segments*.42))),
    new T.ShaderMaterial({uniforms:{...common,tex:u(map),kind:u(kind),grade:u(V(...grade))},vertexShader:vertex,
       fragmentShader:layerSource,transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
   mesh.name=name
   mesh.userData.aspect=map.image.width/map.image.height
   mesh.renderOrder=z+27
   mesh.position.z=z;scene.add(mesh)
   return mesh
 }
 function put(m,x,w,base=.5,altitude=0){
   let h=abs(w)/m.userData.aspect
   m.scale.set(w,h,1)
   m.position.x=x;m.position.y=(base-.5)*h+altitude
   return m
 }
 const boat=layer('boat',1,[.53,.624,.73],0,152)
 const lantern=layer('boat',10,[1,1,1],.05,64)
 // Only the lantern and its hanging cord need the high-density curved surface.
 const uvLamp=lantern.geometry.attributes.uv
 const posLamp=lantern.geometry.attributes.position
 for(let j=0;j<uvLamp.count;j++){
   const x=.52+.09*uvLamp.getX(j),y=.5+.305*uvLamp.getY(j)
   uvLamp.setXY(j,x,y);posLamp.setXY(j,x-.5,y-.5)
 }
 const temple=layer('isle',3,[.53,.69,.77],-48,25)
 const bridge=layer('bridge',4,[.53,.69,.78],-35,30)
 const fisher=layer('fisher',2,[.44,.55,.675],-13.75)
 const second=layer('fisher',2,[.39,.486,.63],-24)
 const branch=layer('branch',6,[.53,.38,.31],5.83,39)
 const canopy=layer('branch',6,[.328,.29,.29],6.74,30)
 const reeds=layer('reeds',7,[.35,.43,.54],5.14,26)
 const reeds2=layer('reeds',7,[.176,.251,.317],6.61,26)
 const grove=[]
 for(let i=0;i<13;i++){
   const main=i<7
   const tree=layer('woods',5,[.56,.65,.817],main?-84-random(i)*22:-119-random(i)*21,7)
   const w=(main?43:83)*(1+.24*random(i+8))
   put(tree,(i-(main?3:9.5))*(main?39:64),i%2?-w:w,.814,-.2)
   tree.scale.y*=main?.704:.654
   tree.position.y=tree.scale.y*.31-.35
   grove.push(tree)
 }
 const banks=[put(layer('woods',5,[.43,.51,.6],-42,8),-41,37,.82,-.19),
  put(layer('woods',5,[.53,.618,.67],-61,8),44,-49,.825,-.19)]
 const mist=[]
 for(const [z,h,w,alt]of [[-64,9,194,2.9],[-32,4.2,128,1.1],[-21,2.1,99,.45],[-8,1.29,65,.226]]){
   const v=layer('sky',8,[.33,.47,.573],z)
   v.scale.set(w,h,1);v.position.y=alt;mist.push(v)
 }
 const birds=flock(scene),ambientBirds=flock(scene),startled=flock(scene)
 const leaves=Array.from({length:24},(_,i)=>layer('leaf',9,[.67,.54,.40],1+i*.1,8))
 const lastLeaf=layer('leaf',9,[.85,.801,.715],1.64,22)
 // Backlit mist is lit by the braziers. Its glow is also caught by the mirrored camera.
 const fireHaze=[fisher,second].map((f,i)=>{
    const g=new T.Mesh(new T.PlaneGeometry(1.8,2.38),new T.ShaderMaterial({
      uniforms:common,transparent:true,depthWrite:false,vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;uniform float t;uniform sampler2D wind;
        void main(){float f=st.y;
         float x=st.x-.5-.29*f-.055*sin(t*2.-f*7.);
         float v=texture2D(wind,(st*vec2(11.,6.)-vec2(t*.44,t*1.82))/256.).x;
         float a=exp(-pow(abs(x)/(.07+.22*f),2.))*(1.-f)*v;
         gl_FragColor=vec4(mix(vec3(1.,.49,.08),vec3(.445,.576,.62),smoothstep(.0,.32,f)),.47*a);}`
     }))
    g.renderOrder=f.renderOrder+1;scene.add(g)
    return g
 })
 let w,h,ar,cfg,t0=0,c0=0,waveId=0,stamp=-80,shots=[],ever=false
 const {pose,recenter}=framing(canvas,()=>{if(ever)render(t0,c0,true)})
 let quality=1,low=0,saveMode=false
 function pixelSize(){
   const pix=min(2.25,devicePixelRatio||1,Math.sqrt(2520000/(w*h)))*quality
   renderer.setPixelRatio(pix)
   renderer.setSize(w,h,false)
   renderer.getDrawingBufferSize(water.material.uniforms.pixels.value)
   mirror.setSize(Math.round(w*pix*.75),Math.round(h*pix*.75))
 }
 function resize(){
   w=canvas.clientWidth;h=canvas.clientHeight;ar=w/h
   if(!h||!w)return
   pixelSize()
   camera.aspect=reflected.aspect=ar
   cfg=layout(ar)
   const {span:S,portrait:P,open,boatLeft,bellX,bellW,bridgeX,bridgeW,bell}=cfg
   const H=tan(open*PI/360)*7.17,upper=2.06+H+cfg.skyPitch*7.17
   put(boat,boatLeft,5.77,.917,-.104)
   put(fisher,2.66,3.99,.95,-.07)
   put(second,-7.5,-3.02,.95,-.063)
   put(bridge,bridgeX,bridgeW,.875,-.069)
   put(temple,bellX,bellW,.832,-.097)
   keyLights.temple.value.set(bell,bellW*.17,-48)
   put(branch,-S*.438,Math.min(7,S*.875),.5,upper-.20-.48*P)
   put(canopy,-S*.534,Math.min(6,S*.75),.5,upper+.09-.25*P)
   put(reeds,-S*.635,Math.min(3.64,S*.68),1,.025)
   put(reeds2,-S*.508,Math.min(3.46,S*.57),1,.11)
   branch.rotation.z=-.064;canopy.rotation.z=-.29
   banks[0].position.x=bridgeX-bridgeW*.41-13
   banks[1].position.x=bellX+bellW*.45+15
   birds.launch(5.77,V(bridgeX*.73,3.93,-27),V(14,7.15,-38))
   startled.launch(21.59,V(bell-1,bellW*.207,-48),V(bell+13,17,-52))
   if(ever)render(t0,c0,true)
 }
 function drop(x,z,time,power=1){
   waves[1+(waveId++%8)].set(x,z,time,power)
 }
 function animateLeaves(c,t){
   const P=cfg.portrait,S=cfg.span
   for(let i=0;i<leaves.length;i++){
     const l=leaves[i],event=shots[i]
     let n=i+7,born=event?.clock??0,period=12.85+random(n)*7.35
     let dt=event?c-born:(c+random(1+n*13)*16.24)%period
     if(i>=9&&!event||dt<0||dt>6.56||quiet){l.visible=false;continue}
     const f=clamp(dt/(4.63+random(n)*1.14))
     const age=dt-(4.63+random(n)*1.14)
     const start=event?.x??S*(-.52+.468*random(n+29))
     const z=event?.z??2.57+random(n+20)*2.89
     const y=event?.y??branch.position.y+random(n+17)-.25
     const s=(event?.size??(.051+.076*random(i+98)))*ease(dt/.5)*ease((6.56-dt)/1.03)
     l.visible=true;l.scale.set(s,s,s)
     const k=random(n+.2)*6.28
     l.position.set(start+f*(.97+random(n+9)*2.87)+.37*(sin(k+f*11.)-sin(k))+.053*max(0,age),
       .017+y*(1.-f)*(.98+.061*cos(k+f*16.)),z-.7*f+.18*sin(k+f*13.))
     const tip=ease((f-.913)/.087)
     l.rotation.set(mix(k+.92*sin(f*13.+k),-PI/2,tip),mix(k*.94+f*5.,.02,tip),sin(f*8+n)+k*.38)
     if(l.userData.splash!==true&&age>=0&&age<.15)drop(l.position.x,l.position.z,c,.28)
     l.userData.splash=age>=0
     l.renderOrder=32+l.position.z
   }
   // One leaf carried out of the canopy, coming to rest at the water / air interface.
   const dt=t-26.48,y=clamp(-dt/3.6)
   const x=-.285+.055*dt-1.45*y+.27*y*sin(2.16*dt)
   const z=1.64+.028*cos(dt*1.53)+.31*y
   lastLeaf.visible=t>22.6
   lastLeaf.scale.setScalar(.139*ease((t-22.56)*1.65))
   lastLeaf.position.set(x,.0085+.0015*sin(c*3.1)+y*(branch.position.y+.15*sin(dt*3.2)),z)
   const fall=ease(y*5.)
   lastLeaf.rotation.set(-PI/2+.065*cos(c*2.3)+fall*(2.+sin(dt*5.)),.055*sin(c*3.45)+fall*dt*3.,-1.07+.139*sin(c*1.9)+fall*sin(dt*5.))
   lastLeaf.renderOrder=34
   keyLights.leaf.value.copy(lastLeaf.visible?lastLeaf.position:V(450,4,200))
   waves[0].set(-.284,1.666,c-dt,dt<0?0:1.13)
 }
 function motion(t,c){
   const {portrait:P,boatLeft,mx,my}=cfg
   const ct=quiet?c*.13:c*.71
   const phase=ease((t-3.6)/11.2)
   const above=1.-phase
   common.moon.value.set(mx+.032*(1.-above),-.068+(my+.068)*above,.026+.007*P)
   const bell=c-stamp<5?c-stamp:t>=21.55?t-21.55:-1
   common.impact.value=bell
   common.t.value=c
   common.focus.value=t
   boat.position.x=boatLeft+.026*sin(ct*.58)+.012*sin(ct*1.073)
   boat.position.y=.827+.012*sin(ct*1.592)+.006*cos(ct*2.3)
   boat.rotation.z=.0036*sin(1.61*ct)+.0019*sin(.786*ct)
   keyLights.torch.value.set(boat.position.x+.363,boat.position.y+.376,0)
   lantern.position.copy(boat.position);lantern.scale.copy(boat.scale);lantern.quaternion.copy(boat.quaternion)
   fisher.position.x=4.16+.94*sin(ct*.106-.15)+.33*P
   second.position.x=-9.26+.68*sin(ct*.155)
   for(const [i,p]of [fisher,second].entries()){
      const q=i===0?keyLights.fire.value:keyLights.farFire.value
      p.position.y=abs(p.scale.y)*.45-.064+.032*sin(ct*2.09+3*i)
      p.rotation.z=.021*sin(ct*1.63+4*i)
      q.copy(p.position);q.x-=p.scale.x*.331;q.y-=p.scale.y*.05
      fireHaze[i].position.copy(q);fireHaze[i].position.y+=1.082
   }
   birds.update(t);ambientBirds.update(c);startled.update(t)
   animateLeaves(c,t)
 }
 function frame(){
   const lens=cfg.open*pose.zoom
   camera.position.set(0,2.06,13-pose.travel)
   camera.rotation.set(cfg.skyPitch+pose.tilt,-pose.pan,0,'YXZ')
   camera.fov=min(91,lens);camera.updateProjectionMatrix()
   reflected.fov=camera.fov;reflected.updateProjectionMatrix()
   reflected.position.copy(camera.position);reflected.position.y*=-1
   reflected.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
   water.material.uniforms.aperture.value=2*tan(camera.fov*PI/360)
 }
 function draw(){
   water.visible=false
   renderer.setRenderTarget(mirror)
   renderer.render(scene,reflected)
   renderer.setRenderTarget(null)
   water.visible=true;renderer.render(scene,camera)
 }
 function render(time,clock,force=false){
   const dt=clamp(clock-c0,0,.25)
   t0=time;c0=clock;ever=true
   const travel=pose.manual||quiet||!window.cineMove?pose.travel:approach(time,cfg.portrait)
   if(force || !camera.userData.framed || pose.travel!==travel){
     pose.travel=travel
     frame();camera.userData.framed=true
   }
   motion(time,clock);draw()
   if(!saveMode&&!force&&dt>.0&&dt<.25&&!quiet){
     low=clamp(low+(dt>.066?1:-.4),0,66)
     if(low>47&&quality>.65&&canvas.width*canvas.height>730000){quality*=.81;low=0;pixelSize()}
   }
 }
 const caster=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0)
 function touch(x,y){
   const cursor=new T.Vector2(x*2-1,1-y*2)
   caster.setFromCamera(cursor,camera)
   const pan=x*1.55-.775
   const taps=(obj,test)=>caster.intersectObject(obj).some(({uv,point})=>point.y>0&&test(uv))
   if(taps(branch,uv=>uv.y>.24&&uv.x<.99)||taps(canopy,uv=>uv.y>.2)){
      const origin=caster.ray.at(max(1,camera.position.z-5.75),V())
      hit('leaf',pan,.84)
      for(let i=14;i<24;i++)shots[i]={clock:c0+.55*random(c0+i),x:origin.x-.35+random(i)*.61,y:origin.y,z:4.86-.71*random(i+6),size:.088+random(i+52)*.099}
   }else if(taps(boat,uv=>uv.y<.855&&uv.y>.1&&uv.x>.048&&uv.x<.924)){
     hit('boat',pan,1);drop(boat.position.x+2.28,.07,c0,.86)
   }else if(taps(temple,uv=>uv.y>.16&&uv.y<.885&&uv.x>.06&&uv.x<.973)){
     stamp=c0;hit('bell',pan,.95)
     ambientBirds.launch(c0,V(cfg.bell-1,cfg.bellW*.212,-48),V(cfg.bell+13,17,-52))
   }else{
      const ground=caster.ray.intersectPlane(plane,V())
      if(ground&&ground.z> -66){
         drop(ground.x,ground.z,c0,1.39);hit('water',pan,.94)
      }else{
         const at=caster.ray.at(35,V())
         ambientBirds.launch(c0,at,at.clone().add(V(x<.5?26:-26,3.64,-27)))
         hit('crow',pan,.75)
      }
   }
 }
 function save(){
   saveMode=true
   const s=clamp(2560/max(w,h),1,5)
   renderer.setPixelRatio(s);renderer.setSize(w,h,false)
   mirror.setSize(Math.round(w*s*.84),Math.round(h*s*.84))
   renderer.getDrawingBufferSize(water.material.uniforms.pixels.value)
   draw()
   const a=document.createElement('a')
   a.href=canvas.toDataURL('image/jpeg',.982);a.download='枫桥夜泊 · 听钟.jpg';a.click()
   pixelSize();draw();saveMode=false
 }
 function reset(){stamp=-80;waves.forEach(v=>v.w=0);shots=[]}
 function dispose(){
   window.removeEventListener('resize',resize)
   canvas.removeEventListener('webglcontextrestored',resize)
   const owned=new Set([...Object.values(maps),common.wind.value,mirror])
   scene.traverse(o=>{
     if(o.geometry)owned.add(o.geometry)
     if(o.material)owned.add(o.material)
   })
   for(const item of owned)item.dispose()
   renderer.dispose()
   renderer.forceContextLoss()
 }
 resize();window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextrestored',resize)
 document.documentElement.dataset.surface='river'
 return {render,touch,quiet,recenter,save,reset,dispose}
}
