import * as T from 'three';
import geo from './geo.json';
import {architecture,dusk,windTime,roofSnow} from './architecture.js';
import paintURL from './docs/media/paint.webp';
import heightURL from './docs/media/height.png';
import shoreURL from './docs/media/shore.png';

const W=3072,H=2688,O=640;
export const V=(x,y,z)=>new T.Vector3(x,y,z);
let value=731;
export const rand=()=> (value=Math.imul(value,1664525)+1013904223>>>0)/4294967296;
const pick=a=>a[Math.floor(rand()*a.length)];
export function paper(w,h) {
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    return el.getContext('2d',{willReadFrequently:true});
}
export function fill(ctx,co,x,z,w,d,angle,alpha) {
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,co);g.addColorStop(.45,co+'bd');g.addColorStop(1,co+'00');
    ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(w,d);
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

const vs=`
varying vec3 world,hillNormal;
varying float depth;
void main(){
  world=position;hillNormal=normal;
  vec4 p=modelViewMatrix*vec4(position,1.);
  depth=-p.z;
  gl_Position=projectionMatrix*p;
}`;
const fs=`
uniform sampler2D painted,shores,detail;
uniform float clock,night,fogMin,fogMax;
uniform vec3 mist;
uniform vec4 cycle;
varying vec3 world,hillNormal;
varying float depth;
float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
    vec2 f=fract(p),q=f*f*(3.-2.*f),i=floor(p);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),q.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),q.x),q.y);
}
void main(){
    vec2 p=world.xz;
    vec2 uv=(p+640.5)/vec2(3072.,2688.);
    float d=texture2D(shores,uv).r;
    vec3 col=texture2D(painted,uv).rgb;
    vec3 dt=texture2D(detail,uv).rgb;
    float water=smoothstep(.45,.58,d);
    float t=clock;
    float foam=0.;
    if(d>.42){
       vec2 st=p*vec2(.095,.49);
       float n=noise(vec2(st.x*.57+t*.24,st.y+.47*sin(st.x+t*.65)-t*.71));
       float v=noise(st*vec2(1.56,1.23)+vec2(-t*.43,t*.65)+n*.85);
       float glint=smoothstep(.77,.94,n*.54+v*.56);
       float stripe=.5+.5*sin(p.y*1.83+sin(p.x*.29+t*.54)+8.*v+t*1.5);
       col+=water*((n+v-1.)*.16+.084*stripe-.017);
       vec3 tint=cycle.x*vec3(.96,1.06,.99)+cycle.y*vec3(.95,1.01,1.01)+cycle.z*vec3(.92,.91,1.02)+cycle.w*vec3(.91,.96,1.16);
       col*=tint;
       float ice=cycle.w*smoothstep(.25,.88,1.-p.y/1420.+.2*n)*(1.-smoothstep(.50,.85,d));
       col=mix(col,vec3(.83,.95,1.),ice*.68);
       foam=water*(glint*(.21+.54*stripe)+.45*smoothstep(.96,1.,cos(32.*d+t*2.3+n))*smoothstep(.97,.67,d));
    }else{
       vec3 N=normalize(hillNormal);
       float h=world.y, basalt=smoothstep(12.,66.,h);
       float sun=dot(N,vec3(.74,.58,.32));
       float cut=1.-max(0.,N.y);
       float ridge=noise(p*vec2(1.27,.81)+h*.075);
       float streaks=noise(vec2(dot(p,vec2(.72,.43)),h*.089)+ridge*.59);
       float cloud=noise(p*.037+h*.0038)*.65+streaks*.35;
       float fibrous=smoothstep(.17,.87,cut)*smoothstep(.25,.66,streaks)*smoothstep(.04,.58,ridge);
       col+=vec3(.073,.069,.048)*(sun-.62)*basalt;
       col+=(ridge-.48)*(.049+basalt*.085);
       col*=1.-fibrous*.15;
       // Exposed rock, arid paths and upper snow fields hold less pigment.
       float fertile=smoothstep(-.105,.071,col.g-col.r+.068)*smoothstep(.2,.57,N.y);
       float green=clamp(fertile*.62+(.26+.3*cloud)*(1.-basalt*.37),0.,1.);
       float luma=dot(col,vec3(.27,.61,.12));
       vec3 spring=col*vec3(.95,1.055,1.064)+vec3(.055,.024,.048)*(.4+.6*green);
       spring=mix(spring,vec3(1.18,.86,.85)*luma,.36*smoothstep(.63,.86,cloud)*fertile);
       vec3 summer=col*mix(vec3(.98,1.01,.95),vec3(.82,.97,.93),green);
       vec3 ochre=vec3(1.22,.96,.61)*luma;
       vec3 russet=vec3(1.41,.75,.40)*luma;
       vec3 autumn=mix(col*vec3(1.11,.95,.92),mix(ochre,russet,smoothstep(.39,.73,cloud)),
                        min(.9,.44*(1.-basalt)+green*.58));
       float crisp=smoothstep(.21,.85,.64*N.y+.32*cloud+.42*smoothstep(28.,110.,h)+.18-.28*smoothstep(745.,1670.,p.y));
       vec3 iceShade=mix(vec3(.37,.53,.65),vec3(1.,.985,.956),smoothstep(-.64,1.0,sun));
       vec3 winter=mix(vec3(.28,.43,.44)*(.41+1.31*luma),iceShade*(.65+.52*luma),.2+.80*crisp);
       col=spring*cycle.x+summer*cycle.y+autumn*cycle.z+winter*cycle.w;
       // Terraced contour lines and wind-ruffled ridges appear at close range.
       float local=(1.-smoothstep(370.,910.,depth))*(1.-.83*cycle.w);
       vec2 field=mat2(.961,-.275,.275,.961)*p+3.21*noise(p*.026);
       float terrace=smoothstep(.38,.68,noise(p*.018))+smoothstep(.53,.83,cloud)*.22;
       float arable=local*(1.-smoothstep(9.,22.,h))*(1.-smoothstep(.08,.23,cut))*terrace;
       vec2 furrow=abs(fract(field/vec2(15.,7.5))-.5);
       float path=smoothstep(.431,.499,max(furrow.x,furrow.y));
       float grain=noise(vec2(field.x*1.06,field.y*.35));
       col*=1.+local*.077*(grain-.5);
       col=mix(col,col*vec3(.965,1.018,.876)+vec3(.11,.074,.026)*path,arable*.92);
    }
    col*=mix(dt,vec3(1.),.12);
    col=mix(col,col*vec3(.38,.54,.73)+vec3(-.025,-.019,.047)+water*vec3(-.014,.025,.047),night);
    col+=vec3(1.,.87,.53)*foam*(1.-.4*night);
    float fog=smoothstep(fogMin,fogMax,depth);
    float b=min(min(p.x+640.,2431.-p.x),min(p.y+640.,2047.-p.y));
    fog=max(fog,1.-smoothstep(1.,248.,b));
    col=mix(col,mist,fog);
    gl_FragColor=vec4(col,1.);
}`.replace('smoothstep(.97,.67,d)','(1.-smoothstep(.67,.97,d))');

