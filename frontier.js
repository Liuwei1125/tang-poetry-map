import * as T from 'three';
import {shade,put,glow,group,line,curve,box,ball,mesh,mound,brush,pt,cycle,fade,sin,cos,PI,tau,clamp} from './nature.js';
import {tree} from './grove.js';
import {architecture} from './architecture.js';
import {person} from './cast.js';
import {animal} from './fauna.js';
import {steed} from './steed.js';

const rust=0x853620,scarlet=0xc6291c,gilt=0xf1b64f,black=0x1e2229,leather=0x663523,wood=0x805234,linen=0xfbe4b8;
const ground=(x,z)=>.14+4*fade(Math.hypot(x,z),11,43)*(.6+.4*sin(x*.19+z*.08)+.5*sin(z*.23));
const blend=(a,b,t)=>a+(b-a)*t;
const attached=(env,x,z,r,depth=r*.61)=>shade(env,x,z,r,depth,ground(x,z)+.032);

function fort(env,x,z,scale,angle=0,wall=false){
    const y=ground(x,z);
    const gate=put(env.scene,architecture('gate',env.seed),x,y-.17,z,scale,angle);
    gate.traverse(m=>m.userData.keep=true);
    attached(env,x,z,52*scale,19*scale);
    if(wall){
        const art=brush(env.scene);
        for(const sign of [-1,1]){
            let previous;
            for(let i=0;i<60;i++){
                const X=x+sign*(4.9+1.05*i),Z=z-1.85-.42*i+2*sin(i*.189);
                const Y=ground(X,Z)+1.23+.36*cos(i*.53);
                const edge=[X,Y,Z],foot=[X,-1,Z],rim=[X,Y,Z-.94];
                if(previous){
                    const [a,b,c]=previous;
                    art.tri(a,b,edge,0xa87556);art.tri(b,foot,edge,0x834f3e);
                    art.tri(a,edge,rim,0xd6b286);art.tri(a,rim,c,0xc29a64);
                    art.log(a,edge,.13,.13,0x684a41);
                }
                art.log(edge,[X,Y+.45,Z],.362,.337,0xb18864,4);
                if(i%14===8){
                    art.log([X,-1,Z],[X,Y+1.73,Z],1.62,1.47,0x866650,4);
                    art.log([X,Y+1.73,Z],[X,Y+2.81,Z],2,.34,0x2b4549,4);
                }
                previous=[edge,foot,rim];
            }
        }
        art.finish();
    }
}
function human(env,type,x,z,s,a=0,y=ground(x,z)){
    const model=put(env.scene,person(type),x,y,z,s,a);
    const shadow=attached(env,x,z,.54*s,.41*s);
    env.tick.push(t=>{model.userData.tick(t);shadow.position.x=model.position.x;shadow.position.z=model.position.z});
    return model;
}
function mount(env,type,x,z,s,heading=0){
    const m=put(env.scene,steed(type),x,ground(x,z),z,s,heading);
    const rig=type==='coach'||type==='oxcart',r=rig?2.72:1.46;
    const shadow=attached(env,x,z,s*r,s*.57);
    const phase=env.rand()*2.6;
    const locate=(t,x,z,angle=heading,move=true,pace=1)=>{
        m.position.set(x,ground(x,z)-.005,z);
        m.rotation.y=angle;
        m.userData.tick(t*pace+phase,move?'move':'idle');
        shadow.position.set(x-(rig?1.12*s*cos(angle):0),ground(x,z)+.032,z+(rig?1.12*s*sin(angle):0));
        shadow.rotation.z=angle;
        shadow.visible=m.visible;
    };
    locate(0,x,z,heading,false);
    return {m,locate};
}
function pennant(env,x,y,z,h,frozen=false,red=scarlet){
    const p=group(env.scene,x,y,z,h);
    line(p,[0,0,0],[0,1.062,0],.014,wood);
    ball(p,gilt,0,1.06,0,.029,.055,.029)
    line(p,[0,1.072,0],[0,1.132,0],.018,black);
    const g=new T.PlaneGeometry(1,1,18,7);
    const attr=g.attributes.position;
    const colors=[];
    for(let i=0;i<attr.count;i++){
        let u=i%19,v=i/19|0;
        let base=u===0||v===0||v===7?gilt:(u+v===11||u-v===4)&&u<12?0xffdd85:red;
        colors.push(...new T.Color(base).toArray());
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const cloth=mesh(p,g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    env.tick.push((t,f)=>{
        const power=frozen?.025:1;
        for(let j=0;j<8;j++)for(let i=0;i<=18;i++){
            const k=j*19+i,u=i/18,v=j/7;
            const flap=t*4.2+u*7.94+.47*v+x;
            const tip=u*(.555-.13*Math.sin(v*PI)*u*u);
            attr.setXYZ(k,-tip,.988-.28*v-.044*u+(power*.033*sin(flap*1.05)-.119*(1-power))*u,power*.073*u*cos(flap)+.042*sin(3.5*u));
        }
        attr.needsUpdate=true;g.computeVertexNormals();
    });
    return p;
}
function camp(env,x,z,s=1){
    const p=group(env.scene,x,ground(x,z),z,s);
    attached(env,x,z,s*2,s*1.42);
    const art=brush(p),peak=[0,2.58,0];
    for(let i=0;i<10;i++){
        const a=i*tau/10,b=(i+1)*tau/10;
        const l=[2*cos(a),.02,1.7*sin(a)],r=[2*cos(b),.02,1.7*sin(b)];
        art.tri(l,r,peak,i===2?black:i%2?0xd9b576:linen);
        art.log(l,peak,.036,.017,leather);
        art.log(l,r,.065,.055,rust);
    }
    art.log(peak,[0,2.91,0],.068,.042,rust);art.finish();
}
function beacon(env,x,z,s,smokeHeight=0){
    const y=ground(x,z),p=group(env.scene,x,y,z,s);
    mesh(p,'stem',0x896449,0,1.27,0,1.35,2.54,1.35);
    mesh(p,'stem',0x564036,0,2.613,0,1.32,.203,1.32);
    const art=brush(p);
    for(let i=0;i<9;i++){
        let a=i*tau/9;art.log([cos(a),2.63,sin(a)],[cos(a),3,sin(a)],.205,.197,0x966643,4);
    }
    art.finish();attached(env,x,z,1.55*s);
    fire(env,x,z,s*.96,y+2.82*s,smokeHeight||3.45*s);
}
function haze(env,x,y,z,w,h,c,opacity=.44,drift=.25){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
    for(const [q,a] of [[0,.98],[.26,.79],[.57,.42],[1,0]])grad.addColorStop(q,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
    const map=new T.CanvasTexture(canvas);
    const pieces=[];
    for(let i=0;i<31;i++){
        const mat=new T.SpriteMaterial({color:c,map,transparent:true,depthWrite:false});
        const sprite=put(env.scene,new T.Sprite(mat));
        pieces.push(sprite);
    }
    const phase=env.rand();
    env.tick.push((t,f)=>{
        pieces.forEach((sprite,i)=>{
            const a=cycle(phase+i/pieces.length+t*.125);
            sprite.position.set(x+drift*(a+.25*a*sin(t*.84-i*.19)),y+h*a,z+.14*cos(i*.37+t));
            sprite.scale.set(w*(.64+1.2*a),h*.22+w*.55,1);
            sprite.material.opacity=opacity*(1-fade(a,.55,1))*(.8+.2*sin(i*.64+t));
        });
    });
    pieces[0].material.addEventListener('dispose',()=>map.dispose());
}
function fire(env,x,z,s=1,y=ground(x,z)+.03,h=0){
    const p=group(env.scene,x,y,z,s),flames=[];
    for(let i=0;i<6;i++){
        const a=i*tau/6;
        line(p,[.41*cos(a),0,.41*sin(a)],[.318*cos(a+2.75),.19,.318*sin(a+2.75)],.077,leather);
        const m=mesh(p,new T.ConeGeometry(.19,1,7),i%2?0xffad1b:0xff5a0f,.164*cos(a),.5,.164*sin(a),1,1,1,true);
        flames.push(m);
    }
    const shine=glow(p,0,.462,0,4.62,0xff812b,.82);
    const light=put(p,new T.PointLight(0xff922e,2.5,6*s),0,.69,0);
    if(h)haze(env,x,y+s*.64,z,s*1.14,h,0x463a38,.2,1.05);
    env.tick.push(t=>{
        for(let i=0;i<6;i++){
            let v=.74+.27*sin(t*7+i*1.62)+.097*cos(t*11+i*2.9);
            flames[i].position.y=.1+v*.49;flames[i].scale.y=v;flames[i].rotation.z=sin(t*6+i)*.18;
        }
        shine.material.opacity=.63+.19*sin(t*6.2)+.12*sin(t*11);
        light.intensity=(2.6+sin(t*7)+cos(t*15)*.34)*s*s;
    });
}
function tracks(env,x1,x2,z,s,advance,cart=false,curve=()=>0){
    const pieces=[];
    for(let i=0;i<23;i++){
        let p=i/22,x=blend(x1,x2,p),zz=z+curve(p)+(cart?0:i%2?.28*s:-.28*s);
        const shadow=cart?box(env.scene,0x7292a1,x,.149,zz,(x2-x1)/22*1.03,.029,.076*s):mesh(env.scene,'ell',0x678293,x,.157,zz,.167*s,.029,.093*s);
        pieces.push(shadow);
    }
    env.tick.push((t,f)=>{
        const limit=advance(t,f);
        for(const obj of pieces)obj.visible=limit>obj.position.x;
    });
}
function wildGeese(env,n=5,height=8,sign=1){
    for(let i=0;i<n;i++){
        const wing=Math.ceil(i/2),j=i%2?1:-1;
        const bird=put(env.scene,animal('wildgoose'),0,0,0,1.3-wing*.038,sign<0?PI-.29:.29);
        env.tick.push((t,f)=>{
            bird.position.set(sign*(cycle(t*1.73+19,50)-25-wing*1.28),height+sin(t*.39+i*.19)*.62+wing*j*.42,-7-1.41*wing*j);
            bird.rotation.z=.08*sin(t*.83+i*.51);
            bird.userData.tick(t+.23*i);
        });
    }
}
function grit(env,mode='sand'){
    const {scene,rand,snow}=env;
    const a=brush(scene);
    const desert=mode==='sand';
    for(let i=0;i<305;i++){
        let x=(rand()-.5)*46,z=(rand()-.5)*24;
        if(Math.abs(z)<3&&rand()<.78)continue;
        let h=ground(x,z),s=.064+rand()**2*.56;
        if(rand()<.51){
            a.dot(x,h,z,s,.48*s,.61*s,snow?0x788594:desert?0x905a37:0x706551,.14);
            if(snow)a.dot(x-.02,h+s*.136,z,s*.91,s*.4,s*.63,0xecfbff);
        }else{
            for(let j=0;j<5;j++){
                let d=rand()*.31-.155;
                a.tri([x-.028,h,z+d],[x+.027,h,z+d],[x+d*2-.066,h+s*(.54+rand()*.68),z-d*.13],j%2?0xb08047:0xd7ae65);
            }
        }
    }
    a.finish();
}
function wind(env,color=0xf4d194,count=50){
    const data=new Float32Array(count*6);
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(data,3));
    const m=new T.LineBasicMaterial({color,transparent:true,opacity:.38,depthWrite:false});
    const gust=new T.LineSegments(geom,m);gust.frustumCulled=false;env.scene.add(gust);
    env.tick.push((t,f)=>{
        for(let i=0;i<count;i++){
            const x=20-cycle(17*i+t*(5+1.48*sin(i*.19)),40),z=9*sin(i*.31),y=.27+Math.abs(sin(t*.21+i*.731))**3*1.61;
            data.set([x,y,z,x-.42-.7*(i%3),y+.06*cos(i+t),z+.13],i*6);
        }
        geom.attributes.position.needsUpdate=true;
    });
}
// The river follows a winding bed down from the far hills. Surface streaks run downstream.
function river(env,route,wide){
    const path=new T.CatmullRomCurve3(route.map(([x,z])=>pt(x,0,z)));
    const sample=(u,d)=>{
        const v=path.getPointAt(u),dir=path.getTangentAt(u);
        const x=v.x-dir.z*d,z=v.z+dir.x*d;
        return [x,ground(x,z)+.185,z];
    };
    const a=brush(env.scene);
    let prev;
    for(let i=0;i<=174;i++){
        const u=i/174,w=wide*(.23+.77*u);
        const row=[-1,-.88,-.52,.12,.7,.93,1].map(k=>sample(u,k*w));
        if(prev)for(let j=1;j<7;j++){
            const c=[0,0xdeba70,0x83b3b1,0x548f99,0x608e97,0x87b5ae,0xe2c484][j];
            a.tri(row[j],row[j-1],prev[j],c);a.tri(prev[j],row[j-1],prev[j-1],c,1.064);
        }
        prev=row;
    }
    a.finish();
    const streak=new T.BufferGeometry(),pos=new Float32Array(6*110);
    streak.setAttribute('position',new T.BufferAttribute(pos,3));
    const ripples=new T.LineSegments(streak,new T.LineBasicMaterial({color:0xffeab9,transparent:true,opacity:.68}));ripples.frustumCulled=false;
    env.scene.add(ripples);
    env.tick.push(t=>{
        for(let i=0;i<110;i++){
            const u=cycle(i*.319+t*.013,.99),d=sin(i*.472)*wide*(.18+u*.556);
            const A=sample(u,d),B=sample(u+.007,d);A[1]+=.059;B[1]+=.059;
            pos.set([...A,...B],i*6);
        }
        streak.attributes.position.needsUpdate=true;
    });
}
function drum(env,x,z,s){
    const p=group(env.scene,x,ground(x,z),z,s,-.25);
    attached(env,x,z,1.1*s);
    for(const e of [-1,1]){
        line(p,[.74*e,0,-.408],[.66*e,1.17,0],.081,wood);
        line(p,[.74*e,0,.464],[.66*e,1.17,0],.081,wood);
        line(p,[.801*e,1.02,0],[.44*e,1.02,0],.057,gilt);
    }
    line(p,[.7,.47,0],[-.7,.47,0],.061,wood);
    const drum=mesh(p,new T.CylinderGeometry(.571,.571,.82,24),rust,0,1.016,0);drum.rotation.x=PI*.5;
    for(const e of [-1,1]){
        const skin=mesh(p,new T.CylinderGeometry(.56,.56,.036,24),linen,0,1.016,e*.412);skin.rotation.x=PI*.5;
        for(let i=0;i<16;i++)ball(p,gilt,.508*sin(i*PI/8),1.016+.508*cos(i*PI/8),e*.439,.022,.022,.021)
    }
    line(p,[.66,1.017,0],[.886,1.29,.747],.048,wood);
    ball(p,gilt,.886,1.29,.747,.067,.067,.067)
    const stick=group(p,.886,1.29,.747);
    line(stick,[0,0,0],[-.73,-.138,-.17],.039,leather);
    ball(stick,scarlet,-.73,-.138,-.17,.123,.123,.132)
    env.tick.push((t,f)=>{
        const a=Math.abs(sin(t*1.32))**.42;
        stick.rotation.y=.61*a-.045;
        stick.rotation.z=-.55*a;
    });
}
function pipa(env,x,z,s){
    const p=group(env.scene,x,ground(x,z),z,s,-.33);p.rotation.z=-.2;
    for(let e of [-1,1])line(p,[e*.28,-.03,-.17],[0,.71,-.15],.025,leather);
    ball(p,0x7e4125,0,.537,0,.43,.523,.167)
    ball(p,0xd69c50,0,.537,.071,.39,.496,.116)
    line(p,[0,.71,0],[0,1.231,0],.269,0xcd8b4a);
    line(p,[0,.82,0],[0,1.833,0],.085,0xa66429);
    box(p,0x573227,0,.37,.202,.36,.057,.035);
    for(let j=0;j<6;j++)box(p,0x633621,0,1.085+j*.098,.106,.193,.017,.017);
    for(let j=0;j<4;j++){
        line(p,[(j-1.5)*.048,.37,.219],[(j-1.5)*.018,1.771,.137],.006,linen);
        line(p,[0,1.519+.098*j,0],[(j%2?1:-1)*.199,1.5+.098*j,0],.029,black);
    }
    attached(env,x,z,.471*s);
    env.tick.push(t=>p.rotation.z=-.204+.018*sin(t*2.3));
}
function wineTable(env){
    const p=group(env.scene,-1.93,.14,4.5,1.52,.17);
    attached(env,-1.93,4.5,2.72,1.04);
    box(p,leather,0,.638,0,2.45,.123,1.097);
    box(p,0xaa532a,0,.719,0,2.514,.069,1.138);
    for(const e of [-1,1])for(const j of [-1,1])box(p,leather,.97*e,.33,j*.357,.129,.66,.124);
    const jug=group(p,-.782,.744,-.206);
    ball(jug,0x6a3525,0,.338,0,.28,.338,.28)
    line(jug,[0,.531,0],[0,.753,0],.122,leather);
    line(jug,[0,.739,0],[0,.789,0],.163,gilt);
    curve(jug,[[-.108,.644,0],[-.372,.603,0],[-.306,.309,0],[-.247,.289,0]],.043,gilt);
    const color=0x92e0b7;
    const cup=group(p,.241,.754,0,1.23);
    line(cup,[0,0,0],[0,.033,0],.176,color);
    line(cup,[0,.029,0],[0,.36,0],.06,color);
    mesh(cup,new T.CylinderGeometry(.253,.082,.27,24),color,0,.427,0);
    line(cup,[0,.552,0],[0,.574,0],.258,gilt);
    const wine=mesh(cup,new T.CylinderGeometry(.209,.208,.012,24),0x8b1734,0,.579,0,1,1,1,true);
    const shine=glow(cup,.19,.58,.022,.773,0xffffb0);
    for(let i=0;i<21;i++){
        const a=2.39*i;
        ball(p,i%3?0x472745:0x794674,.838+.068*Math.sqrt(i)*cos(a),.833+.115*(1-i/21),.082+.061*Math.sqrt(i)*sin(a),.087,.085,.084)
    }
    env.tick.push((t,f)=>{
        const ripple=fade(f,.122,.337)*(1-fade(f,.49,.761));
        wine.rotation.z=(.012+.104*ripple)*sin(t*8.7);shine.material.opacity=.61+.36*sin(t*4.9);
    });
}
function distantSnow(env){
    for(const [x,z,w,d,h] of [[-20,-28,19,14,12],[-12,-32,16,12,16],[-4,-32,14,14,13],[15,-35,12,13,10]]){
        mound(env,x,z,w,d,h,0x516376,1.02);
        const top=mound(env,x,z,w*.431,d*.431,h*.45,0xf9ffff,1.098);
        top.position.y=h*.556;
    }
}
function drumLetter(env){
    const o=group(env.scene,-1.23,.146,3.14,1.72,.46);
    box(o,wood,0,.681,0,1.92,.101,1.206);
    for(const e of [-1,1])for(const j of [-1,1])box(o,leather,.841*e,.319,.485*j,.081,.657,.084);
    box(o,linen,.108,.745,.127,1.07,.018,.737);
    const a=brush(o);
    for(let i=0;i<7;i++)for(let j=0;j<6;j++){
        const x=-.311+i*.128,z=-.121+j*.088;
        a.log([x,.761,z],[x+.05,.761,z+.038],.008,.007,black);
        a.log([x,.761,z+.037],[x+.051,.761,z],.008,.007,black);
    }
    a.finish();
    line(o,[-.711,.74,-.25],[-.711,1.319,-.25],.063,scarlet);
    const light=glow(o,-.711,1.39,-.25,1.2,0xffba56);
    ball(o,0xffdb73,-.711,1.39,-.25,.038,.106,.038,true)
    env.tick.push(t=>light.material.opacity=.69+.23*sin(t*5.7));
    attached(env,-1.23,3.14,2.256);
}

export function frontier(env){
    const {scene,seed,tick,rand,snow}=env;
    grit(env,snow?'snow':'sand');
    if([36,50,52,61,77,85,89].includes(seed))wind(env,seed===61?0xbcd1ea:0xffd784,seed===50?141:42);
    switch(seed){
    case 35:{ // 秦时明月汉时关
        fort(env,1,-8.4,.207,-.095,true);
        pennant(env,-5.361,.18,-4,8.5);
        beacon(env,10,-7,1.146);
        const guard=human(env,'guard',-.816,2,1.955,.52);
        const patrol=mount(env,'soldier',-4,-2,1.135);
        tick.push((t,f)=>{
            guard.rotation.y=.64+.83*fade(f,.33,.73);
            patrol.locate(t,-8+17*f,-2.26+.4*sin(f*PI),-.055,true,.65);
        });break;
    }
    case 36:{ // 葡萄美酒夜光杯
        camp(env,-6,-4,1.76);camp(env,7,-9,1.74);
        pennant(env,5.164,.14,-3,6.35);
        fire(env,-5,1.6,1.18);
        human(env,'wine',-1.713,1.592,1.761,-1.04);
        wineTable(env);pipa(env,-4.231,3.29,1.66);
        const h=mount(env,'soldier',4.3,-.36,1.432,PI-.27);
        tick.push((t,f)=>h.locate(t,5.02-2.81*fade(f,.18,.588),-.36,PI+.21,f>.2&&f<.555,.37));break;
    }
    case 42:{ // 轻骑逐雪
        camp(env,-9,-7,1.59);camp(env,-14,-6,1.366);fire(env,-7,-3,1.36);
        wildGeese(env,6,7.16);
        const target=mount(env,'rider',6,-7,.744,.418);
        const riders=[0,1,2].map((n)=>mount(env,'soldier',-2-4*n,-n*2,1.724-.233*n));
        const bow=group(riders[0].m,-.28,1.933,.44,1.1,.064);
        const bowpath=[[-.881,.51,.084],[-.658,.136,0],[0,.057,.016],[.395,.17,-.007],[.65,.571,0]];
        curve(bow,bowpath,.043,leather);line(bow,bowpath[0],bowpath[4],.009,linen);
        curve(bow,bowpath.map(([x,y,z])=>[x,y+.043,z]),.027,0xebf7ff);
        line(bow,[-.861,-.352,0],[.334,-.186,0],.048,black);
        line(bow,[-.861,-.301,0],[.334,-.135,0],.037,0xeff9ff);
        line(bow,[.317,-.247,0],[.301,-.088,0],.042,gilt);
        tick.push((t,f)=>{
            target.locate(t,4+18*f,-6-7*f,.385,true,1.2);
            riders.forEach((m,i)=>{
                const q=fade(f,.18+.083*i,.97);
                m.locate(t,-2.82-3.55*i+18.2*q,1.92-i*2.046-4.39*q,.242,q>.001,1.14);
            });
        });break;
    }
    case 50:{ // 长云暗雪山
        distantSnow(env);fort(env,5,-9,.153,-.287);
        mound(env,-9,-8,8,5,2.17,0xb89458,1.92);
        pennant(env,-4.79,.14,-1,7.391);
        const sentry=human(env,'guard',-.521,1.4,2.454,.658);
        const light=glow(sentry,.093,1.387,.304,1.447,0xffcb65);
        haze(env,-9,8.14,-19,12,3.037,0x2b3b50,.31,11.5);
        const warrior=mount(env,'soldier',7,-3.15,1.145);
        tick.push((t,f)=>{
            sentry.rotation.y=.5+.772*fade(f,.237,.851);
            light.material.opacity=.1+.851*Math.pow(Math.max(0,sin(1.45*t)),9);
            warrior.locate(t,8-7.39*f,-2.936,PI+.047,true,.51);
        });break;
    }
    case 52:{ // 黄河自云间来
        for(const [x,z,s,h] of [[-17,-14,9,14],[-8,-17,8,12],[-1,-23,7,15],[16,-15,9,12],[10,-24,8,10]])mound(env,x,z,s,s*.68,h,0x965939,.91);
        river(env,[[8,-32],[5,-21],[-2,-12],[-5,-6],[-4,-2],[-6,2],[-14,6],[-24,11]],2.69);
        fort(env,5.32,-6,.128,-.293);
        pennant(env,7.84,.175,-4,4.87);
        const flute=human(env,'flute',.36,2.62,1.903,.544);
        tree(env,'dead',-10.11,-2.5,5.43);
        tick.push((t,f)=>flute.rotation.y=.66+.145*sin(.53*t));break;
    }
    case 61:{ // 金络脑，踏清秋
        for(let i=0;i<9;i++)mound(env,-23+6*i,-11-4*rand(),9,6,2.665+2*rand(),0x9aa6bb,1.978);
        const horse=mount(env,'horse',-.8,.95,2.282,-.06);
        const bridle=horse.m.children[0].children.find(m=>m.isGroup);
        const gold=bridle?group(bridle,-.56,-1.41,0):group(horse.m);
        for(const sign of [-1,1]){
            curve(gold,[[.89,2.227,sign*.131],[1.028,2.051,sign*.162],[1.312,1.871,sign*.144],[1.35,1.776,sign*.141]],.025,0xffc357);
            ball(gold,gilt,1.346,1.793,sign*.158,.057,.062,.037)
        }
        const shine=glow(gold,1.338,1.821,.191,.977,0xffda66);
        tick.push((t,f)=>{
            const gallop=fade(f,.314,.956);
            horse.locate(t,-4.573+13.336*gallop,.84-.39*gallop,.039,gallop>.003&&gallop<.995,1.14);
            gold.visible=f>.146;
            shine.material.opacity=(.62+.36*sin(t*3.9))*(1-fade(f,.286,.648));
        });break;
    }
    case 70:{ // 芦管声，齐望乡
        fort(env,-3.422,-8.91,.166,.253,true);
        beacon(env,10,-9,.883);
        const player=human(env,'flute',-2.733,2,1.835,-.24);
        const guards=[human(env,'guard',2.255,1.84,1.715,PI),human(env,'guard',5.297,-.579,1.402,PI),human(env,'guard',-6.925,-.87,1.456,0)];
        tick.push((t,f)=>{
            player.rotation.y=-.29+.12*sin(t*.56);
            guards.forEach((g,i)=>g.rotation.y=blend(i===2?0:PI,1.18,fade(f,.252+.078*i,.615+.091*i)));
        });break;
    }
    case 77:{ // 马上相逢，无纸笔
        for(let j=0;j<7;j++)mound(env,-20+7*j,-10-rand()*8,8,6,1.86+rand()*3.61,j%2?0xc68c54:0xd9a45e,1.81);
        const one=mount(env,'rider',-6,1.493,1.67),two=mount(env,'soldier',6,-1.126,1.464,PI);
        tick.push((t,f)=>{
            const enter=fade(f,.02,.325),out=fade(f,.648,.999),move=enter>.015&&enter<.992||out>.012&&out<.983;
            one.locate(t,-8.62+6.82*enter+10.83*out,1.492-.38*enter+.68*out,blend(.112,-.147,out),move,.76);
            two.locate(t,8.67-6.69*enter-11.8*out,-1.31-.879*out,PI+.063,move,.813);
        });break;
    }
    case 85:{ // 长河、孤烟、单车
        for(let j=0;j<7;j++)mound(env,-18+j*6,-25,8,7,2.91+rand()*2.68,0xc19157,1.86);
        river(env,[[17,-28],[11,-16],[5,-10],[2,-7],[-3,-6],[-15,-5],[-28,-3]],1.188);
        haze(env,-5.431,.214,-1.912,.853,12.96,0x3e302a,.53,.111);
        fire(env,-5.431,-1.912,.48);
        wildGeese(env,4,7.716,-1);
        const coach=mount(env,'coach',.816,2.663,1.262,-.058);
        tick.push((t,f)=>coach.locate(t,-5.31+14.553*f,2.862-.84*f,.072,true,.724));break;
    }
    case 89:{ // 金甲、重鼓、易水红旗
        fort(env,-1.15,-9.22,.205,-.05,true);
        drum(env,5.377,3.37,1.736);
        pennant(env,-5.46,.172,-1.674,8.55);pennant(env,7.499,.18,-2.472,6.24);
        const rider=mount(env,'soldier',-3.58,.883,1.567);
        human(env,'guard',2.613,1.91,1.644,.25);
        const glint=glow(rider.m,.036,2.097,.287,1.534,0xffdf68,1);
        haze(env,-7,7.18,-8.46,9.782,3.13,0x171b2b,.412,10.761);
        tick.push((t,f)=>{
            rider.locate(t,-5.976+6.46*fade(f,.071,.732),.772,.038,f>.093&&f<.65,.709);
            glint.material.opacity=.134+.859*Math.pow(Math.max(0,cos(t*1.991)),6);
        });break;
    }
    case 97:{ // 雪泥里的炭车
        fort(env,1.68,-7.642,.159,.098);
        tree(env,'dead',-8.78,-2.898,7.04);tree(env,'snow',10.866,-2.548,5.94);
        const ox=mount(env,'oxcart',0,1.066,1.594),elder=human(env,'walk',-3,2.53,1.348,-.01);
        const riders=[mount(env,'soldier',6,-2.29,1.145,PI),mount(env,'rider',9.245,-3.286,1.116,PI)];
        const coat=riders[0].m.children[0].children.find(a=>a.isMesh&&a.position.y>1.5);
        if(coat){
            const color=coat.geometry.attributes.color,tint=new T.Color(0xde9b32);
            for(let i=0;i<color.count;i++)if(color.getZ(i)>color.getX(i)*1.6&&color.getZ(i)>.029)color.setXYZ(i,tint.r,tint.g,tint.b);
        }
        const at=f=>-3.375+5.29*fade(f,0,.398)+3.66*fade(f,.752,.995);
        for(let s of [-1,1])tracks(env,-10,3,1.068+1.211*s,1.49,(t,f)=>at(f)-4.07,true);
        tick.push((t,f)=>{
            const leader=at(f),taking=fade(f,.734,.989);
            ox.locate(t,leader,1.068-2.551*taking,.51*taking,f<.384||f>.777,.651);
            elder.position.x=-6.77+5.29*fade(f,0,.398);elder.rotation.y=.68*taking;
            riders.forEach((r,i)=>r.locate(t,9.37+3*i-5.59*fade(f,.233,.601)+3.55*taking,-1.797-i*2.097,PI-2.775*fade(f,.615,.761),f>.238&&f<.578||f>.743,.728));
        });break;
    }
    case 102:{ // 戍鼓、孤雁、家书
        fort(env,-2.851,-10.58,.155,.19);
        wildGeese(env,1,7.321,-1);
        drum(env,4.157,.025,1.964);
        human(env,'scholar',-1.07,1.093,1.612,.611);
        drumLetter(env);
        tree(env,'dead',-8.637,-2.148,7.818);
        fire(env,-4.665,-2.235,.833);break;
    }
    case 104:{ // 蓝关雪阻
        distantSnow(env);
        fort(env,5.891,-6.57,.178,-.422);
        for(const [x,z,s] of [[-9,-1.836,9.119],[-12.11,-3.566,6.62],[8.58,1.631,6.37],[11.265,-2,8.668]])tree(env,'snow',x,z,s);
        for(let j=0;j<9;j++)mound(env,3.88+rand()*3,-3.135+rand()*7,2.12+rand()*1.791,2.289,1.168+rand()*1.652,0xe6f4ff,1.896);
        haze(env,-12,6.14,-12,12.7,2.74,0xc2d4db,.19,15);
        const traveler=mount(env,'rider',-.627,1.38,1.89);
        tick.push((t,f)=>{
            const up=fade(f,.021,.418),back=fade(f,.55,.696);
            traveler.locate(t,-4.184+4.75*up-.87*back,1.45,.031,up<.921||back>.017&&back<.942,.41);
            traveler.m.rotation.z=.084*sin(PI*back);
        });break;
    }
    case 108:{ // 东门送客，雪路蹄痕
        distantSnow(env);
        fort(env,-9.773,-6.162,.166,.248);
        pennant(env,-5.224,.163,-2,7.367,true);
        tree(env,'white',-9.72,.11,7.976);tree(env,'snow',8.834,-3.978,7.833);
        tree(env,'snow',10.858,-1.468,9.76);
        mound(env,12.797,-1.181,6.178,3.837,4.546,0xe9f2f7,1.62);
        const last=mount(env,'rider',-1.567,1.73,1.623);
        const farewell=human(env,'scholar',-4.841,1.799,1.753,.067);
        const x=f=>-1.61+16.856*fade(f,.098,.952),bend=x=>-7.413*fade(x,2.34,13.752);
        tracks(env,-1.725,10.037,1.735,1.612,(t,f)=>x(f)-1.23,false,p=>bend(-1.725+p*11.762));
        tick.push((t,f)=>{
            const X=x(f),z=1.735+bend(X);
            last.locate(t,X,z,.031+.779*fade(X,2.2,8.44),f>.106,.65);
            farewell.rotation.y=.079+.57*fade(f,.31,.831);
        });break;
    }
    }
}
