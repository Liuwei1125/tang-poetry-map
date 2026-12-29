import * as T from 'three';
import {shade,glow,group,ring,fade,cycle,tau,cos,sin,PI} from './nature.js';
import {layers,seeded} from './botany.js';
const colors={
    pine:[0x143e35,0x245b43,0x315e44,0x537546],
    peach:[0xc94956,0xec8186,0xffb5a8,0xffd7cb],
    plum:[0x9c1f34,0xd83338,0xf87569,0xff9a8a],
    white:[0xaaa18d,0xe9d8b6,0xfff2d7,0xfff9ef],
    maple:[0x862721,0xce341f,0xf4611e,0xff9e32],
    gold:[0xb25921,0xe49124,0xffc741,0xffe685],
    snow:[0x21444c,0x33546a,0xc0d4df,0xf6fbff],
    willow:[0x487145,0x6d9a40,0x94bb4e,0xc5cd6e],
    green:[0x185044,0x447d49,0x73a444,0xacbd60],
    bamboo:[0x255141,0x547444,0x759c42,0x9dbc41]
};
function fallingPetal(mode){
    const maple=mode.includes('枫');
    const petals=maple?[[0,-1.1],[-.12,-.34],[-.93,-.24],[-.56,.007],[-.92,.75],[-.28,.42],[0,1.32],[.28,.42],[.92,.75],[.56,.007],[.93,-.24],[.12,-.34]]:
        [[0,-.94],[-.53,-.14],[-.6,.53],[-.31,.87],[0,.68],[.31,.87],[.6,.53],[.53,-.14]];
    const g=new T.BufferGeometry(),p=[0,0,0],ids=[];
    for(const [i,[x,y]] of petals.entries()){
        p.push(x,y,x*x*.37+.084*y*y);
        ids.push(0,i+1,1+(i+1)%petals.length);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);
    return g;
}
export function weather(env){
    const {rand,scene,tick,mode}=env;
    const snow=mode.includes('雪'),rain=mode.includes('雨'),wind=mode.includes('风'),night=env.night;
    function flakes(kind,count,c,size,fall){
        const rs=Array.from({length:count},()=>[rand(),rand(),rand(),rand()]);
        const rain=kind==='rain',straw=kind==='straw',ember=kind==='fire',leaf=kind==='leaf';
        let base=rain||straw?new T.BoxGeometry(.105,5,.105):leaf?fallingPetal(mode):new T.SphereGeometry(1,6,4);
        const mat=new T.MeshBasicMaterial({color:c,transparent:true,opacity:rain?.47:ember?.87:.91,depthWrite:false,side:leaf?T.DoubleSide:T.FrontSide});
        const obj=new T.InstancedMesh(base,mat,count),dummy=new T.Object3D();
        obj.frustumCulled=false;scene.add(obj);obj.userData.weather=kind;
        tick.push((t,f)=>{
            let k=0;
            for(const [a,b,d,e] of rs){
                const v=cycle(b-t*fall*(.8+e*.6));
                const x=cycle(a+t*(wind?.088:.013)*(e+.51),1)*52-26+(rain?0:sin(t*1.6+e*14)*1.48);
                const y=ember?(.48+b*6+sin(t+a*92)*1.1):v*24;
                const z=env.seed===74||env.seed===107?d*24-30:d*42-22;
                dummy.position.set(x,y,z);
                if(straw)dummy.position.set(-6+v*32,5+sin(v*PI)*9*b+3*e,v*12-8+d*4);
                dummy.rotation.set(rain?.025:t*.51+e*19,leaf?t+e*34:0,rain?(wind?.39:.14):t*1.5+d*33);
                const s=size*(.5+e)*(ember?.71+.44*sin(t*1.7+a*37):1);
                dummy.scale.set(s,s,s);dummy.updateMatrix();obj.setMatrixAt(k++,dummy.matrix);
            }
            obj.instanceMatrix.needsUpdate=true;
        });
    }
    if(rain)flakes('rain',1460,night?0xadc4dc:0xe7f2fe,.158,.926);
    if(snow)flakes('snow',1390,0xfffdf8,.077,.114);
    if(mode.includes('花'))flakes('leaf',390,0xff9ea8,.125,.077);
    if(mode.includes('絮'))flakes('leaf',490,0xfff5da,.085,.054);
    if(mode.includes('枫'))flakes('leaf',272,0xf76f28,.153,.106);
    if(mode.includes('桂'))flakes('leaf',326,0xffcd51,.081,.073);
    if(mode.includes('萤'))flakes('fire',140,0xffed74,.086,0);
    if(mode.includes('茅'))flakes('straw',145,0xc69d52,.142,-.154);
    if(mode.includes('雾')||env.cloudy){
        for(let i=0;i<20;i++){
            const a=glow(scene,0,0,0,1,night?0x6994bc:0xfff8e6,.17);
            a.scale.set(67+rand()*39,6+rand()*9,1);const y=rand()*6,z=-12-rand()*24;
            tick.push(t=>a.position.set(47*sin(t*.045+i*6.89),y+.9*sin(i+t*.23),z));
        }
    }
    if(env.kind==='falls')cascade(env);
    if(!env.water&&!env.dry&&!env.snow&&env.kind!=='room')understory(env);
    if(rain&&env.water)for(let i=0;i<26;i++)ring(env,rand()*27-13,rand()*24-10,.24+rand()*.42,rand());
}