export async function makeWorld(scene) {
    const get=new T.TextureLoader();
    const [painted,heights,shores]=await Promise.all([paintURL,heightURL,shoreURL].map(p=>get.loadAsync(p)));
    const tx=paper(W/2,H/2);tx.drawImage(heights.image,0,0);
    const bytes=tx.getImageData(0,0,W/2,H/2).data;
    function height(x,z){
        const i=Math.floor((x+O)*.5),j=Math.floor((z+O)*.5);
        return (bytes[(j*W/2+i)*4]||0)-12;
    }
    const ground=(x,z)=>{
        const u=(x+O)%4*.25,v=(z+O)%4*.25;
        const a=x-4*u,b=z-4*v;
        const A=Math.max(0,height(a,b)),B=Math.max(0,height(a+4,b)),C=Math.max(0,height(a,b+4)),D=Math.max(0,height(a+4,b+4));
        return u+v<1 ? A+(B-A)*u+(C-A)*v : D+(B-D)*(1-v)+(C-D)*(1-u);
    };
    const ctx=paper(W,H);
    ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.translate(O,O);
    const detail=new T.CanvasTexture(ctx.canvas);
    painted.anisotropy=4;
    detail.flipY=painted.flipY=shores.flipY=false;
    const cycle={value:new T.Vector4(0,1,0,0)};
    const uniforms={cycle,clock:{value:0},night:{value:0},painted:{value:painted},shores:{value:shores},detail:{value:detail},
        mist:{value:V(1,.95,.8)},fogMin:{value:0},fogMax:{value:2000}};
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs});
    for(let x=-640;x<2432;x+=384)for(let z=-640;z<2048;z+=384){
        const g=new T.PlaneGeometry(384,384,96,96);
        const pos=g.getAttribute('position'),norm=g.getAttribute('normal');
        for(let i=0;i<pos.count;i++){
            const a=x+192+pos.getX(i),b=z+192-pos.getY(i);
            pos.setXYZ(i,a,Math.max(0,height(a,b)),b);
            const xg=height(a-4,b)-height(a+4,b),zg=height(a,b-4)-height(a,b+4);
            const q=1/Math.hypot(xg,zg,8);
            norm.setXYZ(i,xg*q,8*q,zg*q);
        }
        g.deleteAttribute('uv');
        scene.add(new T.Mesh(g,mat));
    }
    const hemi=new T.HemisphereLight(0xfff8e5,0xe8c7a3,1.78);
    const sun=new T.DirectionalLight(0xffebbc,2.15);
    sun.position.set(-740,1050,270);
    scene.add(hemi,sun);
    const sites={},targets=[],settlements=[];
    function landmark(id,x,z,type,s,a,floor=ground(x,z),seed=id) {
        const obj=architecture(type,seed);
        obj.rotation.y=a;obj.position.set(x,floor-.2,z);obj.scale.setScalar(s);
        scene.add(obj);
        const size=new T.Box3().setFromObject(obj).getSize(new T.Vector3());
        const d=type==='bridge'?13:type==='gate'?24:type==='tower'?37:45;
        if(type!=='bridge'){
            settlements.push({x,z,r:Math.max(15,Math.min(61,.42*Math.max(size.x,size.z)))});
            fill(ctx,'#333c27',x+13*s,z+6*s,84*s,(d+20)*s,-a,.55);
            fill(ctx,'#4c311f',x+6*s,z+2*s,58*s,d*s,-a,.61);
        }
        if(id){
            sites[id]={x,z,y:floor,s,obj,size};
            obj.traverse(m=>{if(m.isMesh){m.userData.id=id;targets.push(m)}});
        }
        return obj;
    }
    for (const [id,p] of Object.entries(geo.sites))landmark(id,...p);
    // Bridges cross the narrow channels at their natural banks.
    for(const [x,z,s,a] of [[489,1014,.46,.52],[664,972,.47,.36],[1586,958,.43,.12],[1450,741,.39,.85],[1031,563,.51,.28],[1048,909,.38,1.48],[931,1384,.46,-.21],[625,680,.41,1.12],[921,713,.36,1.57],[1153,1198,.52,.07]]){
        landmark(null,x,z,'bridge',s,a,2,1);
    }
    let i=0;
    for(const [x,z,s,a,kind='village'] of [[717,659,.55,-.21],[853,622,.35,.34],[846,715,.46,-.33],[1056,731,.41,.38],[990,530,.41,-.1],[590,606,.45,.3],[366,348,.73,-.15],[566,1020,.51,-.38],[714,1048,.52,.49],[779,1014,.3,.21],[1027,1081,.46,.27],[1242,968,.48,-.35],[1240,1111,.51,-.1],[1497,803,.52,.31],[1605,890,.48,-.27],[1437,929,.36,-.39],[1285,705,.48,.38],[1262,327,.8,.2,'gate'],[1223,677,.41,.36,'temple'],[1392,902,.4,.55],[595,1183,.45,.29],[1144,1207,.34,-.24],[899,1420,.33,.56],[1223,1479,.28,.52,'pagoda'],[1540,1045,.4,.43],[1522,969,.31,.51,'temple']]){
        if(height(x,z)>3&&height(x,z)<22)landmark(null,x,z,kind,s,a,ground(x,z)-.4,1+(i++%4));
    }
    addWoods(scene,ground,ctx,sites,cycle,uniforms.clock);
    const fog=scene.fog=new T.Fog(0xfaf1d8,1040,2300);
    const dawn=new T.Color(0xf9f1da),stars=new T.Color(0x284657);
    const sunlight=new T.Color(0xffefcf),moonlight=new T.Color(0xb1d7ff);
    const day=new T.Color(0xfff9e8),night=new T.Color(0x779bd4);
    function adjust(t,dark,dist,elev,season=1){
        const u=(season%4+4)%4,k=Math.floor(u),f=u-k,m=f*f*(3-2*f);
        cycle.value.set(0,0,0,0).setComponent(k,1-m).setComponent((k+1)%4,m);
        roofSnow.value=cycle.value.w;
        fog.near=dist*.86+37;fog.far=dist*1.37+201;
        fog.color.copy(dawn).lerp(stars,dark);
        scene.background=fog.color;
        const tint=fog.color.clone().convertLinearToSRGB();
        uniforms.mist.value.set(tint.r,tint.g,tint.b);
        dusk.value=dark;windTime.value=t;uniforms.clock.value=t;uniforms.night.value=dark;
        uniforms.fogMin.value=fog.near;uniforms.fogMax.value=fog.far;
        hemi.color.copy(day).lerp(night,dark);
        hemi.intensity=1.86-dark*.63;
        sun.color.copy(sunlight).lerp(moonlight,dark);
        sun.intensity=2.04-dark*.83;
    }
    return {sites,ground,adjust,targets,settlements};
}

