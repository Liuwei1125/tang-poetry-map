import * as T from 'three'
const {sin,cos,max,min}=Math

export function air({scene,uniforms,point,rand,depth}){
 const xyz=[],uv=[],size=[],tints=[],idx=[]
 function vapor(x,y,z,w,h,alpha,color,kind){
    const at=point(x,y,z),seed=rand()*28
    for(let i=0;i<4;i++){
       xyz.push(...at.toArray());uv.push(i%2,i>>1)
       size.push(w*z/941,h*z/941,seed,alpha);tints.push(...color,kind)
    }
    const k=xyz.length/3-4
    idx.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 // Clouds cross different ridges at different altitudes.
 for(let i=0;i<12;i++){
   const x=rand()*1772-50,y=224+rand()*382
   vapor(x,y,depth(x,y)*.96,470+rand()*380,42+rand()*69,.136,[.872,.892,.975],0)
 }
 for(let i=0;i<9;i++)vapor(804+rand()*161,184+rand()*60,66.-rand()*8.,145+rand()*104,63+rand()*41,.32,[.808,.669,.982],1)
 for(let i=0;i<21;i++)vapor(970+rand()*292,762+rand()*184,42+rand()*9,204+rand()*179,93+rand()*98,.32,[.92,.934,.992],2)
 for(let i=0;i<15;i++)vapor(rand()*1800-60,609+rand()*281,27+rand()*7,424+rand()*249,78+rand()*104,.19,[.812,.878,.958],0)
 const geom=new T.BufferGeometry()
 for(const [name,buf,n] of [['position',xyz,3],['uv',uv,2],['layer',size,4],['shade',tints,4]])geom.setAttribute(name,new T.Float32BufferAttribute(buf,n))
 geom.setIndex(idx)
 const clouds=new T.Mesh(geom,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
   vertexShader:`
   varying vec2 st,params;
   varying vec4 shade4;
   attribute vec4 layer,shade;
   uniform float sec;
   void main(){
     st=uv-.5;params=layer.zw;shade4=shade;
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec2 wind=vec2(.095*sin(sec*.204+layer.z),.107*cos(sec*.241+1.4*layer.z));
     if(shade.w>1.5)wind*=1.56;
     p.xy+=(st+wind)*layer.xy;
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`
   varying vec2 st,params;
   varying vec4 shade4;
   uniform float sec,focus,scent;
   uniform sampler2D field;
   void main(){
     float kind=shade4.w;
     vec2 wind=kind<.5?vec2(.012,.0009):kind>1.5?vec2(-.014,-.047):vec2(.007,-.025);
     vec2 p=st*vec2(kind<.5?1.58:.91,.54)+params.x;
     vec2 v=p+sec*wind;
     float haze=texture2D(field,v*.61).b;
     float broad=texture2D(field,v*.83+.157*haze).b;
     float wisps=texture2D(field,v*.52+.181*broad+.06*haze+wind*sec*.3).g;
     float fine=texture2D(field,v*.91+.062*wisps+.084*broad).g;
     float opacity=smoothstep(.28,.79,haze*.47+broad*.29+wisps*.17+fine*.074);
     opacity*=params.y*(1.-smoothstep(.085,.5,length(st)));
     if(kind>.5&&kind<1.5) opacity*=.48+.94*scent;
     if(kind>1.5) opacity*=.71+.49*focus;
     gl_FragColor=vec4(shade4.rgb+vec3(.091,.067,.024)*(fine-.27),opacity);
   }`
 }))
 clouds.renderOrder=18;clouds.frustumCulled=false;scene.add(clouds)

 // Tiny seed heads carry the morning light across the near field.
 const seeds=Float32Array.from({length:336},()=>rand())
 const points=new T.BufferGeometry()
 points.setAttribute('position',new T.BufferAttribute(seeds,3))
 const pollen=new T.Points(points,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
    uniform float sec,px,gust;
    uniform vec4 release;
    varying float alpha;
    void main(){
      float t=fract(position.z+sec*(.043+.022*position.y));
      float seed=position.x*47.1;
      vec3 p=vec3(-.61+1.54*position.x,.146-position.y*.61+.25*t,-1.)*(5.+9.*position.y);
      p.x-=1.96*t+.48*sin(.48*sec+seed);
      p.y+=.18*sin(seed+.72*sec);
      alpha=sin(3.1415*t)*(.35+.31*sin(sec*2.21+seed));
      if(position.x<.44){
         float f=clamp((sec-release.w-.47*position.z)*.246,0.,1.);
         p=release.xyz+vec3(f*(.6+position.y*3.7),f*(.41+1.33*sin(seed))-3.9*f*f,2.06*f*position.z);
         alpha=sin(f*3.14159)*.87;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=px*(1.5+3.1*position.z);
    }`,
    fragmentShader:`
    varying float alpha;
    void main(){
      gl_FragColor=vec4(1.,.886,.632,alpha*(1.-smoothstep(.0,.48,length(gl_PointCoord-.5))));
    }`
 }))
 pollen.renderOrder=39;pollen.frustumCulled=false;scene.add(pollen)
}