export function tree(env,type,x,z,h,y=.16){
    const {scene,tick}=env;
    const rand=seeded(x*1.74+z*11.85+h+env.seed*.217);
    const root=group(scene,x,y,z,h),bark=layers(root),crown=layers(root),lace=layers(root);
    const willow=type==='willow',pine=type==='pine'||type==='snow',flower=['peach','white','plum'].includes(type),bamboo=type==='bamboo';
    const near=h>4.5&&z>-10,leaves=colors[type]||colors.green;
    if(!env.water&&y<1){
        shade(env,x+h*.23,z-.08*h,h*.54,h*.31,Math.max(.17,y+.025));
        shade(env,x,z,h*.22,h*.16,Math.max(.173,y+.031));
    }
    const wood=willow?0x574735:pine?0x5a3932:0x57362b;
    const lean=(rand()-.5)*(pine?.31:.21),twist=(rand()-.5)*.3;
    const trunk=f=>[lean*f+(pine?.061:.038)*sin(f*6.6),f,twist*f+.04*sin(f*9)];
    const point=(a,r,h,q)=>[a[0]+r*cos(q),a[1]+h,a[2]+r*sin(q)];
    const paint=k=>leaves[Math.max(0,Math.min(3,Math.floor(k)))];
    // A fan of ascending bamboo twigs with darker tips behind the nodes.
    if(bamboo){
        for(let j=0;j<12;j++){
            const x=(rand()-.5)*.54,z=(rand()-.5)*.51,k=.71+rand()*.47,a=(rand()-.5)*.48;
            const stalk=[[x,-.1,z,.013]],direction=rand()*1.9;
            for(let i=1;i<=11;i++){
                const b=[x+a*i*i/121,i*k/11,z+.042*sin(i*.44)],r=.0125-i*.00082;
                stalk.push([b[0],b[1]-.0037,b[2],r*.86],[...b,r]);
                bark.limb([[...b,r*1.1],[b[0],b[1]+.0032,b[2],r*1.2]],0xb4ad7c,7);
                if(i<3)continue;
                const ang=direction+PI*i+(rand()-.5)*1.27;
                const len=.093+rand()*.172,v=point(b,len*.43,.068,ang),end=point(b,len,.081+rand()*.061,ang);
                bark.limb([[...b,.0027],[...v,.0017],[...end,.00042]],leaves[0],3);
                for(let n=0;n<15;n++){
                    const f=rand(),p=end.map((e,k)=>e*f+b[k]*(1-f)),w=ang+(rand()-.5)*2.18,L=.047+.084*rand();
                    lace.blade(...p,L*cos(w),(.46-rand())*.15,L*sin(w),.004+rand()*.007,.009+rand()*.023,paint(f*2+rand()*2));
                }
            }
            bark.limb(stalk,leaves[1],8);
        }
    }else{
        // Bent stem, buttress roots and the larger boughs. The crown is kept
        // open beneath so daylight and backlit leaves show between branches.
        const trunkProfile=[];
        for(let i=-1;i<=19;i++){
            const k=i/20;
            trunkProfile.push([...trunk(k),.005+.045*Math.pow(1-k,1.25)+.026*(i<1?1:.012)]);
        }
        bark.limb(trunkProfile,wood,12);
        for(let i=0;i<7;i++){
            const a=tau*i/7+rand()*.39,r=.1+rand()*.09;
            bark.limb([[...trunk(.126),.029],[r*.33*cos(a),.029,r*.33*sin(a),.027],[r*.7*cos(a+.2),.006,r*.7*sin(a+.2),.019],[r*cos(a+.32),-.021,r*sin(a+.32),.007]],wood,6);
        }
        const boughs=pine?17:14;
        for(let j=0;j<boughs;j++){
            const u=j/boughs,q=j*2.399+twist+.38*(rand()-.5);
            const root=trunk((willow?.29:.22)+u*(pine?.74:.64));
            const r=(pine?.41:.45)*(1-(pine?.74:.51)*u)*(.76+rand()*.38);
            const rise=(pine?.11:willow?.64:.72)*r;
            const first=point(root,r*.34,rise*.47,q+.24);
            const middle=point(root,r*.64,rise*.59,q-.19);
            const last=point(root,r,rise,q);
            const w=.023*(1-u)+.004;
            bark.limb([[...root,w],[...first,w*.85],[...middle,w*.48],[...last,.0032]],wood,near?8:6);
            for(let i=-1;i<=1;i++){
                const a=q+i*.83+rand()*.29;
                const tip=point(middle,r*(.39+rand()*.18),rise*.34+rand()*(pine?.058:.109),a);
                const elbow=point(middle,r*.24,rise*.23+.046*rand(),a-.14);
                bark.limb([[...middle,w*.36],[...elbow,.0042],[...tip,.0016]],wood,4);
                if(type==='dead'){
                    for(let b=0;b<4;b++){
                        const leaf=point(b>1?tip:elbow,.086*rand()+.041,.038+.099*rand(),a+(b%2?1.3:-1.2));
                        const end=point(leaf,rand()*.049,.067*rand(),a+b);
                        bark.limb([[...(b>1?tip:elbow),.0038],[...leaf,.0019],[...end,.00034]],wood,4);
                    }continue;
                }
                const length=near?10:7;
                for(let m=0;m<length;m++){
                    const v=m/(length-1),theta=m*2.4+q;
                    const center=point(tip,rand()*.102,(pine?.044:.097)*v,theta);
                    const s=(.64+.43*rand())*(1-.2*u);
                    const hue=paint(v*2.6+rand()*1.24-.16);
                    crown.spray(...center,theta,pine?(m%3===0?.41:1.29):rand()*1.94-.97,
                      (pine?.16:.148)*s,(pine?.092:.139)*s,hue,.81+v*.42);
                    if(near&&m%3===0){
                        // Free leaves along the edge hold up at close range.
                        const shoot=point(tip,.119+rand()*.023,.055*rand()+.03,theta);
                        bark.limb([[...tip,.0024],[...shoot,.00061]],wood,3);
                        for(let n=0;n<(pine?14:8);n++){
                            const a=theta+n*2.4,l=pine?.034:.029;
                            lace.blade(...shoot,l*cos(a),rand()*.037-.012,l*sin(a),pine?.0017:.009,.008,hue);
                        }
                    }
                }
                if(willow){
                    for(let b=0;b<(near?4:3);b++){
                        const start=point(tip,.016+rand()*.08,rand()*.056,a+.91*b);
                        const extent=Math.min(start[1]-.037,.23+rand()*.43),sway=(rand()-.62)*.115;
                        const nodes=[];
                        const steps=near?15:10;
                        for(let m=0;m<=steps;m++){
                            const f=m/steps,ang=b+f*4.35;
                            const p=[start[0]+sway*f+.021*sin(ang),start[1]-f*extent,start[2]+.019*cos(ang)+f*(b-2)*.028];
                            if(m%2===0||m===steps)nodes.push([...p,.00168-f*.00094]);
                            const bladeAngle=ang*.29+m*PI,reach=.017+rand()*.024;
                            lace.blade(...p,reach*cos(bladeAngle),-.028-rand()*.037,reach*sin(bladeAngle),.0038+rand()*.003,.006,paint(rand()*2.64+f));
                        }
                        lace.limb(nodes,0x718934,3);
                    }
                }
            }
        }
    }
    bark.finish(bamboo?'bamboo':'','wood');
    crown.finish(type,pine?'needles':flower?'flowers':'broad');
    lace.finish(type,willow?'tress':'leaf');
    const phase=rand()*6;
    tick.push(t=>{root.rotation.z=sin(phase+t*1.05)*(.004+(willow?.009:bamboo?.025:.002))*(env.mode.includes('风')?2.47:1)});
    return root;
}

