import {almanac} from './almanac.js';
import * as T from 'three';
import {peak,silhouettes,boulder} from './alpine.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {dusk,windTime} from './architecture.js';

export const {sin,cos,PI,abs,exp,pow}=Math,tau=PI*2;
export const pt=(...xyz)=>new T.Vector3(...xyz),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const fade=(x,a,b)=>{let f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
export const cycle=(x,len=1)=>((x%len)+len)%len;
const hex=n=>new T.Color(n);
const shared=new Set(),materials=new Map();
const stash=g=>{shared.add(g);return g};
const primitive={cube:stash(new T.BoxGeometry()),sphere:stash(new T.SphereGeometry(1,16,10)),ell:stash(new T.IcosahedronGeometry(1,1)),ring:stash(new T.RingGeometry(.945,1,60)),stem:stash(new T.CylinderGeometry(.8,1,1,8)),card:stash(new T.PlaneGeometry()),rock:stash(boulder())};
const up=pt(0,1,0);
function ink(color,basic=false){
    if(color?.isMaterial)return color;
    let k=color+'-'+basic;
    if(!materials.has(k))materials.set(k,stash(basic?new T.MeshBasicMaterial({color,side:T.DoubleSide}):new T.MeshLambertMaterial({color,side:T.DoubleSide})));
    return materials.get(k);
}
export function put(parent,object,x=0,y=0,z=0,s=1,angle=0){
    object.position.set(x,y,z);object.scale.setScalar(s);object.rotation.y=angle;
    parent.add(object);return object;
}
export const group=(...a)=>put(a[0],new T.Group(),...a.slice(1));
export function mesh(parent,g,c,x=0,y=0,z=0,w=1,h=w,d=w,basic=false){
    const m=put(parent,new T.Mesh(typeof g==='string'?primitive[g]:g,ink(c,basic)),x,y,z);
    m.scale.set(w,h,d);return m;
}
export const ball=(par,...a)=>mesh(par,'sphere',...a);
export const box=(par,...a)=>mesh(par,'cube',...a);
export function line(par,a,b,w,c){
    const p=pt(...a),q=pt(...b),d=q.clone().sub(p),o=p.lerp(q,.5);
    const m=mesh(par,'stem',c,...o.toArray(),w,d.length(),w);
    m.quaternion.setFromUnitVectors(up,d.normalize());return m;
}
export function curve(par,coords,w,c){
    const path=new T.CatmullRomCurve3(coords.map(p=>pt(...p)));
    return mesh(par,new T.TubeGeometry(path,Math.max(6,coords.length*4),w,6,false),c);
}
const batchMaterial=stash(new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
const sample=stash(new T.IcosahedronGeometry(1,0)).attributes.position.array;
const col=new T.Color(),v=pt(),n=pt();
export function brush(parent){
    const verts=[],colors=[];
    function tri(a,b,d,c,shade=1){
        verts.push(...a,...b,...d);
        col.set(c).multiplyScalar(shade);
        for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
    }
    function dot(x,y,z,w,h,d,c,angle=0,jitter=.08){
        let cc=cos(angle),ss=sin(angle);
        for(let j=0;j<sample.length;j+=3){
            const dx=sample[j]*w,dy=sample[j+1]*h,dz=sample[j+2]*d;
            verts.push(x+dx*cc-dy*ss,y+dy*cc+dx*ss,z+dz);
            if(j%9===0)col.set(c).multiplyScalar(1+jitter*sin(x*73+j*11+z*52));
            colors.push(col.r,col.g,col.b);
        }
    }
    function log(a,b,w,t,c,count=5){
        let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],last,end;
        v.set(dx,dy,dz).normalize();n.set(0,0,1);if(abs(v.z)>.91)n.set(1,0,0);
        n.cross(v).normalize();const m=v.clone().cross(n);
        for(let i=0;i<=count;i++){
            const q=tau*i/count,L=n.clone().multiplyScalar(cos(q)).addScaledVector(m,sin(q));
            let A=[a[0]+L.x*w,a[1]+L.y*w,a[2]+L.z*w],B=[b[0]+L.x*t,b[1]+L.y*t,b[2]+L.z*t];
            if(last){tri(last,A,B,c);tri(last,B,end,c)}
            last=A;end=B;
        }
    }
    function finish(material=batchMaterial){
        let g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.computeVertexNormals();return mesh(parent,g,material);
    }
    return {tri,dot,log,finish};
}
const glowTex=(()=>{
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [r,a] of [[0,1],[.075,.95],[.21,.53],[.43,.21],[.7,.075],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return stash(new T.CanvasTexture(c));
})();
export function glow(par,x,y,z,size,c=0xffb14e,intensity=.82){
    const g=new T.SpriteMaterial({color:c,opacity:intensity,map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
    return put(par,new T.Sprite(g),x,y,z,size);
}
// Sky pigments, horizon, water, vegetation, sun and distant peaks.
const tones={
    peach:[0x83baca,0xffe2ad,0x43948e,0x87a650,0xffae51,0x527b79],
    green:[0x559dbb,0xfff1ce,0x23858a,0x639550,0xffdc8a,0x397377],
    gold:[0x5386ad,0xfbe3a8,0x448589,0xad923b,0xffcd79,0x636f62],
    dawn:[0x788acf,0xffc389,0x5f959e,0x7d9959,0xff6f32,0x524e70],
    sunset:[0x795d8b,0xffb164,0x6e7d86,0x956533,0xffec89,0x583c55],
    rain:[0x607e8d,0xd2ddd9,0x477b7e,0x53764d,0xc7dcda,0x3d5e60],
    snow:[0x7794b4,0xe1ebec,0x588698,0xc7d8df,0xfff7d9,0x476075],
    sand:[0x668db1,0xffd69b,0x778386,0xc29558,0xff743d,0x955e50],
    night:[0x07132d,0x51728d,0x194362,0x2c5554,0xfff4c6,0x192d4c],
    violet:[0x160d38,0x7d7199,0x393967,0x534366,0xffedb5,0x30264b],
    storm:[0x172139,0x9092a4,0x2e465c,0x485858,0xffba81,0x2b3347],
    dusk:[0x2b3554,0xd3887b,0x4d5b72,0x584945,0xffd683,0x3a3449],
    frost:[0x244264,0x8cabc2,0x275470,0xb6c6d4,0xfff2cd,0x213e59]
};
const noise=`
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);}
`;
function canopy(env){
    const {scene,palette:P,seed,mode}=env;
    const u={sky:{value:hex(P[0])},rim:{value:hex(P[1])},star:{value:hex(P[4])},t:{value:0},moon:{value:env.night?1:0},veil:{value:env.cloudy?.87:0},orb:{value:pt(0,.12,-1)},phase:{value:mode.includes('弦')?.64:mode.includes('半月')?.34:0},galaxy:{value:mode.includes('星河')?1:0}};
    const sky=new T.Mesh(new T.SphereGeometry(345,44,25),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,uniforms:u,
        vertexShader:`varying vec3 dir;void main(){dir=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec3 dir;uniform vec3 sky,rim,star,orb;uniform float t,moon,veil,phase,galaxy;${noise}
        void main(){
            vec3 d=normalize(dir);float h=clamp(d.y,0.,1.);
            vec2 st=vec2(atan(d.x,-d.z),h*3.);
            vec3 col=mix(rim,sky,pow(smoothstep(-.045,.40,h),.48));
            float r=distance(d,normalize(orb));
            vec2 q=st*vec2(3.3,5.)+vec2(-t*.013,0.);
            float f=.52*noise(q)+.26*noise(q*2.12)+.145*noise(q*4.25)+.075*noise(q*9.);
            float milky=galaxy*exp(-6.*abs(st.x+st.y*1.53-.59))*(f+.23);
            if(moon>.15){
                vec2 a=st*vec2(126.,42.);vec2 cell=floor(a);
                float l=length(fract(a)-.5);
                float twinkle=.76+.24*cos(t*1.7+87.*hash(cell+10.));
                col+=moon*(.68+milky*3.)*smoothstep(.034,.167,h)*step(.936-milky*.39,hash(cell))*(1.-smoothstep(.01,.155,l))*twinkle;
                col+=milky*vec3(.23,.16,.31);
            }
            float radius=mix(.041,.045,moon);
            float face=(1.-smoothstep(radius-.001,radius+.0007,r));
            if(phase>0.)face*=smoothstep(.043,.045,distance(d,normalize(orb+vec3(-.045*phase*1.8,.015,0.))));
            col+=star*(.55-.29*moon)*exp(-16.*r)*(1.-veil);
            col+=star*(1.-veil)*.134*exp(-63.*abs(r-radius));
            vec2 lunar=(d.xy-normalize(orb).xy)/radius;
            float maria=.47*noise(lunar*4.3)+.33*noise(lunar*11.4)+.2*noise(lunar*25.6);
            float limb=1.-smoothstep(.59,1.,r/radius);
            vec3 disk=mix(star*(1.057+.34*limb),star*vec3(.997,1.04,1.34)*(.82+.345*maria+.055*limb),moon);
            col=mix(col,disk,face*(1.-veil));
            float feather=noise(q*vec2(8.4,23.)+3.7*noise(q*.37));
            float haze=smoothstep(.45-veil*.26,.83,f+.059*(feather-.5));
            vec3 streak=mix(rim,star,.47)+vec3(.049,.016,0.);
            col=mix(col,streak,.16*smoothstep(.53,.77,f*.68+feather*.32)*(1.-.68*moon));
            col=mix(col,mix(rim,vec3(.82,.8,.68),.18*(1.-moon)),haze*(.5+.32*veil)*(.93-.5*moon));
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
        }`
    }));
    sky.renderOrder=-100;scene.add(sky);
    const sign=mode.includes('日左')?-1:1;
    env.tick.push((t,f)=>{
        const a=sin(t*.17+seed);
        u.t.value=t+seed*24;
        u.orb.value.set(sign*(.115+.035*sin(seed)+.019*a),.056+(mode.includes('升')?.086*f:mode.includes('落')?.085*(1-f):.048+.007*a),-1);
    });
    return u;
}
function pool(env){
    const {palette:P}=env;
    const shader={...Reflector.ReflectorShader,uniforms:{...Reflector.ReflectorShader.uniforms,t:{value:0},rough:{value:env.mode.includes('浪')?1:.27},day:{value:env.night?0:1},orb:env.sky.orb,star:env.sky.star,veil:env.sky.veil},
        vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 p;
        void main(){vUv=textureMatrix*vec4(position,1.);p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform sampler2D tDiffuse; uniform vec3 color,orb,star;uniform float t,rough,day,veil;varying vec4 vUv;varying vec2 p;${noise}
        void main(){
            vec2 a=p*vec2(.54,3.33);
            float w=noise(a+vec2(t*.37,t*.72));
            float h=noise(a*.67+vec2(-t*.52,w*1.6));
            float n=noise(a*1.84+vec2(w,-t*.57));
            vec2 pos=vUv.xy/vUv.w;
            vec3 view=normalize(vec3(p.x,0.,-p.y)-cameraPosition);
            float horizon=pow(1.-abs(view.y),3.);
            float needle=noise(a*vec2(2.71,3.6)+vec2(t*.49,t*1.12)+3.16*h);
            float curl=noise(a*vec2(1.54,.89)+vec2(-.76*t,w*2.1));
            float current=.6*h+.27*needle+.13*curl;
            vec2 warp=vec2((w-.5)*.009,(h-.5)*.032+(n-.5)*.016)*(.55+rough);
            warp+=vec2(needle-.5,curl-.5)*vec2(.005,.014)*(.27+rough);
            vec3 echo=texture2D(tDiffuse,clamp(pos+warp,.002,.998)).rgb;
            float streak=smoothstep(.71,.92,.39*w+.43*h+.23*n);
            vec3 tint=mix(color*(.55+.29*w+.41*h+.13*needle),echo,.24+.16*current+.32*horizon);
            float lane=1.-smoothstep(.024,.154,length(normalize(view.xz)-normalize(orb.xz)));
            float light=(.31+.69*day)*(1.-veil)*(.068+.92*lane);
            float glitter=smoothstep(.694,.827,.39*w+.27*needle+.34*curl);
            tint+=star*light*(.04+.91*glitter);
            tint+=vec3(.081,.089,.075)*day*smoothstep(.81,.97,needle)*smoothstep(.51,.97,h);
            tint+=vec3(.86,.84,.63)*streak*(.08+.18*day);
            tint+=.18*pow(max(echo,vec3(0.)),vec3(2.));
            ${env.kind==='falls'?`
            float dist=length((p-vec2(-2.,3.))*vec2(.76,1.))+.54*h+.54*n;
            float ripple=pow(.5+.5*sin(dist*7.-t*8.1),4.);
            float impact=1.-smoothstep(1.1,3.6,dist);
            tint=mix(tint,vec3(.94,.99,1.),(impact*impact*.79+.29*ripple*(1.-smoothstep(1.3,6.6,dist)))*(.43+.66*day));
            `:''}
            gl_FragColor=vec4(tint,1.);
            #include <colorspace_fragment>
        }`};
    const water=new Reflector(new T.PlaneGeometry(530,530),{clipBias:.001,color:P[2],textureWidth:896,textureHeight:544,multisample:0,shader});
    Object.assign(water.material.uniforms,{orb:env.sky.orb,star:env.sky.star,veil:env.sky.veil});
    water.rotation.x=-PI/2;env.scene.add(water);env.water=water;
    env.tick.push(t=>water.material.uniforms.t.value=t);
}
const mountainMat=stash(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
function ranges(env){silhouettes(env,mountainMat)}
export function mound(env,x,z,w,d,h,c,slope=1,top=0){
    return peak(env,earth(),x,z,w,d,h,c,slope,top);
}
export function ring(env,x,z,r=1,s=0){
    const mat=new T.MeshBasicMaterial({color:0xfff4c2,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false});
    const a=mesh(env.scene,'ring',mat,x,.041,z,r);a.rotation.x=-PI/2;
    env.tick.push(t=>{const p=cycle(s+t*.39);mat.opacity=(1-p)*.42;a.scale.setScalar(r*(.08+p))});return a;
}
export function shade(env,x,z,w,d=w*.8,y=.24){
    const m=new T.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.79,color:0x151e19,depthWrite:false});
    let a=mesh(env.scene,'card',m,x,y,z,w*3.4,d*3.4,1);a.rotation.x=-PI/2;return a;
}
// Fine, fixed pigments in model space keep the ground from swimming as the camera moves.
const earthPalette=new Map();
function earth(path=false,white=false){
    const key=String(path)+white;
    if(earthPalette.has(key))return earthPalette.get(key);
    const material=batchMaterial.clone();material.flatShading=false;
    material.customProgramCacheKey=()=>key;
    material.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 groundPos;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n groundPos=position;');
        s.fragmentShader='varying vec3 groundPos;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 uv=groundPos.xz+groundPos.y*vec2(.14,.24);
            float pigment=noise(uv*.35)*.45+noise(uv*1.1)*.21+noise(uv*4.3)*.16+.18*noise(uv*17.);
            float streak=noise(uv*vec2(9.,1.7)+pigment);
            diffuseColor.rgb*=.49+pigment*.89+.14*streak;
            float grit=noise(uv*29.+vec2(.41,.16)*groundPos.y);
            vec2 scarp=groundPos.xz*vec2(.47,.28)+groundPos.y*.087;
            float ink=noise(8.*scarp+pigment*.48)*.52+.24*noise(31.*scarp)+.24*noise(4.2*scarp);
            float relief=smoothstep(.24,2.7,groundPos.y);
            float rill=smoothstep(.25,.72,ink)*.92+.08*grit;
            float strat=noise(vec2(scarp.x,groundPos.y*1.2+scarp.y)+.4*rill);
            diffuseColor.rgb*=mix(.88+.22*grit,.59+.65*rill+.21*strat,relief);
            diffuseColor.rgb+=vec3(.009,.015,.011)*smoothstep(.66,.82,grit);
            ${path?`
            float trail=abs(groundPos.x+sin(groundPos.z*.22)*1.89+1.2*(pigment-.5));
            diffuseColor.rgb=mix(diffuseColor.rgb,${white?'vec3(.82,.85,.79)':'vec3(.64,.45,.21)'}*(.69+.55*pigment),(1.-smoothstep(1.7,3.1,trail))*.69);
            `:''}
        `);
    };
    earthPalette.set(key,material);return stash(material);
}
export function landscape(seed,kind,light,mode){
    let i=seed*113+291;const rand=()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296);
    const scene=new T.Scene(),tick=[];
    const palette=tones[light],hour=almanac(seed).h,night=hour<5.85||hour>=18.45;
    const dry=kind==='desert'||kind==='pass';
    const snow=['frost','snow'].includes(light)||mode.includes('雪');
    const cloudy=['rain','storm'].includes(light);
    const env={scene,tick,rand,kind,palette,mode,seed,night,snow,cloudy,dry,light};
    scene.background=hex(palette[1]);
    scene.fog=new T.Fog(palette[1],night?32:36,cloudy?100:159);
    const skylight=new T.HemisphereLight(night?0xc0defe:0xfff1d9,night?0x6d7096:0xffe9b9,night?1.28:1.78);
    const sun=new T.DirectionalLight(night?0xd4edff:0xffe3b1,night?.92:1.95);
    sun.position.set(-22,37,17);
    scene.add(skylight,sun);env.sky=canopy(env);ranges(env);
    const water=['lake','stream','pond','port','gorge','falls','tide'].includes(kind);
    if(water)pool(env);
    const base=brush(scene);
    if(!water){
        const field=['village','field','pass'].includes(kind);
        const floor=hex(snow?0xcddbe5:palette[3]);
        for(let j=-38;j<27;j++)for(let k=-35;k<35;k++){
            const z=j*2,x=k*2;
            const Y=(x,z)=>.14+fade(Math.hypot(x,z),kind==='court'?23:11,43)*(.6+sin(x*.19+z*.08)*.4+sin(z*.23)*.5)*(dry?4:2);
            const a=[x,Y(x,z),z],b=[x+2,Y(x+2,z),z],c=[x+2,Y(x+2,z+2),z+2],d=[x,Y(x,z+2),z+2];
            const color=floor.clone().multiplyScalar(.92+rand()*.025+.038*cos(j*.87+k*.21));
            
            base.tri(a,b,c,color);base.tri(a,c,d,color,1.03);
        }
        base.finish(earth(kind==='village'||kind==='pass'||seed===3,snow)).userData.ground=true;
    }
    for(let k=0;k<12;k++){
        // Keep the rear ridge outside the camera path during a pullback.
        const a=tau*k/12+.16,r=(cos(a)<-.60?82:44)+rand()*12;
        const island=water&&(kind==='tide'||kind==='lake'),opening=1-.56*fade(cos(a),.78,1);
        mound(env,r*sin(a),-r*cos(a),13+rand()*16,11+rand()*8,opening*((island?2:5)+rand()*(dry?4:island?4:12)),dry?0xcd9556:snow?0xeaf5fc:palette[5],dry?1.8:1.34);
    }
    if(['stream','port','gorge','falls'].includes(kind))for(const sign of [-1,1]){
        mound(env,sign*29,-.5,18,43,2.1,snow?0xffffff:palette[3],1,.76);
    }
    return env;
}
export function discard(env){
    const seen=new Set();
    function dispose(m){
        if(!m||m.userData?.botanicAsset||shared.has(m)||seen.has(m))return;
        seen.add(m);m.dispose?.();
    }
    env.scene.traverse(o=>{
        if(o.userData.keep||o===env.water)return;
        if(o.isInstancedMesh)dispose(o);
        dispose(o.geometry);
        for(let m of Array.isArray(o.material)?o.material:[o.material])dispose(m);
    });
    if(env.water){env.water.geometry.dispose();env.water.dispose()}
}