export function egrets({scene,point,rand}){
 const flock=new T.Group();flock.visible=false;scene.add(flock)
 const ink=new T.MeshBasicMaterial({color:0x223044,side:T.DoubleSide})
 const chalk=new T.MeshBasicMaterial({color:0xfff2d9,side:T.DoubleSide})
 const birds=[]
 for(let i=0;i<4;i++){
    const bird=new T.Group();flock.add(bird)
    const chest=new T.Mesh(new T.SphereGeometry(1,10,8),chalk)
    chest.scale.set(.39,.105,.124);bird.add(chest)
    const neck=new T.CatmullRomCurve3([new T.Vector3(.17,.02,0),new T.Vector3(.34,.1,0),new T.Vector3(.71,.132,0)])
    bird.add(new T.Mesh(new T.TubeGeometry(neck,8,.044,6),ink))
    const beak=new T.Mesh(new T.ConeGeometry(.054,.27,6),chalk)
    beak.rotation.z=-1.571;beak.position.set(.78,.135,0);bird.add(beak)
    const tail=new T.Mesh(new T.ConeGeometry(.077,.68,6),ink)
    tail.rotation.z=1.571;tail.position.x=-.51;bird.add(tail)
    const wings=[]
    for(const side of [-1,1]){
       const pos=[],colors=[],idx=[]
       for(let j=0;j<=12;j++){
         const f=j/12,a=f*.66-f*f*.92,w=.239*(1-f*f*.89)
         pos.push(a-w,0,1.26*f*side,a+w,0,1.26*f*side)
         const u=T.MathUtils.smoothstep(f,.52,.86)
         colors.push(...chalk.color.clone().lerp(ink.color,u).toArray(),...chalk.color.clone().lerp(ink.color,.59*u).toArray())
         if(j>0)idx.push(j*2-2,j*2-1,j*2,j*2,j*2-1,j*2+1)
       }
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx)
       bird.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
       wings.push(g.attributes.position)
    }
    bird.scale.setScalar(.47+rand()*.16)
    birds.push({bird,wings,phase:rand()*9})
 }
 let start=-100,origin=new T.Vector3(),dir=1
 function launch(t,p,sign=1){
    start=t;origin.copy(p);dir=sign
 }
 function fly(t){
   t-=start
   flock.visible=t>=0&&t<16
   if(!flock.visible)return
   for(let i=0;i<birds.length;i++){
     const {bird,wings,phase}=birds[i]
     const age=t-.16*i
     bird.visible=age>=0
     const k=age/14.
     bird.position.copy(origin).add(new T.Vector3(dir*(5.97*age+i*.45),.73*age+.62*sin(1.1*age+phase)+i*.6,-age*.81+i*.72))
     bird.rotation.set(.28*sin(age*.72+phase),dir>0?.132:3.01,.074*sin(.81*age+phase))
     bird.scale.setScalar((.59-i*.037)*T.MathUtils.smoothstep(age,0,.65)*(1.-T.MathUtils.smoothstep(age,12.5,15.)))
     for(const p of wings){
        for(let j=0;j<p.count;j++){
           const f=Math.abs(p.getZ(j))/1.26
           const angle=.18+.72*sin((8.9+.18*i)*age+phase-.78*f)*(.59+.41*sin(age*1.05+phase))
           p.setY(j,.14*sin(f*3.14)+f*angle)
        }
        p.needsUpdate=true
     }
   }
 }
 return {launch,fly}
}