export function grass(env,x,z,w,d,count,style='grass',y=.15){
    const root=group(env.scene,x,y,z),a=layers(root),blooms=layers(root),rand=seeded(x*41.51+z*73.09+env.seed);
    const grain=style==='rice',reed=style==='reed',bloom=style==='flower';
    const high=grain?1.45:reed?1.28:bloom?.89:.56;
    const hues=grain?[0x99652d,0xde9d2d,0x958e39,0xc6a947]:reed?[0x70803f,0x7a924a,0xc4bb79,0x436f47]:[0x406839,0x87a24c,0x6d9134,0x78943c];
    for(let i=0;i<count;i++){
        const xx=(rand()-.5)*w,zz=(rand()-.5)*d,hh=(rand()*.63+.62)*high,k=rand()*.49-.12;
        const c=hues[i%hues.length];
        for(let j=0;j<8;j++){
            const angle=tau*j/8,reach=(.14+rand()*.4)*Math.min(1,hh+.2);
            a.blade(xx,-.028,zz,k*.41+reach*cos(angle),hh*(.23+.63*rand()),reach*sin(angle),.023+rand()*.027,hh*.23,c,.79+rand()*.58);
        }
        if(grain||reed||bloom){
            const tip=[xx+k,hh,zz];
            a.limb([[xx,0,zz,.018],[xx+k*.23,hh*.62,zz,.014],[...tip,.009]],c,3);
            if(bloom){
                const tone=[0xe77c52,0xffb824,0xffedd4,0xc54f75,0xfff8be][i%5];
                for(let j=0;j<7;j++){
                    const t=tau*j/7;
                    blooms.blade(...tip,.161*cos(t),rand()*.08,.161*sin(t),.062,-.015,tone);
                }
                blooms.limb([[...tip,.058],[tip[0],tip[1]+.071,zz,.018]],0xffc759,6);
            }else{
                const light=grain?0xffcb58:0xe0cb93;
                const L=grain?.25:.44;
                for(let m=0;m<12;m++){
                    const u=m/12,ang=m*2.39;
                    blooms.blade(xx+k+u*.17,hh+u*L*(grain?.88-u*.76:1),zz,.069*cos(ang)+.023,grain?-.076:.133,.068*sin(ang),.018,.021,light,.76+.46*rand());
                }
            }
        }
    }
    a.finish(style,'grass');blooms.finish(style,'grass');
    env.tick.push((t,f)=>{if([17,19,64].includes(env.seed))root.scale.y=.14+.86*fade(f,.17,.86)});
    return root;
}

