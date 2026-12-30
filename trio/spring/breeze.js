import * as T from 'three'
import {clamp,ease,mix} from '../../listening/path.js'
import {point} from '../../immersion/carving.js'
import {flock} from '../../passage/flight.js'
const {PI,sin,cos,pow,min,max,exp}=Math
const V=(...a)=>new T.Vector3(...a)
const tau=2*PI,between=(a,b,x)=>ease((x-a)/(b-a))
function petal(){
 const vertex=[],st=[],tri=[]
 for(let j=0;j<=9;j++){
   const a=j/9
   for(let i=0;i<=8;i++){
      const u=i/4-1
      const w=pow(max(.012,sin(PI*(.07+a*.93))),.553)*(.26+.186*a)
      const y=a-.081*a*a*exp(-u*u*35)
      const z=.133*u*u+.175*y*y-.104*y+.026*sin(9*u+.71*y)*(a+.25)
      vertex.push(u*w,y-.53,z);st.push(u,a)
      const k=j*9+i
      if(i>0&&j>0)tri.push(k-10,k-9,k,k-10,k,k-1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertex,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(tri);g.computeVertexNormals()
 return g
}
function recolor(uniforms){
  return new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
     vertexShader:`
        attribute vec4 brush;varying vec4 tone;varying vec2 st;
        void main(){
          vec3 n=normalize(mat3(instanceMatrix)*normal);
          float facing=abs(dot(n,normalize(vec3(-.35,.71,-.39))));
          tone=vec4(brush.xy,.76+.31*facing,brush.w);
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }
      `,
     fragmentShader:`
        uniform float gleam;
        varying vec2 st;
        varying vec4 tone;
        void main(){
          float vein=.053*sin(24.*st.x+3.*st.y);
          float blush=clamp(.3*tone.x+.5*(1.-st.y)+vein*(1.-st.y),0.,1.);
          vec3 ink=mix(vec3(1.,.928,.87),vec3(.993,.267,.421),blush);
          float rim=smoothstep(.62,.98,abs(st.x));
          ink+=vec3(.14,.09,.046)*(.194*gleam+rim);
          float a=mix(1.,.41,tone.y)*tone.w;
          gl_FragColor=vec4(ink*tone.z,a*(1.-rim*.26));
        }
     `
  })
}
function pollen({uniforms,scene,rand,small}){
  const n=small?105:184,p=[],seed=[]
  for(let i=0;i<n;i++){
    const d=3.5+rand()*7.3
    p.push(...point(229+1051*rand(),125+768*rand(),d).toArray())
    seed.push(rand(),rand(),rand())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ph',new T.Float32BufferAttribute(seed,3))
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
      attribute vec3 ph;
      uniform float clock,px,gleam,breeze,quiet;
      varying float alpha;
      void main(){
        vec3 p=position;
        float a=clock*(.91+ph.x*.52)+ph.y*8.;
        p.x+=.324*sin(.78*a)+.14*cos(a*1.6)-.13*breeze;
        p.z+=.19*sin(.74*a);
        p.y+=.186*sin(a)+.38*sin(a*.43);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((1.+ph.z*3.)*px*6./(-v.z),1.,8.);
        alpha=(.087+.35*pow(abs(sin(a*.72)),5.))*(.78+gleam*.65)*quiet;
      }`,
   fragmentShader:`varying float alpha;
      void main(){
        vec2 q=gl_PointCoord-.5;
        gl_FragColor=vec4(1.,.865,.538,alpha*(1.-smoothstep(.02,.5,length(q))));
      }`})
  const motes=new T.Points(g,m);motes.frustumCulled=false;scene.add(motes);motes.renderOrder=3
}
function haze({scene,uniforms}){
  // Feathered luminous sheets sit behind the treads and in front of
  // distant ridges; the depth test lets the wall and rocks cut them off.
  for(const [x,y,z,w,h,opacity] of [[168,648,16,17,2.01,.251],[243,750,12,12,2.57,.246],[462,464,8.9,6.2,2.64,.075],[930,684,6.8,7.9,1.182,.059]]){
    const g=new T.PlaneGeometry(w,h,30,10)
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:{...uniforms,strength:{value:opacity}},transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 st;
        uniform float clock;
        void main(){
          vec3 p=position;
          st=uv;
          p.x+=.215*sin(.37*clock+.63*p.x);
          p.y+=.083*sin(.53*clock+.94*p.x);
          p.z+=.21*cos(.21*clock-.34*p.x);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader:`
        uniform float strength,clock;
        uniform sampler2D grain;
        varying vec2 st;
        void main(){
          vec2 q=st*2.-1.;
          float edge=1.-smoothstep(.21,1.,dot(q,q));
          vec2 wind=st*vec2(8.,3.)-vec2(.216,.061)*clock;
          float n=.64*texture2D(grain,wind/256.).x+.36*texture2D(grain,(wind*2.35+clock*.081)/256.).g;
          gl_FragColor=vec4(.94,.966,.964,strength*edge*smoothstep(.162,.897,n));
        }
      `
    }))
    mesh.position.copy(point(x,y,z));mesh.renderOrder=1;scene.add(mesh)
  }
}
export function breeze(ctx,height){
  const {scene,rand,uniforms,small}=ctx
  const natural=small?77:104,burstSize=small?29:38,maxCount=natural+burstSize*3+54
  const cast=new T.InstancedMesh(petal(),recolor(uniforms),maxCount)
  const brush=new T.InstancedBufferAttribute(new Float32Array(maxCount*4),4)
  cast.geometry.setAttribute('brush',brush);cast.frustumCulled=false;cast.renderOrder=5
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;attribute float alpha;varying float k;
       void main(){q=uv-.5;k=alpha;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;varying float k;
       void main(){gl_FragColor=vec4(.187,.077,.042,k*(1.-smoothstep(.01,.5,length(q))));}`
  }),maxCount)
  const density=new T.InstancedBufferAttribute(new Float32Array(maxCount),1)
  shadow.geometry.setAttribute('alpha',density);shadow.frustumCulled=false;shadow.renderOrder=2
  scene.add(cast,shadow)
  const body=new T.Object3D()
  const leads=[[422,226],[658,98],[537,308],[947,122],[1144,61],[829,271],[1373,150],[576,79],[1004,63]]
  function born(i,tap){
    const [x,y]=leads[i%leads.length],duration=5.49+rand()*3.68
    const near=!tap&&rand()<.074
    const d=tap?tap.z:near?2.06+rand()*1.38:3.52+rand()*3.173
    const X=tap?tap.x+(rand()-.5)*83:x+(rand()-.5)*164
    const Y=tap?tap.y+rand()*60-41:y+(rand()-.5)*92
    let finalX=X+(rand()-.53)*(tap?533:446)-47
    let finalY=near?1277:tap?Y+174+rand()*414:693+rand()*332
    const rest=!near&&finalY>627&&finalY<941&&finalX>701&&finalX<1204
    if(rest)finalY=[653,667,680,697,717,739,760,785,812,845,883,924].find(k=>k>finalY)-.013*(finalX-909)-.58||915
    const dest=rest?height(finalX,finalY)*.99:d*(.86+.12*rand())
    return {X,Y,d,finalX,finalY,dest,rest,phase:rand()*tau,s:rand(),color:rand(),wobble:rand(),
      duration:tap?2.36+rand()*2.34:duration,period:duration+2+rand()*8,age:rand()*18,
      weight:(near?.018:.021)+rand()*(tap?.049:.036),near,start:tap?tap.time+rand()*.33:0}
  }
  const bank=Array.from({length:natural},(_,i)=>born(i))
  const groups=[[],[],[]]
  // Gusts have their own score and fade deterministically while scrubbing.
  const gusts=[[10.18,1179,91],[16.89,862,186],[30.93,1105,109]].map(([time,x,y])=>
    Array.from({length:18},(_,i)=>born(i,{x:x+(rand()-.5)*318,y,z:3.34+rand()*2.56,time:time+rand()*.92})))
  let index=0
  function shower(x,y,z,time){
    const box=groups[(index++)%3];box.length=0
    for(let i=0;i<burstSize;i++)box.push(born(i,{x,y,z,time}))
  }
  function update(c,t){
    let num=0,total=0
    const breeze=uniforms.breeze.value
    function draw(a,dt){
      if(dt<0||dt>a.duration+1.82)return
      const u=clamp(dt/a.duration),rest=between(.76,1,u),life=between(0,.371,dt)*(1.-between(a.duration-.12,a.duration+1.82,dt))
      const {X,Y,d,finalX,finalY,dest,phase,s,color,wobble,weight,near}=a
      const phi=phase+u*(7.2+10.5*wobble)
      const twist=between(0,.09,u)*(1.-rest)
      const x=mix(X,finalX,u)+(38*sin(phi)+25*cos(phi*1.56+phase)-56*breeze)*twist
      const y=mix(Y,finalY,.35*u+.65*pow(u,1.131))+(16*cos(phi*1.26)-21*breeze)*twist
      const depth=min(height(x,y)*.972,mix(d,dest,u)+.374*cos(.655*phi)*twist)
      if(depth<.5)return
      const position=point(x,y,depth)
      const k=weight*(near?1.08:1)*(1+.11*breeze)
      body.position.copy(position)
      body.rotation.set(mix(1.43*sin(phi)+.21*sin(2.1*phi),-1.273,rest),mix(1.31*cos(phi*.611)+phase,.15,rest),phi*.34+1.31*cos(.82*phi)+s)
      body.scale.set(k*(.79+.18*s),k*1.17,k)
      body.updateMatrix()
      cast.setMatrixAt(num,body.matrix);brush.setXYZW(num++,color,near?1:0,0,life)
      if(a.rest&&u>.871){
        body.position.copy(point(mix(x,finalX,.69)+2.4,finalY+.7,dest-.012))
        body.rotation.set(0,0,.027);body.scale.set(k*1.7,k*.557,1);body.updateMatrix()
        shadow.setMatrixAt(total,body.matrix);density.setX(total++,.37*rest*life)
      }
    }
    for(const a of bank)draw(a,(c+a.age)%a.period)
    for(const box of gusts)for(const p of box)draw(p,t-p.start)
    for(const box of groups)for(const p of box)draw(p,c-p.start)
    cast.count=num;shadow.count=total
    cast.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=brush.needsUpdate=density.needsUpdate=true
  }
  pollen(ctx);haze(ctx)
  const far=new T.Group();far.scale.setScalar(.251);scene.add(far)
  const wings=flock(far),song=flock(far)
  for(const g of far.children)for(const [i,m] of g.children.entries()){
    m.scale.multiplyScalar(.754)
    m.material.color.setScalar(.56);m.material.blending=T.NormalBlending
    m.renderOrder=0
  }
  wings.launch(5.96,V(-16,-3,-63),V(-44,7,-69))
  return {shower,abandon(){groups.forEach(b=>b.length=0)},bird(x,y,t){
      const start=point(x,y,14.7).multiplyScalar(1/.251)
      song.launch(t,start,start.clone().add(V(-39,12,-6)))
    },frame(c,t,quiet){
      if(quiet){cast.visible=shadow.visible=false;return}
      update(c,t);wings.update(t);song.update(c)
    }}
}