// Miniature groves. Every tree has its own trunk, boughs and faceted leaf clusters.
function addWoods(scene,ground,ctx,sites,cycle,clock){
    const matrix=new T.Matrix4(),quat=new T.Quaternion();
    const canopy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    canopy.onBeforeCompile=shader=>{
        shader.uniforms.seasons=cycle;
        shader.uniforms.windClock=clock;
        shader.vertexShader='attribute vec3 family; uniform vec4 seasons; uniform float windClock;\n'+
          shader.vertexShader.replace('#include <color_vertex>',`
          #include <color_vertex>
          if(family.x>0.){
            float pine=family.x-1.;
            vec2 bed=instanceMatrix[3].xz;
            float grove=.5+.5*sin(dot(bed,vec2(.432,.783))+family.z*13.);
            float bud=family.z;
            vec3 foliage=mix(vec3(.078,.206,.046),vec3(.245,.369,.079),grove);
            vec3 blossom=mix(vec3(.72,.105,.11),vec3(.99,.61,.57),grove);
            vec3 peach=mix(foliage*vec3(1.35,1.21,1.65),blossom,step(.525,bud));
            vec3 deep=mix(vec3(.028,.156,.062),vec3(.11,.274,.052),grove);
            vec3 dry=mix(vec3(.57,.052,.017),vec3(.95,.483,.027),grove);
            vec3 bronze=mix(dry,vec3(.22,.29,.071),1.-step(.23,bud));
            vec3 fir=mix(vec3(.016,.096,.068),vec3(.034,.22,.109),grove);
            vec3 pigment=mix(peach*seasons.x+deep*seasons.y+bronze*seasons.z+vec3(.104,.12,.09)*seasons.w,
                             fir*(1.+seasons.x*.4-seasons.w*.37),pine*.9);
            float snow=seasons.w*smoothstep(-.25,.43,normal.y+.23*grove-.083);
            pigment=mix(pigment,vec3(.59,.714,.85),snow);
            vColor.rgb=pigment*family.y*instanceColor.r;
          }
        `).replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float wind=sin(windClock*1.8+dot(instanceMatrix[3].xz,vec2(.041,.064)));
          transformed.x+=.032*wind*pow(max(position.y,0.),2.);
        `);
    };
    function tree(type,near=false){
        const p=[],c=[],tag=[],hue=new T.Color();
        let leaf=0;
        function triangle(a,b,d,col,brightness){
            p.push(...a,...b,...d);
            hue.set(col).multiplyScalar(brightness);
            for(let t=0;t<3;t++){
                c.push(hue.r,hue.g,hue.b);
                tag.push(leaf,brightness,[0,.1,.22,.38,.58,.99,.64,.44][type]);
            }
        }
        function branch(x,y,z,tx,ty,tz,r){
            let a=[x+r,y,z],b=[tx+r*.53,ty,tz];
            for(let i=1;i<=4;i++){
                const v=i*Math.PI*.5,dx=Math.cos(v)*r,dz=Math.sin(v)*r;
                const l=[x+dx,y,z+dz],m=[tx+dx*.53,ty,tz+dz*.53];
                triangle(a,b,l,0x573824,.8);triangle(b,m,l,0x4f3828,.8);a=l;b=m;
            }
        }
        const pine=type<2;
        const tone=[0x17554a,0x31664a,0x819640,0xd67539,0xc7452a,0xf5918b,0xebae32,0x419066][type];
        const n=pine?5:4;
        let seed=type*71+399;
        const jitter=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
        function crown(i,x,y,z,radius){
            leaf=0;
            for(let j=0;j<3;j++){
                const a=2*Math.PI*j/3+i*1.26;
                const dx=Math.cos(a)*radius,dz=Math.sin(a)*radius;
                const yk=y+.035+jitter()*.066;
                branch(x,y-.044,z,x+dx*.68,yk,z+dz*.68,.014);
                branch(x+dx*.68,yk-.02,z+dz*.68,x+dx*.88-.15*dz,yk+.05,z+dz*.88+.15*dx,.007);
            }
            leaf=pine?2:1;
            for(let j=0;j<47;j++){
                const a=2.39996*j+i*1.306,br=jitter(),arm=Math.sqrt((j+.4)/47);
                const ux=Math.cos(a),uz=Math.sin(a),tip=radius*(.33+.79*arm)*(.77+.32*jitter());
                const spread=radius*(pine?.11:.16)*(.72+.8*jitter());
                const X=x+tip*ux,Z=z+tip*uz;
                const Y=y+.19-.18*arm*arm+.105*br+.03*Math.sin(a*6.0);
                const A=[X-.54*radius*ux,Y-.058,Z-.54*radius*uz];
                const B=[X-.19*radius*ux+spread*uz,Y+.015,Z-.19*radius*uz-spread*ux];
                const C=[X+radius*ux*.168,Y-.019+br*.058,Z+radius*uz*.168];
                const D=[X-.18*radius*ux-spread*uz,Y+.012,Z-.18*radius*uz+spread*ux];
                const value=.75+.52*br+.137*(1.-arm);
                triangle(A,C,B,tone,value);
                triangle(C,A,D,tone,value*1.16);
            }
        }
        branch(0,-.21,0,.013,.95,0,pine?.046:.054);
        for(let i=0;i<n;i++){
            const angle=i*2.39+type;
            const u=i===n-1?0:(pine?.10:.23),x=Math.cos(angle)*u,z=Math.sin(angle)*u;
            const y=.47+i*(pine?.14:.144);
            leaf=0;
            if(!pine&&i<3)branch(0,y-.32,0,x,y,z,.035);
            leaf=pine?2:1;
            const r=pine?.32-.033*i:.264+rand()*.094;
            if(near)crown(i,x,y,z,r);
            let a,b;
            const top=[x+.04,y+(pine?.23:.19),z],bottom=[x,y-.08,z];
            for(let j=0;j<=8;j++){
                const f=(j%8)*Math.PI/4,span=near?r*.74:r,dx=Math.cos(f)*span,dz=Math.sin(f)*span;
                const v=(j%2?.82:1.11)+.085*Math.sin(f*3+i);
                const lift=.035*Math.cos(i*5+f*2);
                const w=[x+dx*v,y+lift+(j%2?.026:-.039),z+dz*v],m=[x+dx*.76,y+.116+lift,z+dz*.76];
                if(j){
                    triangle(a,w,bottom,tone,.54);
                    triangle(a,b,w,tone,.73+rand()*.29);
                    triangle(b,m,w,tone,1+rand()*.27);
                    triangle(b,top,m,tone,1.28+rand()*.26);
                }a=w;b=m;
            }
        }
        const g=new T.BufferGeometry();
        g.setAttribute('family',new T.Float32BufferAttribute(tag,3));g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
    }
    const clusters=Array.from({length:8},()=>[]);
    const centers=Object.values(sites);
    function put(x,z,k,s,city=false){
        if(x< -212||x>1863||z<0||z>1673)return;
        const y=ground(x,z);
        if(y<3||y>138||Math.abs(ground(x+3,z+2)-y)>s*.32)return;
        if(!city&&centers.some(pt=>{
            const dx=x-pt.x,dz=z-pt.z;
            if(Math.abs(dx)<pt.s*53&&Math.abs(dz)<pt.s*42)return true;
            if(Math.abs(dx)>pt.s*85||Math.abs(dz)>pt.s*95)return false;
            const a=pt.obj.rotation.y;
            return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<pt.s*19&&dz*Math.cos(a)+dx*Math.sin(a)>0;
        }))return;
        clusters[k].push([x,y,z,s]);
        fill(ctx,'#102f28',x+s*.24,z+s*.12,s*.92,s*.52,.41,.68);
    }
    for(let j=0;j<1280;j++){
        const x=rand()*1936-120,z=rand()*1490+78,y=ground(x,z);
        if(y<1||y>133||(x<465&&z<556&&rand()<.8))continue;
        const type=y>31?pick([0,0,0,1,1,2,3,0,6]):pick([0,1,1,2,2,3,4,7,7,6,1,0,0,0,1]);
        let s=rand()*10+7;
        for(let i=0;i<6;i++)put(x+(rand()-.5)*49,z+(rand()-.5)*26,rand()<.75?type:pick([0,1,2]),s*(.66+rand()*.5));
    }
    for(const [id,pt] of Object.entries(sites)){
        for(let j=0;j<28;j++){
            let a=rand()*6.28;
            const scale=pt.s*(.91+rand()*.41);
            const x=pt.x+Math.cos(a)*64*scale,z=pt.z+Math.sin(a)*49*scale;
            // Open a sightline along each hall's central causeway.
            const dx=x-pt.x,dz=z-pt.z,sin=Math.sin(pt.obj.rotation.y),cos=Math.cos(pt.obj.rotation.y);
            if(Math.abs(dx*cos-dz*sin)<20*pt.s&&dz*cos+dx*sin>0)continue;
            let k=pick(['chengdu','changan','hangzhou','guilin'].includes(id)?[0,1,2,5,5,5,5,7]:[0,0,1,3,4,6,7,0]);
            put(x,z,k,(13+rand()*18)*Math.sqrt(pt.s),true);
        }
    }
    clusters.forEach((points,type)=>{
        const mesh=tree(type),fine=tree(type,true),districts=new Map();
        // Local batches let a close camera cull whole valleys.
        points.forEach(row=>{
            const key=Math.floor(row[0]/390)+10*Math.floor(row[2]/377);
            if(!districts.has(key))districts.set(key,[]);
            districts.get(key).push(row);
        });
        for(const rows of districts.values()){
            const instances=new T.InstancedMesh(mesh,canopy,rows.length);
            rows.forEach(([x,y,z,s],i)=>{
                quat.setFromAxisAngle(V(0,1,0),rand()*6.28);
                matrix.compose(V(x,y-1,z),quat,V(s,s*(.74+rand()*.34),s));
                instances.setMatrixAt(i,matrix);
                instances.setColorAt(i,new T.Color().setScalar(.64+rand()*.48));
            });
            const near=new T.InstancedMesh(fine,canopy,rows.length);
            near.instanceMatrix=instances.instanceMatrix;
            near.instanceColor=instances.instanceColor;
            instances.computeBoundingSphere();
            const lod=new T.LOD();
            lod.position.copy(instances.boundingSphere.center);
            instances.position.copy(lod.position).negate();
            near.position.copy(instances.position);
            lod.addLevel(near,0).addLevel(instances,505,.08);
            scene.add(lod);
        }
    });
}