// Cupped pads have a scalloped rim and ridged radiating veins. The pointed
// petals are folded at their edges; three nested whorls open independently.
export function lotus(env,x,z,s=1,flower=true){
    const base=group(env.scene,x,.055,z,s),rand=seeded(x+z*3.33+s*.69);
    const pads=layers(base),veins=layers(base);
    for(let k=0;k<3;k++){
        const angle=k*2.094+rand()*.53,r=k?.79:.51;
        const cx=r*cos(angle),cz=r*sin(angle),h=.047*k;
        const here=(a,v)=>{
            const radius=(.76+sin(a*5)*.033+cos(a*9)*.021+sin(a*3)*.064)*v;
            return [cx+radius*cos(a),h+.034+.079*v*v+.055*cos(a*2+k)*v+.022*v*v*sin(a*6)-.013*cos(a*13)*v,cz+radius*sin(a)*.91];
        };
        const hue=[0x3a8054,0x68a650,0x448d62][k];
        let prev;
        for(let j=0;j<=39;j++){
            const a=j*(tau-.226)/39+angle;
            let row=[];
            for(let i=0;i<5;i++){
                row.push(pads.vert(...here(a,i*.25),hue,.66+.104*i+.08*sin(a*7)));
                if(i&&j)pads.quad(prev[i],prev[i-1],row[i-1],row[i]);
            }
            if(j%3===0){
                const points=[];
                for(let i=0;i<5;i++){
                    const p=here(a,.232*i);p[1]+=.007;points.push([...p,.009-i*.0018]);
                }
                veins.limb([points[0],points[2],points[4]],0xabc97a,3);
            }
            prev=row;
        }
    }
    pads.finish('lotus','petal');
    if(flower){
        const h=1+rand()*.67;
        veins.limb([[.12,-.18,.03,.032],[-.069,h*.52,.04,.029],[0,h,0,.021]],0x62974b,6);
        const g=group(base,0,h,0),whorls=[];
        for(let k=0;k<3;k++){
            const petals=layers(g),count=10-2*k;
            for(let j=0;j<count;j++){
                const angle=tau*j/count+k*1.48,L=.59+rand()*.118;
                let prev;
                for(let i=0;i<=7;i++){
                    const f=i/7,row=[];
                    const width=(.032+Math.pow(Math.max(0,sin(PI*f)),.74)*.148)*(1-f*.21);
                    const col=new T.Color(env.seed===10?0xebe2b8:0xffdae2).lerp(new T.Color(env.seed===10?0xfffcf7:k===0?0xe44376:0xff7faa),f);
                    for(let b=-2;b<=2;b++){
                        const side=b*.5;
                        const d=.048+L*f*(1-k*.29)+side*side*.052;
                        const y=.011+(.21+.186*k)*f+.14*sin(f*PI*.78)+side*side*.036;
                        row.push(petals.vert(d*cos(angle)-side*width*sin(angle),y,d*sin(angle)+side*width*cos(angle),col,.62+f*.41+side*side*.15));
                        if(i&&b>-2)petals.quad(prev[b+1],row[b+1],row[b+2],prev[b+2]);
                    }
                    prev=row;
                }
            }
            whorls.push(petals.finish('petal','petal'));
        }
        const center=layers(g);
        center.limb([[0,.003,0,.039],[0,.248,0,.144],[0,.275,0,.014]],0xffce3c,13);
        for(let i=0;i<22;i++)center.limb([[.093*cos(i),.122,.093*sin(i),.014],[.177*cos(i),.29+rand()*.047,.177*sin(i),.009]],0xffbf14,3);
        center.finish('petal','petal');
        env.tick.push(t=>{
            g.rotation.z=sin(t*1.29+x)*.069;
            whorls.forEach((p,i)=>{
                const k=sin(t*.64+i*.18+x*.13);
                p.scale.set(1+k*.091,1-k*.18,1+k*.091);
            });
        });
    }
    veins.finish('lotus','petal');
    env.tick.push(t=>base.position.y=.063+.033*sin(t*1.64+x+z));
    return base;
}

