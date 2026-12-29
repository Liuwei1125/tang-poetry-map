import * as THREE from 'three';

// Every building is a single static, vertex-painted mesh. All footprints face +Z.
const memo = new Map();
export const dusk={value:0},windTime={value:0},roofSnow={value:0};
const paint = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: .88, metalness: .02, flatShading: true
});
paint.onBeforeCompile = shader => {
  shader.uniforms.uDusk=dusk;
  shader.uniforms.uTime=windTime;
  shader.uniforms.uSnow=roofSnow;
  shader.vertexShader='attribute vec2 lamps; attribute vec3 carving; varying vec3 vRelief,vWood; varying float glowLevel; uniform float uTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    glowLevel=lamps.x;
    vRelief=carving;
    vWood=position;
    transformed.z+=lamps.y*sin(uTime*4.34+position.x*.52)*1.58;
    transformed.y+=lamps.y*cos(uTime*3.74+position.x*.61)*.56;
  `);
  shader.fragmentShader=`
    varying vec3 vRelief,vWood;
    varying float glowLevel;
    uniform float uDusk,uTime,uSnow;
    float kiln(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1231,.11369,.13787));
      q+=dot(q,q.zyx+19.19);
      return fract((q.x+q.y)*q.z);
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 wall=cross(dFdx(vWood),dFdy(vWood));
    wall*=inversesqrt(max(1.e-14,dot(wall,wall)));
    vec2 slab=vec2((abs(wall.x)>abs(wall.z)?vWood.z:vWood.x),vWood.y)/vec2(4.1,1.73);
    slab.x+=.5*mod(floor(slab.y),2.);
    vec2 grout=abs(fract(slab)-.5);
    vec2 f=max(fwidth(slab),vec2(.0001));
    vec2 fill=1.-smoothstep(.476-.51*f,.476+.51*f,grout);
    float tileFade=1.-smoothstep(.48,1.,fwidth(vRelief.x));
    // Relief is carried in eave coordinates so seams follow a lifted hip.
    if(vRelief.z>.9){
      float across=fract(vRelief.x);
      float raised=smoothstep(.63,.98,cos(across*6.2831853));
      float lap=smoothstep(.82,.97,fract(vRelief.y));
      float luster=.93+.105*sin(across*6.2831853)+raised*.41-lap*.17;
      float patina=kiln(floor(vRelief.xy));
      float shade=mix(.86,1.08,smoothstep(0.,5.,vRelief.y));
      diffuseColor.rgb*=shade*mix(1.,luster*(.94+.13*patina),tileFade);
      float cover=uSnow*smoothstep(.08,.73,wall.y)*(1.-.11*raised);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.82,.90)*(.9+.06*patina+.065*raised),.95*cover);
    }else if(vRelief.z<-.5&&abs(wall.y)<.51){
      float grit=kiln(floor(slab));
      float groutFade=1.-smoothstep(.38,1.,f.y);
      diffuseColor.rgb*=mix(.87,(.8+.21*grit)*(.55+.45*fill.x*fill.y),groutFade);
      diffuseColor.rgb*=.75+.25*smoothstep(0.,4.6,vWood.y);
    }else{
      float grain=sin(19.*(vWood.x+vWood.z)+2.9*sin(.48*vWood.y+vWood.z));
      diffuseColor.rgb*=.954+.044*grain;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.86,.9),.38*uSnow*smoothstep(.75,.97,wall.y));
    }
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance += vec3(1.4,.49,.064)*uDusk*glowLevel*(.96+.07*sin(uTime*2.6+glowLevel*15.0));
  `);
};
const tea = 0x295c5b, blue = 0x356b6b, ink = 0x263d44, shadow = 0x212e30;
const cinnabar = 0xb23f29, red = 0x96331f, oxblood = 0x6c2b21, wood = 0x68412c;
const yellow = 0xd7a154, brass = 0xb57738, gold = 0xffd786, glaze = 0x377770;
const ivory = 0xffebbf, plaster = 0xf5e6c9, stone = 0xc8b99d, grey = 0xa59b8c;
const tau = 2 * Math.PI;
const rect = (x,z) => [[-x,z],[x,z],[x,-z],[-x,-z]];
const poly = (n,r) => Array.from({length:n}, (_,i) => [r*Math.sin(tau*(i-.5)/n), r*Math.cos(tau*(i-.5)/n)]);
const corners = (n,r,d=r) => n===4 ? rect(r,d) : poly(n,r);

function build(type, seed) {
  const points = [], colors = [], indices = [], lamps=[], relief=[];
  let lamp=0,flag=0;
  const palette = new Map();
  const site=typeof seed==='string'?seed:'';
  let rng = site ? [...site].reduce((a,b)=>(a*31+b.charCodeAt(0))|0,0) : (seed|0)+32417;
  const rnd = () => ((rng = (Math.imul(rng,1664525)+1013904223) >>> 0)/4294967296);
  let ox=0, oy=0, oz=0, a=0, sn=0, cs=1;
  function at(x,y,z,ang,fn) {
    const prev=[ox,oy,oz,a,sn,cs];
    ox+=x*cs+z*sn; oy+=y; oz+=z*cs-x*sn;
    a+=ang; sn=Math.sin(a); cs=Math.cos(a);
    fn();
    [ox,oy,oz,a,sn,cs]=prev;
  }
  function face(color,A,B,C,D) {
    const i=points.length/3;
    let c=palette.get(color);
    if(!c) { c=new THREE.Color(color); palette.set(color,c); }
    const stonework=color===grey||color===stone||color===0x98855f;
    function v([x,y,z,u=0,v=0,section=stonework?-1:0]){
      relief.push(u,v,section);
      points.push(ox+cs*x+sn*z,oy+y,oz+cs*z-sn*x);
      colors.push(c.r,c.g,c.b);
      lamps.push(lamp,flag?Math.max(0,-x/9.95):0);
    }
    v(A);v(B);v(C);indices.push(i,i+1,i+2);
    if(D) {v(D); indices.push(i,i+2,i+3);}
  }
  function prism(ring,b,h,c,k=1,cap=c){
    const bottom=ring.map(([x,z])=>[x,b,z]);
    const top=ring.map(([x,z])=>[x*k,b+h,z*k]);
    for(let i=0;i<ring.length;i++) {
      const j=(i+1)%ring.length;
      if(k===0) face(c,bottom[i],bottom[j],top[i]);
      else face(c,bottom[i],bottom[j],top[j],top[i]);
      if(i>=2){
        face(c,bottom[0],bottom[i],bottom[i-1]);
        if(k) face(cap,top[0],top[i-1],top[i]);
      }
    }
  }
  function windowBox(...args){lamp=.73+.26*Math.abs(Math.sin(args[0]*43+args[1]));box(...args);lamp=0;}
  function box(x,y,z,w,h,d,c,k=1,cap=c) {
    at(x,y,z,0,()=>prism(rect(w/2,d/2),0,h,c,k,cap));
  }
  // Square timbers, curved ridges, and balustrades share this section.
  function beam(p,q,w,c,end=w) {
    const dir=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
    if(dir.lengthSq()<1e-8)return;
    dir.normalize();
    const u=new THREE.Vector3(0,1,0);
    if(Math.abs(dir.y)>.96) u.set(0,0,1);
    u.cross(dir).normalize();
    const v=new THREE.Vector3().crossVectors(dir,u);
    const rim=(p,r)=>rect(r*.5,r*.5).map(([s,t])=>[p[0]+u.x*s+v.x*t,p[1]+u.y*s+v.y*t,p[2]+u.z*s+v.z*t]);
    const A=rim(p,w),B=rim(q,end);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(c,A[j],A[i],B[i],B[j]);
    }
    face(c,...A); face(c,...B.reverse());
  }
  function sides(ring,fn) {
    ring.forEach(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length];
      at((u+x)/2,0,(v+z)/2,Math.atan2(z-v,u-x),()=>fn(Math.hypot(u-x,v-z),i));
    });
  }
  // Parametric swept tiles. The ridge can end in a line, a point, or an upper storey.
  function roof(y, outer, inner, h, cfg={}) {
    const n=outer.length;
    const {kick=h*.28,plain=false,minor=false,ridge=0,tile=tea,trim=yellow}=cfg;
    const steps=plain?4:minor?5:8;
    const stroke=plain?h*.068:h*.079;
    const pitch=minor?1.56:1.66;
    const amber=site==='yueyang'||site==='hangzhou';
    const strip=amber?[0xcf812c,0xdf913b,0xe4a345,0xceb061,0xdd993f,0xc6802f]
      : site==='yangzhou'?[0x456f61,0x306556,0x3d7563,0x326555,tea,0x3b705e]
      : [tile,blue,tile,0x2c5159,tile,0x396267];
    const eave=(i,f,t)=>{
      const j=(i+1)%n;
      const x=outer[i][0]+(outer[j][0]-outer[i][0])*f;
      const z=outer[i][1]+(outer[j][1]-outer[i][1])*f;
      const X=inner[i][0]+(inner[j][0]-inner[i][0])*f;
      const Z=inner[i][1]+(inner[j][1]-inner[i][1])*f;
      const edge=kick*Math.pow(Math.abs(f*2-1),3.5)*Math.pow(1-t,1.65);
      return [x*(1-t)+X*t, y+h*Math.pow(t,pitch)+edge,z*(1-t)+Z*t];
    };
    for(let i=0;i<n;i++){
      const edge=outer[(i+1)%n],start=outer[i];
      const L=Math.hypot(edge[0]-start[0],edge[1]-start[1]);
      const count=Math.min(36,Math.max(8,Math.round(L/(plain?1.76:minor?2.4:2.04))));
      const repeats=plain?1.5:2;
      const trimWidth=Math.min(.29*L/count,stroke*.78);
      const glazeTone=amber?0xf2bd61:site==='chengdu'?0xc09d61:0x6f9f90;
      const rows=Math.max(5,Math.floor(h*.95));
      const tileAt=(u,t)=>[...eave(i,u,t),u*count*repeats,t*rows,1];
      for(let j=0;j<count;j++){
        const left=j/count, right=(j+1)/count;
        let p=eave(i,left,0), q=eave(i,right,0);
        const down=m=>[m[0],m[1]-stroke,m[2]];
        face(plain?ink:trim,down(p),down(q),q,p);
        face(oxblood,down(q),down(p),[0,y-stroke,0]);
        // Raised semicircular drip tiles on the leading edge, alternating with flat pans.
        const delta=[(edge[0]-start[0])/L,(edge[1]-start[1])/L];
        const cap=(p,x,h)=>[p[0]+x*delta[0]-delta[1]*.064,p[1]+h,p[2]+x*delta[1]+delta[0]*.064];
        if(!plain){
          const m=eave(i,(left+right)*.5,0),r=trimWidth*.85;
          face(glazeTone,cap(m,-r,-r*.11),cap(m,r,-r*.11),cap(m,r*.42,r*.68),cap(m,-r*.42,r*.68));
          face(ink,cap(m,-r,-r*.11),cap(m,-r*.5,-r*.81),cap(m,r*.5,-r*.81),cap(m,r,-r*.11));
          if(!minor){
            const s=[m[0]*.994,m[1]-stroke*.9,m[2]*.994];
            beam(s,[m[0]*.84,y-stroke*1.45,m[2]*.84],r*.78,oxblood,r*.92);
          }
        }
        p=tileAt(left,0);q=tileAt(right,0);
        const col=plain?(site==='chengdu'?(j%2?0xae834d:0x9b7647):(j%2?tile:0x304849)):strip[(i+j)%strip.length];
        for(let k=1;k<=steps;k++){
          const P=tileAt(left,k/steps), Q=tileAt(right,k/steps);
          const collapsed=k===steps && Math.abs(Q[0]-P[0])+Math.abs(Q[2]-P[2])<.0001;
          face(col,p,q,Q,collapsed?undefined:P);
          p=P; q=Q;
        }
      }
      let prev=eave(i,0,0);
      const col=plain?blue:brass;
      for(let k=1;k<=steps;k++){
        const p=eave(i,0,k/steps);
        beam(prev,p,stroke*1.33,plain?ink:tea);
        if(!plain){
          const cap=q=>[q[0],q[1]+stroke*.73,q[2]];
          beam(cap(prev),cap(p),stroke*.53,col);
        }
        prev=p;
      }
      const tip=eave(i,0,0);
      const point=[tip[0]*1.06,tip[1]+stroke*1.85,tip[2]*1.06];
      beam(tip,point,stroke*1.25,plain?ink:trim,stroke*.31);
      if(!plain&&!minor){
        const neck=[tip[0]*1.027,tip[1]+stroke*1.15,tip[2]*1.027];
        const hook=[point[0]*1.016,point[1]+stroke*.82,point[2]*1.016];
        beam(neck,hook,stroke*.71,brass,stroke*.31);
        beam(hook,[point[0]*.988,point[1]+stroke*.95,point[2]*.988],stroke*.31,gold,stroke*.08);
        for(let a=1;a<4;a++){
          const u=eave(i,0,.067+.071*a);
          const b=[u[0]*1.012,u[1]+stroke*1.24,u[2]*1.012];
          beam(u,b,stroke*.6,trim,stroke*.45);
          beam(b,[b[0]*1.012,b[1]+stroke*.25,b[2]*1.012],stroke*.46,gold,stroke*.18);
        }
      }
      if(!minor && !plain) {
        at(tip[0]*.98,tip[1]-stroke*2.6,tip[2]*.98,0,()=>{
          prism(poly(9,stroke*.64),0,stroke*1.32,brass,.52);
          prism(poly(9,stroke*.68),0,stroke*.17,gold,.97);
          prism(poly(4,stroke*.3),-stroke*.62,stroke*.7,gold);
        });
      }
    }
    if(ridge){
      const Y=y+h;
      box(0,Y-stroke*.32,0,2*ridge+stroke,stroke*1.45,stroke*1.42,plain?ink:trim);
      for(const s of [-1,1]){
        const b=[s*ridge,Y+stroke*.31,0], m=[s*(ridge+stroke*1.5),Y+stroke*.8,0];
        beam(b,m,stroke*1.7,plain?blue:brass);
        beam(m,[m[0]+s*stroke*.5,Y+stroke*3.05,0],stroke*1.8,plain?ink:trim,stroke*.42);
      }
    }
  }
  function spire(y,h){
    at(0,y,0,0,()=>{
      prism(poly(8,h*.17),0,h*.14,brass,.64);
      prism(poly(8,h*.10),h*.12,h*.88,yellow,.03);
      for(let i=0;i<4;i++) prism(poly(8,h*(.161-i*.023)),h*(.19+i*.125),h*.072,i%2?brass:gold,.67);
    });
  }
  function railing(ring,y,h,white=false,div=4) {
    const c=white?stone:cinnabar, cap=white?ivory:yellow;
    sides(ring,(l)=>{
      box(0,y+h*.75,0,l+h*.18,h*.16,h*.20,cap);
      box(0,y+h*.23,0,l,h*.12,h*.16,c);
      for(let i=0;i<div;i++){
        const x=l*(i/div-.5);
        box(x,y,0,h*.19,h,h*.19,c);
        box(x,y+h*.91,0,h*.24,h*.12,h*.24,cap,.69);
        if(!i) box(x,y+h,0,h*.32,h*.18,h*.32,cap,.64);
        if(l/div>1.8*h){
          const half=l/div*.5;
          box(x+half,y+h*.31,0,h*.115,h*.46,h*.105,c);
          for(const side of [-1,1]){
            const center=x+half+side*h*.28;
            beam([center,y+.33*h,0],[center+side*h*.43,y+.75*h,0],h*.078,c);
          }
        }
      }
    });
  }
  // Timber frames, recessed shutter panels and painted bracket sets.
  function hall(y,w,d,h,n=4,div=4,opts={}){
    const {light=false,simple=false,open=false}=opts;
    const ring=corners(n,w,d);
    const col=h*.102;
    if(!open){
      const core=corners(n,w*.79,d*.79);
      prism(core,y,h*.91,light?plaster:oxblood);
      sides(core,(l)=>{
        const bays=Math.max(1,div-(div%2?0:1));
        for(let i=0;i<bays;i++){
          const x=((i+.5)/bays-.5)*l;
          const bh=h*(i===Math.floor(bays/2)?.78:.53);
          const bw=l/bays*.71;
          box(x,y+h*.79-bh,.03,bw,bh,h*.04,light?wood:red);
          windowBox(x,y+h*.37,h*.038,bw*.8,h*.34,h*.042,light?ink:ivory);
          // Paper lights are recessed behind latticed folding doors.
          const bars=bw>9?5:3;
          for(let b=1;b<=bars;b++) box(x+(b/(bars+1)-.5)*bw*.81,y+h*.37,h*.061,
            bw*(b===(bars+1)/2?.039:.019),h*.34,h*.019,wood);
          for(const lift of [.436,.627]) box(x,y+h*lift,h*.06,bw*.815,h*.016,h*.021,wood);
          if(!simple){
            for(const side of [-1,1]){
              box(x+side*bw*.204,y+h*.264,h*.056,bw*.36,h*.079,h*.023,oxblood);
              box(x+side*bw*.204,y+h*.277,h*.075,bw*.30,h*.055,h*.012,red);
              box(x+side*bw*.034,y+h*.292,h*.09,bw*.033,h*.027,h*.025,brass);
            }
          }
        }
      });
    }
    sides(ring,(l,side)=>{
      const bays=n===4 && side%2===1?Math.max(2,div-2):div;
      for(let i=0;i<bays;i++){
        const x=l*(i/bays-.5);
        at(x,y,0,0,()=>{
          prism(poly(simple?6:10,col*.52),0,h*.805,cinnabar,.90);
          prism(poly(8,col*.74),0,col*.63,stone,.90);
          prism(poly(8,col*.56),h*.65,col*.24,brass,.97);
        });
        box(x,y+h*.699,0,col*1.16,col*.77,col*1.17,oxblood,1.29);
        box(x,y+h*.77,col*.22,col*2.75,col*.56,col*1.39,glaze,1.13);
        if(!simple||type==='tower'){
          // Two tiers of interlocking arms and out-thrust cantilevers support the eave.
          for(const side of [-1,1]){
            box(x+side*col*.99,y+h*.82,col*.73,col*.62,col*.61,col*1.61,brass,1.28);
            beam([x+side*col*.56,y+h*.80,col*.21],
                 [x+side*col*1.61,y+h*.91,col*1.67],col*.49,tea,col*.61);
          }
          box(x,y+h*.873,col*.91,col*3.51,col*.48,col*1.67,cinnabar,1.16);
          box(x,y+h*.928,col*1.35,col*2.52,col*.31,col*1.53,glaze);
          box(x,y+h*.955,col*1.58,col*2.66,col*.20,col*1.62,gold);
        }
      }
    });
    prism(corners(n,w+col*.66,d+col*.66),y+h*.83,h*.096,simple?cinnabar:glaze);
    prism(corners(n,w+col,d+col),y+h*.923,h*.091,oxblood,1.025);
    prism(corners(n,w+col*1.16,d+col*1.16),y+h*.902,h*.029,brass);
    prism(corners(n,w+col*1.29,d+col*1.29),y+h*.963,h*.034,tea,1.025);
    if(!simple && n===4){
      box(0,y+h*.67,d+col*1.27,h*.99,h*.29,h*.06,brass);
      box(0,y+h*.69,d+col*1.31,h*.92,h*.25,h*.062,tea);
      for(let i=-1;i<=1;i++) box(i*h*.235,y+h*.74,d+col*1.355,h*.104,h*.13,h*.028,gold);
    }
  }
  function steps(x,z,y,w,n,rise,depth){
    for(let i=0;i<n;i++) box(x,y,z+depth*i,w,(n-i)*rise,depth*1.035,i%2?plaster:stone);
    for(const s of [-1,1]) beam([x+s*w*.5,y+n*rise+.42,z-depth*.5],[x+s*w*.5,y+rise*.79,z+depth*(n-.5)],rise*1.35,ivory);
  }
  function pavilion(w,d,b,h,grand=false) {
    box(0,0,0,w*2.42,b*.74,d*2.49,grey,.97);
    box(0,b*.74,0,w*2.47,b*.26,d*2.56,plaster);
    hall(b,w,d,h,4,grand?5:3,{simple:!grand});
    const y=b+h;
    if(!grand) {
      roof(y,rect(w*1.34,d*1.43),rect(w*.61,0),h*.81,{ridge:w*.61,minor:true});
      return;
    }
    roof(y,rect(w*1.35,d*1.58),rect(w*.82,d*.80),h*.52,{kick:h*.19});
    hall(y+h*.46,w*.86,d*.87,h*.46,4,5,{light:true,simple:true});
    roof(y+h*.92,rect(w*1.20,d*1.39),rect(w*.64,0),h*1.05,{ridge:w*.64,tile:0x286260});
  }
  function squareTower(){
    const highWall=site==='yongji';
    const base=highWall?16:7.5;
    box(0,0,0,85,base-1,66,grey,.94);
    box(0,0,0,86,1.21,67,stone,.992);
    box(0,base-2.6,0,80,.7,63,stone,1.009);
    box(0,base-1.9,0,81,.92,63,grey,1.009);
    box(0,base-1,0,82,1,64,plaster);
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        box(37.9*side,1.09,30.76*end,3.9,base-2.1,3.32,stone,.94);
      }
      for(let j=0;j<2;j++)lantern(side*(16+17*j),base+3.51,24,.85);
    }
    steps(0,32,0,23,highWall?12:7,highWall?base/12:base/7,1.72);
    let y=base;
    for(let j=0;j<3;j++){
      const w=31-j*4.5,d=22-j*2.35;
      const h=19-j*1.48;
      if(j>0){
        prism(rect(w+4,d+4),y-1.1,1.19,oxblood,1.08);
        box(0,y,0,2*w+13,1.45,2*d+13,brass,1,stone);
        y+=1.45;
      }
      railing(rect(w+5,d+5),y,3.96,highWall,6);
      hall(y,w,d,h,4,5,{simple:j===1,light:!highWall && j===1});
      y+=h;
      const H=j===2?(highWall?21.5:23):12.56-j*.65;
      const ridge=j===2?(highWall?14:9):0;
      const inner=j===2?rect(ridge,0):rect(w-6,d-4);
      roof(y,rect(w+13,d+11),inner,H,{ridge,kick:highWall?4.91:8.52,minor:j<2});
      y+=H-.51;
    }
  }
  function tower(){
    if(site==='yueyang'||site==='yongji') return squareTower();
    prism(poly(8,48),0,4.5,grey,.94,stone);
    prism(poly(8,47),4.5,1.9,plaster);
    steps(0,43.2,0,23,6,1.06,2.1);
    let y=6.4;
    for(let j=0;j<4;j++){
      const w=31-j*3.65;
      const h=16-j*1.12, r=w*1.47;
      if(j>0){
        prism(poly(8,w*1.24),y-1.42,1.47,oxblood,1.08,red);
        prism(poly(8,w*1.36),y,1.13,yellow,1,stone);
        y+=1.13;
      }
      railing(poly(8,w*1.31),y,3.28,false,3);
      hall(y,w,w,h,8,2,{light:j%2===0,simple:j<3});
      y+=h;
      const crown=j===3;
      const H=crown?21:8-j*.48;
      roof(y,poly(8,r),poly(8,crown?0:w*.7),H,{kick:r*.135,minor:!crown});
      y+=H-.57;
    }
    spire(y,12);
  }
  function pagoda(){
    const short=site==='hangzhou', count=short?5:7;
    prism(poly(8,48),0,6,grey,.9,stone);
    prism(poly(8,44),6,3,plaster,.985);
    railing(poly(8,41.5),9,4.2,true,3);
    let y=9;
    for(let j=0;j<count;j++){
      const r=27.9-j*(short?2.48:2.12);
      const h=short?26-j*1.51:(j===0?25:18.2-j*.85);
      const ring=poly(8,r);
      prism(ring,y,h,short?red:plaster,.982);
      sides(ring,l=>{
        box(0,y+h*.17,0,l*.31,h*.53,.45,oxblood);
        windowBox(0,y+h*.19,.2,l*.21,h*.45,.37,short?ivory:ink);
        for(let i=-1;i<=1;i++)box(i*l*.055,y+h*.19,.57,l*.013,h*.45,.18,wood);
        for(let i=0;i<2;i++)box(0,y+h*(.29+i*.23),.58,l*.21,h*.014,.21,wood);
        box(0,y+h*.145,.42,l*.37,h*.041,1.38,brass);
        box(l*.5,y,0,1.47,h,1.47,cinnabar);
        for(let sign of [-1,1]){
          const x=l*.374*sign;
          box(x,y+h*.71,.48,1.06,h*.068,1.69,tea,1.39);
          beam([x,y+h*.733,.87],[x,y+h*.887,3.27],.75,red,.98);
          box(x,y+h*.84,2.37,2.66,h*.049,1.41,brass,1.3);
        }
      });
      prism(poly(8,r*1.11),y+h*.79,h*.07,cinnabar);
      prism(poly(8,r*1.16),y+h*.86,h*.15,oxblood,1.14);
      y+=h;
      const top=j===count-1;
      const H=top?19:(short?12:9)-j*.38;
      roof(y,poly(8,r*1.68),poly(8,top?0:r*.86),H,{minor:true,kick:r*.154,trim:brass});
      y+=H-.41;
      if(!top)prism(poly(8,r*1.05),y-.25,1.68,red,.98);
      y+=1.39;
    }
    spire(y-1.4,23);
  }
  // A through-arch is built from masonry wedges, leaving the opening empty.
  function arch(r,d,h,spring,deck,material,segments=18){
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI,b=(i+1)/segments*Math.PI;
      const x=-r*Math.cos(a), X=-r*Math.cos(b);
      const y=spring+h*Math.sin(a), Y=spring+h*Math.sin(b);
      const t=deck(x),T=deck(X);
      face(grey,[x,y,d],[x,y,-d],[X,Y,-d],[X,Y,d]);
      face(plaster,[x,t,d],[X,T,d],[X,T,-d],[x,t,-d]);
      for(const s of [-1,1]) {
        const L=[x,y,s*d], R=[X,Y,s*d];
        const U=[x,t,s*d],V=[X,T,s*d];
        if(s>0) face(material,L,R,V,U); else face(material,R,L,U,V);
        const z=s*(d+.06);
        beam([x,y+.44,z],[X,Y+.44,z],Math.min(r*.11,1.77),i%3?stone:plaster);
      }
    }
  }
  function bridge() {
    const Y=x=>24.2-20*Math.pow(Math.abs(x)/50,1.65);
    arch(32,7.5,16,3,Y,grey,32);
    for(const sign of [-1,1]){
      at(0,0,0,sign===1?0:Math.PI,()=>{
        box(33,0,0,5,3,15.25,grey);
        for(let i=0;i<9;i++){
          const x=33+i*2;
          box(x,0,0,2,Y(x),15,grey,1,i%2?stone:plaster);
        }
      });
      const z=7.48*sign;
      for(let i=0;i<=20;i++){
        const x=i*5-50,y=Y(x),cap=i%2===0;
        box(x,y-.8,z,cap?1.47:.94,cap?6.7:5.34,cap?1.47:.94,stone);
        if(cap) {
          box(x,y+5.8,z,1.99,.75,1.99,plaster,.76);
          box(x,y+6.52,z,1.24,.99,1.24,ivory,.6);
        }
        if(i) {
          const py=Y(x-5);
          for(const lift of [.09,2.1,4.5]) beam([x-5,py+lift,z],[x,y+lift,z],lift===2.1?.63:1.12,lift<1?stone:plaster);
        }
      }
    }
  }
  function portal(w,d,h,r,mat) {
    for(const s of [-1,1]) box((w+r)/2*s,0,0,w-r,h,2*d,mat);
    arch(r,d,r*.78,h*.39,()=>h,mat,12);
    for(const s of [-1,1]){
      for(const t of [-1,1]) box(s*(r+.27),0,d*t,Math.min(1.25,r*.11),h*.41,.93,stone);
    }
    box(0,h,0,2*w+.84,.97,2*d+.97,plaster);
    box(0,h-2.76,d+.15,r*1.22,2,.45,oxblood);
    box(0,h-2.53,d+.36,r*1.09,1.57,.28,brass);
  }
  function gate(){
    portal(20,11.2,17.5,6.5,0x98855f);
    for(const s of [-1,1]) {
      // Turning wings with stone battlements.
      const path=[[s*19,0],[s*32,-3],[s*42,-16],[s*55,-20]];
      for(let j=0;j<path.length-1;j++){
        const [x,z]=path[j], [X,Z]=path[j+1];
        const l=Math.hypot(X-x,Z-z),h=13-j*1.27;
        at((x+X)*.5,0,(z+Z)*.5,Math.atan2(z-Z,X-x),()=>{
          box(0,0,0,l+3,h,9.4,0x98855f,.94);
          box(0,h,0,l+2,.94,9.2,stone);
          for(const t of [-1,1]) {
            box(0,h+.94,3.81*t,l+1.47,1.11,1.32,grey);
            for(let k=0;k<4;k++) box((k-1.5)*l/4,h+2,3.81*t,l*.154,1.74,1.32,grey,1,stone);
          }
        });
      }
      for(let k=-5;k<=5;k++)box(k*3.66,18.46,10.72*s,2.28,2.63,1.42,grey,1,stone);
      // Narrow pennons mark each end of the pass.
      at(30*s,13,-2,0,()=>{
        box(0,0,0,.61,19,.61,wood);
        box(0,19,0,.92,1.54,.92,yellow,0);
        const A=[0,18,0],B=[-5.3,18.53,.66],C=[-5.3,13.72,.66],D=[0,12,0],tip=[-9.95,15.36,0];
        flag=1;face(cinnabar,A,B,C,D);face(cinnabar,D,C,B,A);
        face(red,B,tip,C);face(red,C,tip,B);
        beam([0,17.56,0],[-5.3,18.09,.66],.29,yellow);
        flag=0;
      });
    }
    at(0,18.47,0,0,()=>pavilion(14,7.41,1.26,10.48,true));
  }
  function capital(){
    box(0,0,0,100,2.8,75,grey,.98,stone);
    box(0,2.8,0,97.4,.85,73,plaster);
    at(0,3.65,-12,0,()=>{
      box(0,0,0,60,3.2,34,stone,.98,ivory);
      at(0,3.2,0,0,()=>pavilion(23,11.97,4.9,14,true));
      steps(0,15,0,14,8,1.012,1.35);
      for(const s of [-1,1]){
        box(17*s,0,17.42,17.42,1.66,5,stone);
        steps(17*s,20,0,9,3,.55,1.21);
      }
    });
    for(const s of [-1,1]) {
      box(47*s,3.65,0,6,7.46,72,red,.96);
      box(47*s,11.06,0,7.24,1.16,72,blue,1,tea);
      box(29*s,3.65,34,36,7.46,6.3,cinnabar,.96);
      box(29*s,11.06,34,36,1.16,7.21,blue,1,tea);
      for(const t of [-1,1]){
        box(45*s,0,32*t,13,12.27,13,stone,.94);
        at(45*s,12.27,32*t,0,()=>pavilion(6.3,5.1,.86,6.16));
      }
      at(s*37,3.65,-3,-s*Math.PI/2,()=>pavilion(15.34,5.5,1.79,7.9));
      for(let i=-1;i<=1;i++){
        at(s*27,3.65,13+i*5.6,0,()=>{
          box(0,0,0,2,1.1,2,stone,.72);
          prism(poly(6,1.64),1.1,3.4,0x38614b,.71);
          prism(poly(6,1.41),3.28,3.35,0x527455,0);
        });
      }
    }
    box(0,3.65,-33,90,7.46,6.3,cinnabar,.96);
    box(0,11.06,-33,90,1.16,7.25,tea);
    box(0,3.65,18,9,.21,22,stone);
    at(0,0,35,0,()=>{
      portal(12,5.64,13,4.05,red);
      at(0,13.97,0,0,()=>pavilion(10.24,4.74,.87,7.21));
    });
  }
  function lantern(x,y,z,size=1) {
    at(x,y,z,0,()=>{
      prism(poly(6,.17*size),0,4.3*size,wood);
      lamp=.74;
      prism(poly(10,.89*size),.92*size,.63*size,0xe43623,1.19);
      prism(poly(10,1.06*size),1.55*size,.89*size,0xeb4821);
      prism(poly(10,1.06*size),2.44*size,.46*size,0xbb301e,.86);
      lamp=0;
      prism(poly(6,size*.91),.68*size,.44*size,yellow);
      prism(poly(6,size*.92),2.81*size,.27*size,brass);
    });
  }
  function village() {
    function house(w,d,h,bays,two=false){
      const H=two?2*h:h;
      box(0,0,0,w*2.08,1.51,d*2.15,grey);
      box(0,1.51,0,w*2,H,d*2,rnd()<.42?ivory:plaster);
      box(0,1.36,0,w*2.05,.85,d*2.02,wood);
      for(let j=0;j<(two?2:1);j++){
        const y=1.51+j*h;
        for(let i=0;i<bays;i++){
          const x=w*((i+.5)*2/bays-1),door=i===Math.floor(bays*.5)&&j===0;
          box(x,y+(door?0:h*.34),d,w/bays*1.28,h*(door?.83:.45),.52,wood);
          if(!door){
            windowBox(x,y+h*.38,d+.25,w/bays*1.11,h*.36,.22,ink);
            for(let k=-1;k<=1;k++)box(x+k*w/bays*.283,y+h*.38,d+.38,.172,h*.36,.21,wood);
            box(x,y+h*.573,d+.38,w/bays*1.17,.16,.21,wood);
          }
          if(door){
            lantern(x+w/bays*.88,y+h*.58,d+1.16,.85);
            box(x,y+.21,d+.29,.13,h*.77,.15,shadow);
            box(x,y+.06,d+.95,w/bays*1.38,.46,1.76,stone);
            for(const s of [-1,1])box(x+s*.39,y+h*.38,d+.29,.26,.39,.17,brass);
          }
        }
        for(const s of [-1,1]){
          box(w*s,y,0,1.05,h,d*.46,wood);
          windowBox(w*s,y+h*.43,0,1.08,h*.38,d*.43,shadow);
          box(w*s,y,d,.89,h,.9,wood);
        }
        box(0,y+h*.87,d,2*w+.76,h*.13,1.2,wood);
        if(two && !j) {
          box(0,y+h-.47,d+1.51,w*2.14,.8,3.9,wood);
          at(0,y+h,d+1.4,0,()=>railing(rect(w,1.72),0,2.27,false,4));
        }
      }
      roof(H+1.45,rect(w+2.18,d+2.63),rect(w*.93,0),d*.89,{plain:true,minor:true,kick:1.08,tile:ink,ridge:w*.93});
    }
    at(-28,0,-10,.18,()=>house(15,9.28,10.47,4,true));
    at(2,0,-18,-.14,()=>house(11,8.54,10,3));
    at(29,0,-6,-.48,()=>house(13,8.74,8.93,3,true));
    at(-20,0,17,-.03,()=>house(10,6.1,9.6,3));
    at(12,0,16,.19,()=>house(12,6.83,9.7,3));
    for(let i=0;i<21;i++)box(-24+2.14*i,0,31,2.04,1.21,6.38,i%2?wood:0x916142);
    for(let i=0;i<6;i++)box(-24+8.54*i,0,34,1.22,3.01,1.22,wood);
  }
  function temple(){
    box(0,0,0,80,4.2,61,grey,.95,stone);
    box(0,4.2,0,78,1,59,plaster);
    at(-4,5.2,-11,0,()=>pavilion(21,10.9,4.42,12.8,true));
    steps(-4,3.38,5.2,12,5,.88,1.64);
    for(const s of [-1,1]){
      at(s*32,5.2,14,0,()=>{
        box(0,0,0,15,2,16,stone,.94);
        hall(2,6.15,6.15,9.64,4,2,{open:true,simple:true});
        roof(11.64,rect(9.54,9.54),rect(0,0),8.7,{minor:true});
        spire(20.34,4.81);
        prism(poly(8,2.66),4.56,5.76,brass,.66);
      });
      at(s*17,5.2,22,0,()=>{
        prism(poly(8,2.86),0,1.7,stone,.8);
        box(0,1.7,0,1.48,6,1.48,cinnabar);
        box(0,7.7,0,4.11,4.14,4.11,yellow,.89);
        prism(rect(3,3),11.84,2.51,blue,0);
      });
      box(37*s,5.2,-7,2.5,5.16,41.32,red);
      box(37*s,10.36,-7,3.41,1.18,41.32,ink);
    }
    steps(0,29.7,0,20,6,.87,1.68);
    at(0,5.2,24,0,()=>{
      hall(0,10,3.46,10,4,3,{open:true,simple:true});
      roof(10,rect(14.23,6.97),rect(9,0),5.74,{minor:true,ridge:9});
      for(const s of [-1,1])lantern(s*8,5,4);
    });
  }
  const shapes={capital,tower,pagoda,village,gate,bridge,temple};
  if(!Object.hasOwn(shapes,type)) throw new Error('Unknown architecture '+type);
  shapes[type]();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('carving',new THREE.Float32BufferAttribute(relief,3));
  geo.setAttribute('lamps',new THREE.Float32BufferAttribute(lamps,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function architecture(type, seed=1) {
  const unique=type==='village' || (typeof seed==='string' && ['yueyang','yongji','hangzhou','yangzhou'].includes(seed));
  const key=unique ? type+'-'+seed : type;
  if(!memo.has(key)) memo.set(key,build(type,seed));
  const group=new THREE.Group();
  const mesh=new THREE.Mesh(memo.get(key),paint);
  group.name=type;
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  return group;
}
