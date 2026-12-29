import * as T from 'three';
import geo from './geo.json';
import {createBoat, createCrane} from './voyage.js';
import {V,paper,rand,fill} from './atlas.js';
const {sin,cos,PI}=Math;
const tau=PI*2;
function alphaTexture(w,h,draw){
    let ctx=paper(w,h);
    draw(ctx);
    return new T.CanvasTexture(ctx.canvas);
}
function wakeTexture(){
    return alphaTexture(256,128,c=>{
        for(let i=0;i<160;i++){
            let x=rand()*244;
            const z=(1-x/256)*49;
            c.fillStyle='rgba(253,255,225,'+(rand()*.79*(x+56)/295)+')';
            c.fillRect(x,64+(rand()>.5?1:-1)*(z*(.76+rand()*.24)+rand()*7),rand()*23+3,1+rand()*2.6);
        }
        fill(c,'#142d22',179,64,71,24,0,.78);
    });
}
function convoy(scene,animators){
    const wakes=wakeTexture();
    function boat(id,offset,scale,speed,kind,seed,route=null){
        const path=new T.CatmullRomCurve3((route||geo.rivers[id]).map(([x,z])=>V(x,.48,z)));
        path.arcLengthDivisions=1000;
        const len=path.getLength();
        const boat=createBoat(kind,seed);
        const wake=new T.Mesh(new T.PlaneGeometry(87,22),new T.MeshBasicMaterial({map:wakes,transparent:true,depthWrite:false}));
        wake.rotation.x=-PI*.5;wake.position.set(-18,-.22,0);boat.add(wake);
        scene.add(boat);
        animators.push(t=>{
            const f=((t*speed/len+offset)%1+1)%1;
            const pos=path.getPointAt(f),dir=path.getTangentAt(f);
            boat.position.copy(pos);boat.rotation.y=Math.atan2(-dir.z,dir.x)+(speed<0?PI:0);
            boat.scale.setScalar(scale*Math.min(1,(1-f)*14,f*14));
            boat.userData.tick(t);wake.scale.y=1+.11*sin(t*2.3+seed);
        });
    }
    const river=geo.rivers.yangtze.slice(14);
    for(const [f,s,k,q] of [[.09,.7,'skiff',1],[.25,.68,'sail',1],[.388,.87,'sail',2],[.5,.76,'skiff',3],[.594,.9,'sail',3],[.69,.73,'sail',2],[.78,.84,'skiff',1],[.937,.95,'sail',1]])boat(null,f,s,7,k,q,river);
    const yellow=geo.rivers.yellow.slice(6);
    for(const [f,n] of [[.12,1],[.327,2],[.524,3],[.726,4],[.883,5]])boat(null,f,.72,6,n===3?'skiff':'sail',n,yellow);
    boat('gan',.54,.6,5,'skiff',1,geo.rivers.gan.slice(4));
    boat('dongting',.36,.64,4,'skiff',1);
    boat('taihu',.19,.61,3,'skiff',5);
    boat('qian',.53,.63,4,'skiff',1,geo.rivers.qian.slice(2));
    for(let i=0;i<6;i++)boat(null,.067+i*.165,i%2?1:1.38,8,'sail',i+4,[[1812,1213],[1775,971],[1790,730],[1645,542],[1711,450]]);
}
function birds(scene,animators){
    function flight(x,z,rx,rz,level,scale,n,phase,speed){
        for(let i=0;i<n;i++){
            const crane=createCrane(i+1);
            const span=scale*(1-rand()*.24);
            const side=(i%2?1:-1)*Math.ceil(i/2);
            const offset=side*34*scale;
            crane.scale.setScalar(span);
            scene.add(crane);
            animators.push(t=>{
                const a=phase+t*speed-Math.abs(side)*.09-.009*i;
                const u=(rx+offset)*cos(a),v=(rz+offset*.75)*sin(a);
                crane.position.set(x+u,level+sin(a*3+i)*7+side*6+sin(t*1.3+i)*1.7,z+v);
                crane.rotation.y=Math.atan2(-(rz+offset*.75)*cos(a),-(rx+offset)*sin(a));
                crane.rotation.x=.12*Math.sin(a*3+i*.3);
                crane.userData.tick(t+i*.3);
            });
        }
    }
    flight(801,1053,384,142,165,1.29,5,4.06,.089);
    flight(1297,788,281,145,193,.92,4,2.78,.107);
    flight(840,395,482,185,211,1.45,5,4.88,.072);
    flight(548,949,146,84,114,.68,3,1.39,.16);
}
function vapour(scene,animators){
    const puffs=Array.from({length:4},()=>alphaTexture(512,128,c=>{
        for(let i=0;i<118;i++){
            let x=rand()*458+25, y=rand()*46+48;
            const k=sin(PI*x/512)*(.26+rand());
            fill(c,'#fffde9',x,y,rand()*83+36,(rand()*25+9)*k,rand()*.17-.085,.18*k);
        }
    }));
    const material=puffs.map(map=>new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:.65}));
    for(let i=0;i<47;i++){
        const obj=new T.Sprite(material[i%4]);
        const x=rand()*2030-120,z=rand()*1455+63;
        const w=110+rand()*304,h=35+rand()*123;
        obj.scale.set(w,w*(.103+rand()*.09),1);
        scene.add(obj);
        animators.push((t,dark,r)=>{
            obj.position.set(x+92*sin(t*.028+z),h+4*cos(t*.12+i),z+25*cos(t*.048+x));
            obj.material.opacity=(.4+.08*sin(t*.44+i))*(.42+.58*Math.min(r/1400,1));
            obj.material.color.setRGB(1-dark*.74,.99-dark*.61,.92-dark*.4);
        });
    }
}
function falls(scene,ground,animators){
    // Trace the steps of Lushan. Flowing strands spill off the ledge before touching the rocks.
    const u={value:0};
    const m=new T.ShaderMaterial({
        side:T.DoubleSide,transparent:true,depthWrite:false,
        uniforms:{t:u},
        vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 st;uniform float t;void main(){
            float x=st.x,y=st.y;
            float thread=sin(x*65.+sin(y*23.+t*3.)*.4);
            float wave=sin(13.*y-t*9.+sin(x*19.)*2.);
            float a=sin(x*3.14159)*smoothstep(0.,.055,y)*(1.-smoothstep(.81,1.,y));
            gl_FragColor=vec4(.72+.25*thread+.16*wave,.94+.06*wave,1.,a*(.73+.19*wave+.15*thread));
        }`
    });
    const p=[],uv=[],indices=[];
    for(let i=0;i<=120;i++){
        const a=i/120,x=1317+29*a,z=1116+31*a;
        let y=ground(x,z)+2.2;
        let w=(3.6+2.8*a)*(1+sin(a*26)*.16);
        for(let j=0;j<=8;j++){
            const b=j/8;
            const xx=x+(b-.5)*w*1.83,zz=z-(b-.5)*w*.86;
            p.push(xx,Math.max(y,ground(xx,zz)+1.3,122-a*a*185)+.7*sin(a*23+b*2.3),zz);
            uv.push(b,a);
            if(i&&j){const v=i*9+j;indices.push(v,v-9,v-1,v-1,v-9,v-10)}
        }
    }
    const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    scene.add(new T.Mesh(g,m));
    animators.push(t=>u.value=t);
}
function fireflies(scene,sites,animators){
    const glow=alphaTexture(64,64,c=>{
        fill(c,'#ffa028',32,32,31,31,0,.86);
        fill(c,'#ffda72',32,32,19,19,0,1);
        fill(c,'#fff5a8',32,32,11,11,0,1)
    });
    const p=[],l=[];
    for(const [name,pt] of Object.entries(sites)){
        const {x,y,z,s}=pt;
        for(let i=0;i<46;i++){
            let a=rand()*tau,r=(24+rand()*83)*s;
            p.push(x+r*sin(a),y+3+rand()*11,z+r*cos(a)*.75);
        }
        for(let i=-2;i<=2;i++){
            l.push(x+14*i*s,y+7*s,z+pt.size.z*.36);
        }
    }
    function cloud(points,size){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(points,3));
        const mat=new T.PointsMaterial({size,map:glow,color:0xffa030,depthWrite:false,blending:T.AdditiveBlending,transparent:true});
        const obj=new T.Points(g,mat);scene.add(obj);
        animators.push((t,dark)=>{
            obj.visible=dark>.001;
            mat.opacity=dark*(.92+.08*sin(t*2));
            if(points===p)obj.position.set(4*sin(t*.46),2*sin(t*.87),3*cos(t*.49));
        });
    }
    cloud(p,13);cloud(l,32);
}
function localWeather(scene,sites,animators){
    const seeds=Array.from({length:145},()=>[rand(),rand(),rand()]);
    const g=new T.BufferGeometry(),positions=new T.Float32BufferAttribute(new Float32Array(seeds.length*3),3);
    g.setAttribute('position',positions);
    const petal=alphaTexture(64,64,c=>{
        c.fillStyle='#fff7ec';c.beginPath();c.ellipse(32,32,14,28,.74,0,tau);c.fill();
    });
    const mat=new T.PointsMaterial({map:petal,size:2.1,transparent:true,opacity:.86,depthWrite:false});
    const obj=new T.Points(g,mat);scene.add(obj);obj.frustumCulled=false;
    animators.push((t,dark,r,selected)=>{
        obj.visible=!!selected&&r<974;
        if(!obj.visible)return;
        const pt=sites[selected];
        const peach=['changan','chengdu','hangzhou','luoyang'].includes(selected);
        const mist=['taishan','lushan','dunhuang','liangzhou'].includes(selected);
        mat.opacity=Math.min(.86,(974-r)*.0035);
        mat.color.set(peach?0xff96a2:mist?0xfff7da:0xffbd41);
        mat.size=mist?1.48:2.28;
        obj.position.set(pt.x,pt.y-13,pt.z);
        for(let i=0;i<seeds.length;i++){
            const [a,b,c]=seeds[i];
            positions.setXYZ(i,(a-.5)*301+23*sin(t*.43+c*25),((b*174-t*(4+5*a))%174+174)%174,(c-.4)*197+3*cos(t+i));
        }
        positions.needsUpdate=true;
    });
}
export function animateWorld(scene,{sites,ground}){
    const animators=[];
    convoy(scene,animators);birds(scene,animators);vapour(scene,animators);falls(scene,ground,animators);
    fireflies(scene,sites,animators);localWeather(scene,sites,animators);
    return (...args)=>animators.forEach(fn=>fn(...args));
}