// Grass grows in small patches. The central path, stone courtyard and raised
// plinths remain free of stems, so people and horses keep their footing.
function understory(env){
    const {kind,scene,seed,palette:P}=env,rand=seeded(seed*.82+6.5);
    const art=layers(scene),village=kind==='village'||seed===3,stone=kind==='court';
    const hue=new T.Color(P[3]).lerp(new T.Color(0x516e3c),.29);
    const petal=seed===20||seed===103?0xad502a:0xf7c5a6;
    const flowers=env.mode.includes('花')||env.mode.includes('枫');
    const floor=(x,z)=>.14+fade(Math.hypot(x,z),11,43)*(.6+sin(x*.19+z*.08)*.4+sin(z*.23)*.5)*2;
    for(let k=0;k<1510;k++){
        const x=(rand()-.5)*47,z=14-rand()*42;
        const radius=Math.hypot(x,z);
        if(stone&&(Math.abs(x)<5.6||Math.abs(x)<22.9&&Math.abs(z+1.1)<14.4))continue;
        if(village&&Math.abs(x+sin(z*.22)*1.89)<2.34)continue;
        if(radius<3.4||sin(x*.8)+cos(z*1.14+x*.27)+rand()*.7<-.33)continue;
        const y=floor(x,z),h=(.12+rand()*.31)*(.5+.52*fade(radius,3,14)),lum=.58+rand()*.62;
        for(let i=0;i<6;i++){
            const a=k+i*2.4,r=h*(.42+rand()*.36);
            art.blade(x,y-.049,z,r*cos(a),h*(.52+rand()*.68),r*sin(a),h*.079,.086,hue,lum);
        }
    }
    if(flowers){
        for(let i=0;i<490;i++){
            const x=(rand()-.5)*31,z=12-rand()*27,a=rand()*tau;
            const y=stone?.211:floor(x,z)+.01;
            art.blade(x,y,z,.124*cos(a),.009,.124*sin(a),.043,.009,petal,.65+.47*rand());
        }
    }
    art.finish('grass','grass');
}

