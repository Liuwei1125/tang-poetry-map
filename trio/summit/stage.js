import * as T from 'three'
import {framing} from '../../listening/framing.js'
import {clamp,ease,passage} from '../../listening/path.js'
import picture from '../../docs/scene/summit/dawn.webp'
import distance from '../../docs/scene/summit/geometry.webp'
import mountain from '../../docs/scene/summit/vista.webp'
import {nearby} from './near.js'
import {air,egrets} from './air.js'
import {waters} from './water.js'
const {abs,max,min,floor,sin,cos,atan,exp,sqrt,PI}=Math
const V=(...a)=>new T.Vector3(...a)
const u=value=>({value})
const point=(x,y,d)=>V((x-836)*d/941,(470.5-y)*d/941,-d)

function fields(rand){
 const buf=new Uint8Array(256*256*4)
 const values=Float32Array.from({length:65536},rand)
 function noise(x,y){
    const j=floor(x),k=floor(y),a=j&255,b=(j+1)&255,c=(k&255)<<8,d=((k+1)&255)<<8
    x=ease(x-j);y=ease(y-k)
    return (values[a+c]*(1-x)+values[b+c]*x)*(1-y)+(values[a+d]*(1-x)+values[b+d]*x)*y
 }
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const i=x+256*y
   buf[4*i]=255*values[i]
   buf[4*i+1]=128*noise(x/8,y/8)+71*noise(x/4,y/4)+35*noise(x/2,y/2)+21*values[i]
   buf[4*i+2]=142*noise(x/32,y/32)+66*noise(x/16,y/16)+34*noise(x/8,y/8)+13*noise(x/4,y/4)
   buf[4*i+3]=255
 }
 const tex=new T.DataTexture(buf,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
function relief(img){
 const s=document.createElement('canvas')
 s.width=640;s.height=360
 const ctx=s.getContext('2d')
 ctx.drawImage(img,0,0)
 const data=ctx.getImageData(0,0,640,360).data
 const a=Float32Array.from({length:640*360},(_,i)=>data[i*4]/255)
 return (x,y)=>{
   const u=clamp(x/1672)*639,v=clamp(y/941)*359,j=min(638,floor(u)),k=min(358,floor(v)),i=j+640*k
   const p=u-j,q=v-k
   const d=(1-q)*(a[i]*(1-p)+a[i+1]*p)+q*(a[i+640]*(1-p)+a[i+641]*p)
   return 1/(.0039+.0174*d)
 }
}
function grid(x0,y0,x1,y1,n,m,z){
 const pos=[],uv=[],idx=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*j/m
    const d=z(x,y)
    pos.push((x-836)*d/941,(470.5-y)*d/941,-d);uv.push(x/1672,1-y/941)
    const k=j*(n+1)+i
    if(i*j)idx.push(k-n-2,k-1,k,k,k-n-1,k-n-2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 return g
}
function landscape({scene,depth,uniforms}){
 const g=grid(0,0,1672,941,392,221,depth)
 const mat=new T.ShaderMaterial({
   uniforms,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
   varying vec2 st;
   uniform sampler2D ridge,field;
   uniform float sec,scent,focus,portrait;
   void main(){
      // Keep the sunrise inside the portrait frustum. Only reframe the sky,
      // leaving the crest and all the depths of the falls in their world space.
      float skyline=portrait*smoothstep(.17,.42,st.x)*(1.-smoothstep(.454,.545,st.x))*smoothstep(.51,.818,st.y);
      vec2 ref=st-vec2(.072*skyline,0.);
      vec3 rgb=texture2D(ridge,ref).rgb;
      vec2 delta=(ref-vec2(.3698,.819))*vec2(1.777,1.);
      float angle=atan(delta.x,delta.y);
      float glow=exp(-length(delta)*4.9)*(.65+.17*sin(.42*sec)+.57*scent);
      float ray=texture2D(field,vec2(angle*.47,.004*sec)).g;
      vec3 morning=vec3(1.,.696,.328)*glow;
      rgb+=morning*(.118+.24*(ray-.46));
      rgb+=vec3(.009,.002,.011)*scent;
      gl_FragColor=vec4(rgb,1.);
   }`
 })
 const earth=new T.Mesh(g,mat);earth.name='香炉峰'
 scene.add(earth)
 return earth
}

export async function stage(canvas,_,plates,hit=()=>{}){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 const controller=new AbortController(),signal=controller.signal
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 const loader=new T.TextureLoader()
 const [dawn,ridge,height]=await Promise.all([picture,mountain,distance].map(s=>loader.loadAsync(s)))
 dawn.anisotropy=ridge.anisotropy=3
 let disposed=false,w=0,h=0,aspect=1,t0=0,c0=0,quality=1,low=0,started=false,last=-10,tapAt=-60
 const {pose,recenter}=framing(canvas,()=>{if(started&&!disposed)render(t0,c0,true)})
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true}):null
 const flat=gl?null:canvas.getContext('2d')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,384)
 let seed=132373
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const uniforms={
   portrait:u(0),sec:u(0),scent:u(0),focus:u(0),gust:u(0),px:u(1),
   contact:u(new T.Vector4(0,0,0,-99)),release:u(new T.Vector4(0,0,0,-99)),
   field:u(fields(rand)),ridge:u(ridge)
 }
 const depth=relief(height.image)
 height.dispose()
 const kit={scene,uniforms,depth,rand,point,grid,dawn}
 let fore,earth,birds,visitor,hero
 if(renderer){
   earth=landscape(kit);fore=nearby(kit);hero=fore.getObjectByName('李白')
   waters(kit);air(kit)
   birds=egrets(kit);visitor=egrets(kit)
   birds.launch(6.17,point(446,314,46))
 }
 let cx,cy,span
 function size(saving=false){
    const scale=saving?max(1,min(6,2880/max(w,h))):min(2.35,devicePixelRatio||1,sqrt(2400000/(w*h)))*quality
    if(renderer){
      renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
      uniforms.px.value=h*scale/930
    }else{canvas.width=w*scale;canvas.height=h*scale}
 }
 function resize(){
    if(disposed)return
    w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);aspect=w/h
    size()
    if(started)render(t0,c0,true)
 }
 function frame(t){
    const narrow=ease((1.01-aspect)/.54)
    if(!pose.manual&&!quiet&&window.cineMove)pose.travel=.412*passage(t,6.5,10.6)+.44*passage(t,14.22,18.82)
    const advance=pose.travel
    span=min(914,1567/aspect)*pose.zoom
    span=min(923,1630/aspect,span)
    const u=span*aspect/2, v=span*.5
    cx=clamp(836+(renderer?75:-28)*narrow+pose.pan*1200,u+17,1672-u-17)
    cy=clamp(476-pose.tilt*1060,v+8,941-v-8)
    if(!renderer)return
    uniforms.portrait.value=ease((.75-aspect)/.28)
    fore.position.x=narrow*2.32
    // On small screens preserve the silhouette and anchor the shoes to the shelf.
    const inset=.23*narrow
    hero.scale.set(1-inset,1-inset,1)
    hero.position.set(inset*(660-836)*13/941,inset*(470.5-783)*13/941,0)
    const shiftX=pose.pan*.95,shiftY=pose.tilt*.57
    camera.position.set(shiftX,shiftY,-advance)
    camera.fov=2*atan(.5*span/941)*180/PI
    camera.setViewOffset(w,h,h*(cx-836-shiftX*13)/span,h*(cy-470.5+shiftY*13)/span,w,h)
    camera.updateMatrixWorld()
 }
 function draw(){
    if(renderer){renderer.render(scene,camera);return}
    const s=canvas.height/span*(1+pose.travel*.072)
    const origin=canvas.width/2-cx*s,top=canvas.height/2-cy*s
    flat.drawImage(dawn.image,origin,top,1672*s,941*s)
    if(!quiet){
       for(let j=0;j<62;j++){
          const f=(c0*.23+j*.617)%1
          const px=917+167*f+(j%7-3)*(6+12*f)
          const py=265+f*f*654
          flat.fillStyle='rgba(245,251,255,'+.22*sin(PI*f)+')'
          flat.beginPath();flat.ellipse(origin+s*px,top+s*py,1.2*s,(1.+7*f)*s,0,0,2*PI);flat.fill()
       }
    }
 }
 function render(t,c,force=false){
    if(disposed)return
    const dt=c-c0
    started=true;t0=t;c0=c
    frame(t)
    uniforms.sec.value=quiet?0:c
    uniforms.scent.value=quiet?.54:passage(t,5.62,8.21)*(1-passage(t,10.7,13.34))
    uniforms.focus.value=quiet?0:passage(t,13.63,15.47)*(1-passage(t,21,24))
    uniforms.gust.value=quiet?0:exp(-((c-last-1.17)**2))*1.42
    if(renderer&&!quiet){birds.fly(t);visitor.fly(c)}
    draw()
    if(!force&&!quiet&&dt>.001&&dt<.25){
      low=clamp(low+(dt>.068?1:-.55),0,60)
      if(low>44&&quality>.67&&canvas.width*canvas.height>758000){quality*=.84;size();low=0}
    }
 }
 const ray=new T.Raycaster()
 function touch(x,y){
    if(disposed||!started||c0-tapAt<.19)return
    tapAt=c0
    const pan=clamp(1.6*x-.8,-1,1)
    const X=cx+(x-.5)*aspect*span,Y=cy+(y-.5)*span
    let kind
    if(Y>235&&abs(X-(913+.257*(Y-248)))<69+.12*max(0,Y-420))kind='water'
    else if(X<575+(fore?.position.x||0)*74&&(Y<428||Y>583)||X<829+(fore?.position.x||0)*74&&Y>672)kind='leaf'
    else if(Y<439)kind='crane'
    else kind='wind'
    hit(kind,pan,.85)
    if(!renderer||quiet)return
    ray.setFromCamera(new T.Vector2(2*x-1,1-y*2),camera)
    if(kind==='water'){
       const p=ray.intersectObject(earth,false)[0]?.point||point(X,Y,depth(X,Y))
       uniforms.contact.value.set(p.x,p.y,p.z,c0)
    }else if(kind==='crane'){
       const p=ray.ray.at(41,V())
       visitor.launch(c0,p,x<.5?1:-1)
    }else{
       last=c0
       const p=ray.ray.at(9,V())
       uniforms.release.value.set(p.x,p.y,p.z,c0)
    }
 }
 function save(){
    if(disposed)return
    try{
      size(true);draw()
      const a=document.createElement('a')
      a.href=canvas.toDataURL('image/jpeg',.982);a.download='望庐山瀑布 · 飞流.jpg';a.click()
    }finally{size();draw()}
 }
 function reset(){
    last=tapAt=-80
    uniforms.contact.value.w=uniforms.release.value.w=-99
    if(visitor)visitor.launch(-100,V())
 }
 function dispose(){
    if(disposed)return
    disposed=true;controller.abort()
    const assets=new Set([dawn,ridge,uniforms.field.value])
    scene.traverse(m=>{if(m.geometry)assets.add(m.geometry);if(m.material)assets.add(m.material)})
    for(const a of assets)a.dispose()
    scene.clear()
    renderer?.dispose();renderer?.forceContextLoss()
 }
 resize()
 window.addEventListener('resize',resize,{signal})
 canvas.addEventListener('webglcontextrestored',resize,{signal})
 document.documentElement.dataset.surface=gl?'summit':'summit-flat'
 return {render,touch,quiet,recenter,save,reset,dispose}
}
