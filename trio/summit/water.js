import * as T from 'three'
import process from './stream.glsl'
const {sin,cos,sqrt,max,min}=Math
export function waters({scene,rand,uniforms,grid,depth,point}){
 const ribbons=[]
 function stream(width,seconds,alpha,knots){
   const path=offset=>new T.CatmullRomCurve3(knots.map(k=>new T.Vector3(k[offset],k[offset+1],0)))
   const l=path(0),r=path(2),n=max(12,Math.round(width*.38)),m=max(15,Math.floor(l.getLength()*.48))
   const pos=[],st=[],uv=[],ids=[]
   for(let j=0;j<=m;j++){
      const v=j/m,a=l.getPointAt(v),b=r.getPointAt(v)
      for(let i=0;i<=n;i++){
         const u=i/n,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u
         // The curtain clears the wall; finer veils peel off nearer the rock.
         const gap=(.012+.048*sin(u*Math.PI)+.013*sin(13*u+v*2.))*min(1,width/55)
         const d=depth(x,y)*(1.-gap)
         const at=point(x,y,d)
         pos.push(at.x,at.y,at.z)
         st.push(x/1672,1-y/941);uv.push(u,v)
         const k=j*(n+1)+i
         if(i*j)ids.push(k-n-2,k-n-1,k,k,k-1,k-n-2)
      }
   }
   const g=new T.BufferGeometry()
   for(const [name,arr,size] of [['position',pos,3],['uv',uv,2],['plate',st,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
   g.setIndex(ids)
   const layer=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:{...uniforms,stream:{value:new T.Vector4(width,seconds,alpha,rand()*17.)}},
      vertexShader:`
      varying vec2 ink,source;
      varying vec3 world;
      attribute vec2 plate;
      uniform float sec;
      void main(){
         vec3 p=position;
         ink=plate;source=uv;world=p;
         p.z+=.019*sin(uv.x*38.+sqrt(.01+uv.y)*34.-sec*4.5)*smoothstep(0.,.52,uv.y);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader:process,
      transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide
   }))
   layer.renderOrder=4+ribbons.length
   scene.add(layer);ribbons.push(layer)
 }
 stream(86,4.4,.96,[
   [902,256,946,255],[911,265,955,265],[919,286,966,284],[922,312,980,308],
   [927,338,992,335],[929,375,1005,371],[933,423,1028,418],
   [943,470,1037,468],[948,504,1046,503],[963,539,1058,536],
   [986,583,1068,580],[1010,653,1093,646],[1019,722,1125,710],
   [1025,786,1152,772],[1035,864,1177,841],[1034,955,1192,948]
 ])
 // Water hitting the spur at mid-height parts into thinner, quicker streams.
 stream(45,2.84,.81,[
   [925,459,960,460],[942,483,977,477],[949,504,989,504],[944,540,1002,533],
   [951,582,1016,578],[957,631,1025,629],[958,685,1037,683],
   [974,747,1054,739],[979,820,1072,817],[983,902,1100,896],[992,960,1111,948]
 ])
 stream(17,2.18,.64,[
   [920,469,942,469],[903,479,919,486],[891,514,910,512],
   [882,563,905,563],[878,633,910,621],[875,714,914,702],[873,800,922,800],[866,859,929,866]
 ])
 stream(23,2.41,.76,[
   [917,468,928,465],[926,486,951,481],[934,534,958,521],
   [933,612,969,610],[929,668,976,670],[933,736,992,741],[934,848,1004,850]
 ])
 const foam=[],pace=[]
 for(let i=0;i<6700;i++){
   const u=rand(),v=rand(),spray=i<4800
   let x=spray?1088+148*(u-.5):951+71*(u-.5)
   let y=spray?849+v*80:484+(u-.5)*68+30*(v-.5)
   const d=depth(x,y)*(spray?.87:.92),origin=point(x,y,d)
   foam.push(...origin.toArray())
   pace.push(rand(),rand(),rand(),spray?1:0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(foam,3))
 g.setAttribute('pace',new T.Float32BufferAttribute(pace,4))
 const drops=new T.Points(g,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
    attribute vec4 pace;
    uniform float sec,focus,px;
    varying float alpha;
    void main(){
       float t=fract(pace.x+sec*(.49+.4*pace.y));
       float radius=.35+.65*pace.z;
       vec3 p=position;
       p.x+=t*radius*(pace.y-.38)*mix(4.,14.,pace.w);
       p.z+=t*radius*3.2;
       p.y+=mix(1.7,5.4,pace.w)*((1.8+pace.z)*t-3.7*t*t)*radius;
       vec4 q=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*q;
       gl_PointSize=clamp(px*radius*mix(.91,1.54,pace.w),.86,3.6);
       alpha=sin(t*3.14159265)*(.33+.31*pace.y)*(.85+.32*focus);
    }`,
    fragmentShader:`
    varying float alpha;
    void main(){
      gl_FragColor=vec4(1.,.989,.948,alpha*(1.-smoothstep(.03,.49,length(gl_PointCoord-.5))));
    }`
 }))
 drops.frustumCulled=false;drops.renderOrder=20;scene.add(drops)
 return ribbons
}