function cascade(env){
    const n=760,rand=seeded(1.401),pts=new Float32Array(n*3);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pts,3));
    const vars=Array.from({length:n},()=>[rand(),rand(),rand(),rand()]);
    const mat=new T.PointsMaterial({size:.11,color:0xe8f6ff,opacity:.55,depthWrite:false,transparent:true});
    const spray=new T.Points(g,mat);env.scene.add(spray);
    spray.frustumCulled=false;
    env.tick.push(t=>{
        for(let i=0;i<n;i++){
            const [r,b,s,a]=vars[i],f=cycle(t*(.75+r*.51)+a),w=4*f*(1-f);
            if(i<n*.48){
                const u=s-.5;
                pts[i*3]=-2.3+u*(3.1+1.53*f)+.27*sin(f*10+u)+.16*(r-.5);
                pts[i*3+1]=16.04*(1-f*f);
                pts[i*3+2]=-9.91+6.7*Math.pow(f,.63)+.41*sin(f*5)+.31*b;
            }else{
                const r0=.36+f*(1.74+r*1.46),angle=tau*s;
                pts[i*3]=-2.3+r0*cos(angle);
                pts[i*3+1]=.036+w*(.29+1.43*b);
                pts[i*3+2]=-3.21+r0*sin(angle);
            }
        }
        g.attributes.position.needsUpdate=true;
    });
}

