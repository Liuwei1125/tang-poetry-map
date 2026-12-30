import * as T from 'three'
import {samples} from './range.js'
import {carve,point} from '../../immersion/carving.js'
import {clamp,ease,mix} from '../../listening/path.js'

const V=(...p)=>new T.Vector3(...p),{min,max,sin,cos,PI,abs}=Math
const w=672,h=378
const A=1672/941
const stairs=[578,585,593,601,612,624,637,650,664,680,697,717,739,760,785,812,845,883,924,970]
const rise=(a,b,x)=>ease((x-a)/(b-a))
function grading(){
  // Disparity, not metres. Bound its first differences where one twig
  // falls across two peaks. Correct the treads of the central ascent.
  const d=Float32Array.from(samples,n=>n/255)
  for(let j=0;j<2;j++){
    const step=j===0?1:-1
    for(let k=j?d.length-1:0;k>=0&&k<d.length;k+=step){
      let p=d[k],dx=(k%w)-step
      if(dx>=0&&dx<w)p=clamp(p,d[k-step]-.017,d[k-step]+.017)
      if(d[k-w*step]!=null)p=clamp(p,d[k-step*w]-.017,d[k-step*w]+.017)
      d[k]=p
    }
  }
  function height(x,y){
    const u=clamp(x/1672)*(w-1),v=clamp(y/941)*(h-1)
    const a=min(w-2,u|0),b=min(h-2,v|0),k=a+b*w
    let r=mix(mix(d[k],d[k+1],u-a),mix(d[k+w],d[k+1+w],u-a),v-b)
    const side=rise(144,96,Math.abs(x-1144+.65*(y-585))-.56*(y-576))
    const stairsMask=side*rise(569,607,y)
    if(stairsMask){
      const v=y+.013*(x-909)
      let i=1
      while(i<stairs.length-1&&stairs[i]<v)i++
      const f=clamp((v-stairs[i-1])/(stairs[i]-stairs[i-1]))
      r+=.025*stairsMask*(min(1,f*2.97)-f)
    }
    return 1/(.032+.277*r)
  }
  return height
}
function landscape({scene,path,uniforms,small},height){
  const nx=small?406:628,ny=Math.round(nx/A)
  const g=new T.PlaneGeometry(1,1,nx,ny),v=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<v.count;i++){
    const a=uv.getX(i),b=uv.getY(i),d=height(a*1672,(1-b)*941)
    v.setXYZ(i,(a-.5)*A*d,(b-.5)*d,-d)
  }
  const m=new T.ShaderMaterial({
    uniforms:{...uniforms,source:{value:path}},side:T.DoubleSide,
    vertexShader:`
      uniform float breeze,clock;
      varying vec2 st;varying vec3 here;
      void main(){
        vec3 p=position;
        vec2 s=vec2(uv.x,1.-uv.y);
        float flexible=smoothstep(.10,.20,s.x)*(1.-smoothstep(.43,.62,s.x))
          *(1.-smoothstep(.345,.46,s.y))*smoothstep(.12,.27,s.y+.08);
        float wind=sin(clock*1.35-p.x*3.)+.51*sin(clock*.81+p.y*1.78);
        p.x-=.004*flexible*(wind+breeze);
        p.y+=.0053*flexible*(wind-breeze);
        st=uv;here=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;varying vec3 here;
      uniform sampler2D source,grain;
      uniform float clock,breeze,gleam,quiet;
      float n(vec2 q){return texture2D(grain,(q+.5)/256.).x;}
      float curl(vec2 q){
        mat2 turn=mat2(1.53,1.29,-1.29,1.53);
        return .535*n(q)+.263*n(turn*q+10.)+.139*n(turn*turn*q-24.)+.063*n(turn*turn*turn*q+87.);
      }
      void main(){
        vec3 original=texture2D(source,st).rgb;
        vec3 color=original;
        vec2 uv=vec2(st.x,1.-st.y);
        float L=dot(color,vec3(.26,.61,.13));
        float t=clock;
        float farField=smoothstep(13.9,19.,-here.z);
        float hills=farField*(1.-smoothstep(.13,.34,uv.x))*smoothstep(.406,.68,uv.y);
        if(hills>.001){
          float cloud=curl(uv*vec2(12.,29.)-vec2(t*.139,t*.031));
          float sea=n(uv*vec2(34.,92.)-vec2(t*.31+17.,.31*t));
          float drift=.51*smoothstep(.358,.85,cloud+.14*sea)*hills;
          color=mix(color,vec3(.965,.969,.992),drift);
        }
        vec2 light=(uv-vec2(.401,.136))*vec2(1.78,1.);
        float l=length(light);
        float branch=1.-smoothstep(.15,.44,uv.y);
        float pink=clamp((original.r-original.g)*3.7,0.,1.)*branch;
        float off=.027*sin(t*1.42+uv.x*14.)+.012*breeze;
        float a=(light.x*.57+.14*light.y)/max(.001,l);
        float shaft=n(vec2(54.*a+.66*sin(t*.46+14.*a),off*6.));
        float pulse=(.62+.29*sin(.66*t)+.16*sin(.911*t+.8))*quiet+.39*breeze;
        float beams=(.01+.154*shaft)*smoothstep(.02,.136,light.y)*(1.-smoothstep(.15,.81,l))
            *(1.-smoothstep(.29,.61,abs(a)))*(.64+pulse);
        color+=(1.-color)*vec3(1.,.786,.454)*(beams+.46*exp(-6.3*l)*(.36+pulse+.68*gleam));
        float stone=smoothstep(.49,.817,uv.y)*(1.-farField);
        float gate=smoothstep(.291,.52,uv.y)*smoothstep(.213,.41,uv.x)*(1.-smoothstep(.63,.72,uv.y));
        if(stone+gate>.01){
          vec2 coords=here.xy*vec2(6.2,8.)+here.z*vec2(.49,3.6)+vec2(.45*t,.21*t);
          float shade= n(coords)*.57+.29*n(coords*2.19-t*.48)+.14*n(coords*4.93);
          float dapple=smoothstep(.33,.72,shade);
          float weight=max(stone,.67*gate)*smoothstep(.114,.53,L);
          color*=1.+(.135+.071*breeze)*(dapple-.56)*weight;
          color+=vec3(.068,.042,.012)*weight*dapple*(.29+.75*gleam);
        }
        color+=pink*vec3(.067,.035,.026)*(.25+gleam+.49*sin(uv.x*27.+t));
        gl_FragColor=vec4(color,1.);
      }`
  })
  const ground=new T.Mesh(g,m);ground.name='青石山径';scene.add(ground)
  return ground
}
function traveller({scene,poem,uniforms},height){
  const d=height(903,754)*.977
  const base=point(904,759,d)
  const person=new T.Group()
  person.position.copy(base);scene.add(person)
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,ink:{value:poem}},
    vertexShader:`
      varying vec2 st;
      varying vec3 n;
      uniform float clock,breeze,gaze,stride;
      void main(){
        st=uv;
        n=normal;
        float time=clock;
        float y=941.*(1.-uv.y),x=uv.x*1672.;
        vec3 p=position;
        float wind=sin(1.41*time+p.y*8.)+.51*cos(2.11*time-5.7*p.x)-1.57*breeze;
        float waist=smoothstep(603.,720.,y)*(1.-smoothstep(722.,757.,y))*(1.-smoothstep(888.,958.,x));
        float ties=(1.-smoothstep(869.,900.,x))*smoothstep(623.,691.,y)*(1.-smoothstep(713.,742.,y));
        float back=1.-smoothstep(547.,621.,y);
        float face=1.-smoothstep(526.,552.,y);
        p.x+=.016*wind*waist+.006*wind*ties+.016*face*gaze;
        p.y+=.009*wind*waist+.005*sin(1.62*time+.6)*back+.003*face*gaze;
        p.z+=.008*wind*ties;
        float foot=smoothstep(681.,749.,y)*(1.-smoothstep(949.,961.,x));
        float left=1.-smoothstep(882.,909.,x);
        p.xy+=foot*abs(stride)*vec2((1.-left)*.064-left*.065,.065*(.32+.68*left));
        p.x+=abs(stride)*ties*.016;
        p.y+=.024*abs(stride)*smoothstep(953.,966.,x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D ink;
      uniform float clock,breeze;
      varying vec2 st;varying vec3 n;
      void main(){
         vec3 tint=texture2D(ink,st).rgb;
         float edge=pow(clamp(1.-abs(n.z),0.,1.),2.);
         float light=sin(clock*.94+11.*st.y)+.53*breeze;
         tint+=vec3(.057,.043,.018)*edge;
         tint*=.992+.023*light*(.5+.5*sin(105.*st.x+14.*st.y));
         gl_FragColor=vec4(tint,1.);
      }`
  })
  function form(data,z=0,r=.066,fold=0){
    return carve(person,mat,data,{origin:base.toArray(),depth:d+z,radius:r,sub:3,segments:44,
      surface:(x,y,s,u,l)=>l*fold*(sin(26*u+5*s)+.37*cos(41*u-s*8))})
  }
  form([[511,906,912],[514,903,915],[518,903,915],[522,906,914]],0,.027)
  form([[518,913,918],[521,905,921],[526,902,922],[534,904,922],[540,907,923],[545,904,924],[552,900,927]],.005,.081)
  form([[541,906,923],[549,897,928],[557,885,937],[575,881,940],[593,880,946],[616,881,944],[647,882,933],[665,878,928]],.003,.113,.018)
  form([[556,887,895],[567,881,899],[593,874,898],[622,872,892],[637,873,887],[641,879,887],[653,880,888]],.018,.071,.013)
  form([[553,928,935],[559,928,939],[574,931,945],[597,929,952],[602,929,963],[607,929,966],[619,928,963],[633,928,960],[656,928,950],[663,938,946]],-.032,.063,.006)
  form([[600,894,929],[621,890,929],[648,882,933],[680,873,940],[704,866,945],[720,858,932],[732,862,928],[742,883,928],[748,874,926],[751,893,925]],-.023,.103,.026)
  form([[607,894,925],[631,886,922],[665,876,905],[684,866,897],[696,859,891],[708,852,886],[715,859,883],[730,858,880],[740,868,877]],-.085,.092,.012)
  form([[614,932,943],[647,931,943],[685,924,946],[698,926,945],[704,936,941]],0,.049,.009)
  form([[742,892,923],[749,889,920],[756,887,918],[760,894,911]],-.042,.054)
  form([[566,968,971],[574,967,971],[606,965,969],[685,963,967],[742,962,966],[756,961,965]],-.013,.013)
  form([[600,962,968],[604,960,973],[611,962,972],[614,963,969]],-.057,.023)
  // Contact the horizontal tread rather than the riser behind it.
  const shadow=new T.Mesh(new T.PlaneGeometry(1.053,.185),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 s;void main(){s=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 s;void main(){gl_FragColor=vec4(.11,.059,.023,.61*(1.-smoothstep(.02,.47,length(s))));}'
  }))
  shadow.position.copy(point(912,757,d+.054));person.name='寻春行旅';scene.add(shadow)
  // Two isolated, planted shifts coincide with the footfalls in the sound bed.
  return t=>{
    const early=rise(.47,1.21,t),late=rise(13.82,14.71,t)
    const step=early+late-1,st=sin(PI*early)-sin(PI*late)
    uniforms.stride.value=st
    const x=904+step*18,y=759-step*(step>0?21.4:24.1),z=d+step*0.33
    person.position.copy(point(x,y,z));person.position.y+=.027*abs(st)
    shadow.position.copy(point(x+8,y-2,z+.054))
  }
}
function flowering({scene,spray,uniforms},height){
  const vertexShader=`
    varying vec2 st;
    uniform float clock,breeze;
    void main(){
       st=uv;
       vec3 p=position;
       float x=uv.x;
       float w=1.-x;
       float wind=sin(clock*1.34+1.5*w)+.51*cos(.914*clock+2.4*w)+1.24*breeze;
       p.z+=(.041*sin(5.*x)+.021*cos(11.*x))*w;
       p.y+=(.019*wind+.003*sin(clock*3.5+uv.y*5.))*w;
       p.x-=.012*wind*w*w;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`
  const m=new T.ShaderMaterial({uniforms:{...uniforms,petals:{value:spray}},transparent:true,depthWrite:false,vertexShader,
    fragmentShader:`
      uniform sampler2D petals;
      uniform float gleam,clock;
      varying vec2 st;
      void main(){
          vec4 tex=texture2D(petals,st);
          float a=smoothstep(.022,.44,tex.a)*(1.-smoothstep(.826,.978,st.x))*tex.a;
          vec3 tint=tex.rgb*vec3(1.,.969,.96)+vec3(.021,.007,.003)*gleam;
          gl_FragColor=vec4(tint,a);
      }`})
  const g=new T.PlaneGeometry(1,.39,44,14)
  function one(x,y,w,angle,closer){
    const branch=new T.Mesh(g,m),d=height(x,y)*closer
    branch.position.copy(point(x,y,d))
    branch.scale.setScalar(w*d/941);branch.rotation.z=angle
    scene.add(branch);branch.renderOrder=1
  }
  one(495,252,194,.485,.79)
  one(862,229,194,.455,.796)
  one(1240,105,238,-.33,.825)
  one(1438,218,179,-.91,.759)
  one(661,79,121,.883,.75)
}
export function grove(ctx){
  const height=grading()
  const ground=landscape(ctx,height)
  const travel=traveller(ctx,height)
  flowering(ctx,height)
  return {ground,height,travel}
}