// Staggered blue-grey pavers with chamfered edges, framed by a narrower
// glazed border. Each roofed boundary wall is set back behind the procession.
export function courtyard(env){
    const {scene,seed,night}=env,rand=seeded(seed*2.773+12.51);
    const stones=layers(scene),wall=layers(scene),litter=layers(scene);
    const rain=env.mode.includes('雨'),battered=seed===88;
    const slate=new T.Color(rain?0x647376:seed===51?0xb39778:0x909184);
    const cream=night?0xc3b99c:0xd2c39e;
    function slab(g,x,z,w,d,y,h,ink,bevel=.018){
        const bevelH=Math.min((h-y)*.62,bevel);
        const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
        const base=corners.map(([dx,dz])=>g.vert(x+w*.5*dx,y,z+d*.5*dz,ink,.33));
        const rim=corners.map(([dx,dz])=>g.vert(x+w*.5*dx,h-bevelH,z+d*.5*dz,ink,.68));
        const top=corners.map(([dx,dz])=>g.vert(x+(w*.5-bevel)*dx,h,z+(d*.5-bevel)*dz,ink,.96+.08*rand()));
        g.quad(...top);
        for(let i=0;i<4;i++){
            const k=(i+1)%4;
            g.quad(base[i],base[k],rim[k],rim[i]);
            g.quad(rim[i],rim[k],top[k],top[i]);
        }
    }
    const stride=seed===64?.71:.81,brick=1.65;
    const tint=new T.Color();
    for(let i=-18;i<=31;i++){
        const z=i*stride;
        for(let j=-9;j<=9;j++){
            const x=(j+Math.abs(i%2)*.5)*brick;
            if(battered&&rand()<.16&&Math.abs(x)>4.5)continue;
            
            const limit=z>11?5.35:Math.abs(z)>8?11:15;
            const a=Math.max(-limit,x-brick*.5),b=Math.min(limit,x+brick*.5);
            if(b-a<.02)continue;
            tint.copy(slate).multiplyScalar((.79+rand()*.24)*(Math.abs(x)>5?.81:1));
            slab(stones,(a+b)*.5,z,b-a-.009,stride-.007,.139,.192+rand()*.006,tint,.016);
        }
    }
    for(const side of [-1,1]){
        for(let j=-14;j<24;j++){
            const z=j*.94;
            slab(stones,side*5.15,z,.322,.939,.181,.203,0x425353,.009);
            for(const k of [-1,1])slab(stones,side*(5.15+k*.22),z,.089,.939,.181,.204,cream,.007);
            const x=side*5.15;
            stones.quad(stones.vert(x,.207,z-.22,cream),stones.vert(x-.088,.207,z,cream),stones.vert(x,.207,z+.22,cream),stones.vert(x+.088,.207,z,cream));
        }
        for(let j=0;j<9;j++){
            const X=side*(6.24+j*.681);
            slab(stones,X,11.16,.678,.34,.128,.269,0x6a7068,.022);
            for(let k=0;k<14;k++){
                const a=k*2.4,u=rand(),z=11.44+rand();
                litter.blade(X+rand()*.61-.29,.12,z,.31*cos(a),.13+u*.36,.31*sin(a),.048,.11,0x436847,.64+rand()*.63);
            }
        }
        // Blue stone balusters and a low plaster boundary leave the central gate unobstructed.
        const w=seed===44||seed===51||seed===60||seed===71?6.9:9.76;
        for(let j=0;j<4;j++){
            const x=side*(w+j*3.26),z=-8.67;
            if(battered&&j===0)continue;
            const height=battered?.46+rand()*.81:1.44;
            slab(wall,x+side*1.63,z,3.26,.31,.08,height,0xcbbfa4);
            slab(wall,x+side*1.63,z,3.28,.47,.08,.54,0x586163);
            slab(wall,x,z,.46,.53,.14,height+.093,0x7a7969);
            slab(wall,x,z,.54,.59,height+.077,height+.18,0xb7a88a);
            slab(wall,x+side*1.63,z,3.3,.66,height,height+.104,0x2d4d4f);
            for(let k=0;k<15;k++){
                const X=x+side*(k+.5)*3.26/15;
                wall.limb([[X,height+.105,z-.39,.078],[X,height+.232,z,.089],[X,height+.105,z+.39,.078]],0x324e4e,6);
            }
            slab(wall,x+side*1.63,z,3.27,.132,height+.26,height+.343,0x3b5254);
        }
        if([44,60,71].includes(seed)){
            const x=side*5.98,z=-3.41;
            slab(wall,x,z,.89,.89,.132,.39,0x7d7768,.048);
            wall.limb([[x,.38,z,.308],[x,.72,z,.17],[x,1.28,z,.224]],0xa49a86,8);
            slab(wall,x,z,.83,.83,1.224,1.39,0x7e7665,.037);
            for(const u of [-1,1])for(const v of [-1,1])slab(wall,x+u*.263,z+v*.263,.075,.075,1.39,1.98,0x605b51,.011);
            wall.limb([[x,1.98,z,.72],[x,2.15,z,.36],[x,2.36,z,.116],[x,2.48,z,.038]],0x45595a,8);
            if(night){
                const lamp=group(scene,x,1.67,z);
                const pane=new T.Mesh(new T.BoxGeometry(.48,.57,.48),new T.MeshBasicMaterial({color:0xffd282}));
                lamp.add(pane);glow(lamp,0,0,.28,2.12,0xff9f40,.67);glow(lamp,0,-1.42,0,4.25,0xffab50,.19);
            }
        }
    }
    for(let i=0;i<291;i++){
        const x=(rand()-.5)*29,z=rand()*19-9,ang=rand()*tau;
        if(Math.abs(x)<3.8&&rand()<.86)continue;
        const length=.092+rand()*.131;
        litter.blade(x,.205,z,length*cos(ang),.016,length*sin(ang),length*.29,.014,seed===60?0xe1b543:seed===51?0xd58773:0x768659,.53+rand()*.52);
    }
    litter.finish('grass','petal');
    wall.finish('','petal');
    const paving=stones.finish('','petal');
    paving.userData.ground=true;
    paving.material=new T.MeshStandardMaterial({vertexColors:true,roughness:rain?.51:.89,side:T.DoubleSide});
    paving.material.onBeforeCompile=s=>{
        s.vertexShader='varying vec2 slabUV;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slabUV=position.xz;');
        s.fragmentShader='varying vec2 slabUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 p=slabUV;
            vec3 h=fract(vec3(floor(p.xyx*41.))*.1031);
            h+=dot(h,h.yzx+33.33);
            float salt=fract((h.x+h.y)*h.z);
            float seam=sin(p.x*2.14+p.y*4.09+sin(p.y*3.+.423*p.x)*2.66+cos(7.18*p.x)*.41);
            diffuseColor.rgb*=.785+.174*salt+.061*seam+.096*cos(p.y*.92);
        `);
    };
}
