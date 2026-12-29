import * as T from 'three';
import {put,mesh,group,box,ball,line,curve,brush,glow,shade,ring,pt,sin,cos,PI,tau,fade,cycle} from './nature.js';
import {tree,lotus} from './grove.js';
import {person} from './cast.js';
import {animal} from './fauna.js';

const lacquer=0x672f27,wood=0x683d2e,edge=0x3a2523,gilt=0xe6ae54,ivory=0xffe7bd,
    scarlet=0xb73d2c,pale=0x91c3be,jade=0x458888,ink=0x172736,tan=0xb88749;
const palette={
    8:[0x66473b,0x8e6951,0x493835,0x657e8e],
    34:[0x7c454b,0x955951,0x3c2b47,0xb8647c],
    48:[0x925e40,0xcf925b,0x58331f,0xffbc74],
    74:[0x534345,0x80645c,0x382935,0x4c8d9a],
    82:[0x842b21,0xa54725,0x3d1a1b,0xb53526],
    91:[0x4f5266,0x8c706c,0x493647,0xcac9d5],
    107:[0x592a30,0x794047,0x382334,0xcd6b72]
};

// Static woodwork, vessels and furnishings share one vertex-colour draw call.
function join(parent){
    parent.updateMatrixWorld(true);
    const inv=parent.matrixWorld.clone().invert(),m=new T.Matrix4(),p=pt(),positions=[],colors=[],inks=[];
    parent.traverse(o=>{
        if(!o.isMesh)return;
        m.multiplyMatrices(inv,o.matrixWorld);
        const geo=o.geometry,q=geo.getAttribute('position'),ix=geo.getIndex(),color=o.material.color;
        const num=positions.length/3;
        for(let j=0;j<q.count;j++){
            p.fromBufferAttribute(q,j).applyMatrix4(m);positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);
        }
        if(ix)for(let j=0;j<ix.count;j++)inks.push(ix.getX(j)+num);
        else for(let j=0;j<q.count;j++)inks.push(j+num);
        if(geo.type==='TubeGeometry'||geo.type==='TorusGeometry'||geo.type==='CylinderGeometry'&&geo.parameters.radialSegments!==8)geo.dispose();
    });
    parent.clear();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(inks);g.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mesh(parent,g,mat);
}
function radial(p,c,x,y,z,rt,rb,h,n=20){return mesh(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z)}
function hoop(p,c,x,y,z,r,w){return mesh(p,new T.TorusGeometry(r,w,6,32),c,x,y,z)}
function actor(env,p,kind,x,z,s,a,opacity=false){
    const g=put(p,person(kind),x,.016,z,s,a);
    const mats=new Map();
    if(opacity)g.traverse(o=>{
        if(!o.material)return;
        if(!mats.has(o.material)){
            const m=o.material.clone();m.transparent=true;m.depthWrite=false;m.opacity=0;mats.set(o.material,m);
        }
        o.material=mats.get(o.material);
    });
    env.tick.push((t,f)=>{
        g.userData.tick(t);
        if(opacity){
            const alpha=.64*fade(f,.28,.81);g.visible=alpha>.01;
            for(const m of mats.values())m.opacity=alpha;
        }
    });
    if(!opacity)shade(env,x,z,s*.57,s*.35,.746);
    return g;
}
function curtain(env,p,x,z,height,w,c,opacity=.8,breeze=1){
    const cloth=new T.PlaneGeometry(1,1,24,17);
    const mat=new T.MeshLambertMaterial({color:c,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:false});
    const panel=mesh(p,cloth,mat,x,0,z);
    const point=cloth.getAttribute('position'),uv=cloth.getAttribute('uv');
    panel.frustumCulled=false;
    env.tick.push(t=>{
        for(let i=0;i<point.count;i++){
            const u=uv.getX(i),h=uv.getY(i),f=1-h;
            const b=sin(u*30+t*.86-h*2.4),s=sin(f*4.6+t*1.42+u*1.39);
            const wv=w*(1-.22*sin(PI*h));
            point.setXYZ(i,(u-.5)*wv+f*breeze*s*.61,height-f*(height-.28)+f*.062*b,
                b*(.13+.064*f)+breeze*f*.28*cos(t*1.57+u*3+h*2));
        }
        point.needsUpdate=true;cloth.computeVertexNormals();
    });
    return panel;
}
function candle(env,p,x,y,z,s=1,drip=false){
    const holder=group(p,x,y,z,s),a=group(holder);
    radial(a,wood,0,.082,0,.243,.376,.16);
    radial(a,gilt,0,.165,0,.192,.245,.044);
    radial(a,edge,0,.39,0,.095,.157,.427);
    radial(a,gilt,0,.57,0,.217,.109,.09);
    radial(a,tan,0,.674,0,.391,.181,.136);
    radial(a,gilt,0,.748,0,.398,.39,.033);
    radial(a,scarlet,0,1.123,0,.141,.184,.749);
    radial(a,0xfac980,0,1.51,0,.14,.138,.066);
    line(a,[0,1.522,0],[.014,1.646,0],.019,edge);
    for(let i=0;i<5;i++){
        const k=i*1.41;
        line(a,[.149*cos(k),1.506,.15*sin(k)],[.18*cos(k),1.431-.198*sin(i*1.27)**2,.183*sin(k)],.028,0xd97043);
    }
    join(a);
    const flame=group(holder,0,1.576,0);
    ball(flame,0xff8a29,0,.136,0,.1,.196,.097,true);
    ball(flame,0xfff4be,0,.11,.04,.081,.155,.079,true);
    mesh(flame,new T.ConeGeometry(.092,.299,10),0xffcc62,0,.328,0,1,1,1,true);
    const halo=glow(holder,0,1.813,.02,3.31,0xff9445,.81);
    const lamp=put(holder,new T.PointLight(0xffa048,17,10*s,1.35),0,1.978,.089);
    const drop=drip?ball(holder,0xffbc6c,.072,1.46,.159,.051,.09,.053):null;
    env.tick.push((t,f)=>{
        const life=.922+.117*sin(t*7.83+x)+.076*cos(t*11.42-y);
        const k=env.seed===34?1-.69*f:1;
        flame.scale.set(1,life*k,1);flame.rotation.z=.27*sin(t*3.73)+.13*sin(t*7.39);
        halo.material.opacity=.81*life*k;lamp.intensity=17*life*k*s;
        if(drop){
            let v=cycle(t*.43);
            drop.position.y=1.47-.665*v**1.78;
            drop.position.z=.149+v*.061;
            drop.scale.y=.045+v*.118;
        }
    });
    return holder;
}
function lantern(env,p,x,y,z,s){
    const root=group(p,x,y,z,s),q=group(root,0,-1.514);
    const a=group(root);
    line(a,[0,0,0],[0,-.883,0],.029,gilt);
    for(let side of [-1,1]){
        radial(a,edge,0,-1.523+side*.599,0,.344,.344,.123,12);
        radial(a,gilt,0,-1.523+side*.664,0,.317,.317,.041,12);
    }
    for(let i=0;i<9;i++){
        const k=i*tau/9;
        curve(a,[[.32*cos(k),-.921,.32*sin(k)],[.574*cos(k),-1.53,.574*sin(k)],[.327*cos(k),-2.123,.327*sin(k)]],.024,wood);
    }
    line(a,[0,-2.16,0],[0,-2.511,0],.023,gilt);
    ball(a,scarlet,0,-2.66,0,.094,.291,.094);
    join(a);
    ball(q,env.seed===82?0xfc5722:0xffc765,0,0,0,.557,.699,.557,true);
    const light=glow(q,0,0,.24,3.76,0xff8828,.694);
    env.tick.push(t=>{
        root.rotation.z=.081*sin(t*1.42+x)+.027*cos(t*2.09+z);
        light.material.opacity=.65+.068*cos(t*4.53+x);
    });
}
function desk(p,x,z,w,d,h=1.16){
    const a=group(p,x,0,z);
    box(a,edge,0,h-.186,0,w-.125,.18,d-.13);
    box(a,wood,0,h-.065,0,w,.13,d);
    box(a,gilt,0,h-.145,0,w-.033,.036,d-.034);
    for(let s of [-1,1]){
        for(let k of [-1,1]){
            const u=s*(w*.5-.252),v=k*(d*.5-.231);
            box(a,lacquer,u,h*.435,v,.178,h*.865,.172);
            box(a,tan,u,.138,v,.184,.05,.195);
            line(a,[u,h-.58,v],[u-.38*s,h-.22,v],.088,wood);
        }
        box(a,wood,s*(w*.5-.262),.069,0,.338,.13,d-.01);
    }
    return group(a,0,h,0);
}
function scroll(p,x,z,w=1.5,d=.76){
    const q=group(p,x,.016,z,1,-.19);
    box(q,ivory,0,.026,0,w,.031,d);
    for(const s of [-1,1]){
        line(q,[w*s*.5,.093,-d*.62],[w*s*.5,.093,d*.62],.039,wood);
        line(q,[w*s*.5,.093,-d*.5],[w*s*.5,.093,d*.5],.092,ivory);
    }
    for(let i=-4;i<5;i++)for(let j=0;j<5;j++)if((i*j)%4!==1){
        box(q,i===-4?redInk:ink,i*w*.083,.045,-d*.35+d*.139*j,.048,.006,.053);
    }
}
const redInk=0x9c2920;
function vessel(p,x,z,s,c){
    const a=group(p,x,.01,z,s);
    radial(a,c,0,.252,0,.383,.227,.49,14);
    radial(a,c,0,.648,0,.142,.383,.311,14);
    radial(a,c,0,.912,0,.175,.142,.222,14);
    radial(a,gilt,0,1.031,0,.19,.181,.042);
    for(let i of [-1,1])radial(a,gilt,0,.45+i*.032,0,.377,.377,.027);
    radial(a,ink,0,1.053,0,.15,.15,.003);
    return a;
}
function flowerJar(p,x,z,s){
    const a=vessel(p,x,z,s,pale);
    for(let i=0;i<4;i++){
        const dx=sin(i*2.3+.9),h=1.93+.22*i;
        curve(a,[[0,.97,0],[dx*.33,h-.48,.06],[dx*.64,h,cos(i)*.241]],.018,wood);
        for(let j=0;j<3;j++){
            const x=dx*(.617-.174*j),y=h-.233*j,z=cos(i)*.175;
            ball(a,0x257971,x,y-.083,z,.159,.049,.098).rotation.z=dx*.39;
            for(let k=0;k<5;k++)ball(a,i%2?0xe68487:0xf2d4b4,x+.059*cos(k*tau/5),y+.071*sin(k*tau/5),z+.048,.065,.067,.057);
            ball(a,gilt,x,y,z+.11,.036,.038,.034);
        }
    }
}
function screen(p,x,z,w,h,clr,frame=wood,n=3){
    const g=group(p,x,0,z);
    const u=w/n;
    for(let i=0;i<n;i++){
        const q=group(g,(i-(n-1)/2)*u*.938,0,0,1,(i%2?1:-1)*.336);
        box(q,frame,0,h*.5,0,u,.985*h,.165);
        box(q,gilt,0,h*.5,.091,u-.124,h-.319,.031);
        box(q,clr,0,h*.5,.114,u-.188,h-.394,.028);
        for(let j=0;j<5;j++){
            const x0=-u*.38+j*.155*u;
            const x1=x0+.171*u,v=sin(2.11*i+1.9*j);
            line(q,[x0,h*(.42+.082*v),.146],[x1,h*(.442+.086*sin(i*2.11+(j+1)*1.9)),.146],.03,0x49837f);
            line(q,[x0,h*(.33+.047*v),.146],[x1,h*(.341+.045*sin(i*2.11+(j+1)*1.9)),.146],.028,0x697b70);
        }
        ball(q,tan,u*.173,.699*h,.149,u*.099,u*.099,.026);
    }
}
function deck(env){
    const {scene,seed,rand}=env;
    const [w1,w2,w3,accent]=palette[seed];
    const home=group(scene,0,.716,0),furn=group(home);
    const step=.766;
    // Broad planks and narrow gold inlay around the sill.
    box(furn,w3,0,-.218,6.52,38,.381,23);
    for(let j=0;j<30;j++){
        let z=-4.51+j*step;
        box(furn,new T.Color(w2).lerp(new T.Color(w3),.27+.21*rand()),0,-.035,z,38,.063,step-.014);
        for(let i=0;i<3;i++)box(furn,w3,rand()*21-10.5,-.001,z+(rand()-.5)*step,rand()*4+1,.002,.008);
    }
    const palace=seed===82,width=seed===48?6.13:seed===34||seed===91?7.69:6.71;
    const h=seed===48?8.97:seed===34?12.37:11.5;
    for(let s of [-1,1]){
        const x=s*width;
        const column=group(furn,x,0,-4.1);
        radial(column,w1,0,h*.5,0,.31,.368,h,16);
        radial(column,ink,0,.22,0,.54,.577,.42,12);
        for(let j of [.462,.658,h-1.1,h-.908]){
            radial(column,gilt,0,j,0,.405,.405,.084,16);
            radial(column,w3,0,j+.079,0,.422,.422,.063,16);
        }
        for(let j=0;j<4;j++)box(column,j%2?w2:jade,0,h-.82+.191*j,0,.96+j*.53,.18,1.03+j*.16);
        box(furn,accent,s*(width+5.08),h*.5,-4.29,9.81,h,.168);
        for(let j=0;j<16;j++)box(furn,w3,s*(width+.62+j*.566),h*.5,-4.148,.076,h,.137);
        for(let j=0;j<9;j++)box(furn,w1,s*(width+5.01),1.07+j*.98,-4.117,9.75,.116,.111);
        for(let j=0;j<4;j++){
            box(furn,w1,s*(width+1.2+j*2.15),1.043,-3.974,2.05,2.09,.209);
            box(furn,w3,s*(width+1.2+j*2.15),1.043,-3.826,1.776,1.803,.1);
        }
        if(seed!==48&&seed!==82)curtain(env,home,s*(width-.081),-3.62,h-.255,seed===91?2.51:1.73,accent,seed===91?.49:.86,seed===91?1.23:.503);
        const top=(seed===34||seed===91)?h-1.67:h-.872;
        if(palace||seed===91||seed===107||(seed===8&&s>0)||(seed===34&&s<0))lantern(env,home,s*(width-1.476),top,-2.331,seed===34?1.095:.97);
        if(seed!==74){
            tree(env,seed===48?'peach':seed===107?'plum':seed===82?'pine':'bamboo',s*(width+.036),-9.03,seed===91?6.23:5.193);
            tree(env,seed===48?'green':seed===34?'white':'pine',s*10.83,-16.72,6.153);
        }
    }
    for(let i=0;i<4;i++)box(furn,[gilt,w3,jade,w1][i],0,h-.282+i*.163,-3.925,32,.145,.891);
    for(let i=-6;i<=6;i++){
        const x=width*i/6;
        if(seed!==48||Math.abs(i)>2){
            box(furn,w1,x,.644,-4,.088,1.27,.086);
            if(i%2===0){
                box(furn,w1,x,.658,-4,.174,1.342,.186);
                ball(furn,gilt,x,1.373,-4,.139,.137,.142);
            }
        }
    }
    if(seed===48){
        for(const s of [-1,1])box(furn,w1,s*width*.658,1.19,-4,width*.681,.119,.153);
    }else{
        box(furn,w1,0,1.203,-4,width*2,.124,.182);
        box(furn,gilt,0,1.079,-4,width*2,.029,.152);
        box(furn,w1,0,.319,-4,width*2,.092,.146);
    }
    return {home,furn};
}

// A moving patch of reflected moonlight, broken by the fretwork of the window.
function frost(env,home,x,z,w,d,angle,day=false){
    const root=group(home,x,.009,z,1,angle);
    const sheen=new T.MeshBasicMaterial({color:day?0xffcc71:0xa1cfff,transparent:true,opacity:.31,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    const g=brush(root),n=day?5:7;
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
        const x0=w*(i/n-.5),x1=x0+w/n-.074;
        const a=d*(j/4-.5),b=a+d*.25-.079;
        g.tri([x0,0,a],[x1,0,a],[x1,0,b],ivory);
        g.tri([x0,0,a],[x1,0,b],[x0,0,b],ivory);
    }
    g.finish(sheen);
    env.tick.push((t,f)=>{
        root.position.x=x+.736*(f-.5);
        sheen.opacity=(day?.169:.234)+.13*sin(f*PI)+.027*sin(t*1.21);
    });
}
function dust(env,home,amount,peach=false){
    const positions=[],a=[];
    for(let j=0;j<amount;j++){
        a.push([env.rand()*11-5.5,env.rand(),env.rand()*6-2.1,env.rand()*tau]);
        positions.push(0,0,0);
    }
    const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(positions,3);
    g.setAttribute('position',p);
    const mat=new T.PointsMaterial({color:peach?0xffbb9a:0xd0ecff,size:peach?.071:.044,transparent:true,opacity:.61,depthWrite:false});
    const m=new T.Points(g,mat);m.frustumCulled=false;home.add(m);
    env.tick.push(t=>{
        a.forEach(([x,y,z,v],i)=>p.setXYZ(i,x+.68*sin(t*.52+v),cycle(y+t*(.018+.01*sin(v)))*6.8,z+.37*cos(t*.579+v)));
        p.needsUpdate=true;mat.opacity=.34+.126*cos(t*1.46);
    });
}
function rug(p,x,z,w,d,c){
    const g=group(p,x,.003,z);
    box(g,c,0,.008,0,w,.019,d);
    for(let i of [-1,1]){
        for(let s of [.152,.247]){
            box(g,gilt,0,.021,i*(d*.5-s),w-2*s,.004,.026);
            box(g,gilt,i*(w*.5-s),.021,0,.026,.004,d-2*s);
        }
        for(let j=0;j<16;j++)box(g,ivory,w*(j/16-.463),.006,i*(d*.5+.073),.078,.008,.143);
    }
    return g;
}
function sleep(env,home,furn){
    frost(env,home,-1.37,1.068,6.24,8.936,.465);dust(env,home,123);
    const q=group(furn,4.21,0,-.68,1,-.128);
    desk(q,0,0,4.714,3.257,.939);
    box(q,0x817867,0,1.074,0,4.56,.299,3.157);
    box(q,0x89a9b5,-.705,1.271,0,3.053,.228,3.128);
    for(let j=0;j<5;j++)box(q,j===0?ivory:jade,.692-j*.09,1.392,0,.061,.017,3.13);
    for(let j=0;j<8;j++)box(q,j%3===0?jade:0x71939c,-.745,1.25,.173*j-1.461,2.75,.311,.109);
    for(let j of [-1,1]){
        for(let a of [-1,1]){
            radial(q,wood,2.248*j,2.762,1.523*a,.063,.105,5.53);
            ball(q,tan,2.248*j,5.661,1.523*a,.13,.161,.131);
        }
        box(q,edge,2.242*j,5.435,0,.12,.229,3.235);
        box(q,tan,0,5.531,1.523*j,4.65,.183,.1);
    }
    ball(q,ivory,1.525,1.365,0,.493,.265,1.31);
    const man=actor(env,home,'scholar',-.23,.345,2.211,2.805);
    const h=man.getObjectByName('眉目与冠饰');
    env.tick.push((t,f)=>{
        h.rotation.z=-.32+.782*sin(f*PI);
        man.rotation.y=2.845-.288*sin(f*PI);
    });
    const bench=desk(furn,-5.09,-.031,3.378,1.36,1.014);
    scroll(bench,.571,0,1.659);vessel(bench,-.871,0,.91,jade);
    box(bench,ink,.614,.077,-.52,.592,.125,.296);
    line(bench,[.036,.094,.263],[1.224,.173,-.411],.031,reedColor);
    curtain(env,home,6.231,-.392,5.52,1.251,0xc4e0db,.59,.751);
    const light=put(home,new T.PointLight(0xc6f0ff,21,10,1.32),-2.347,3.69,.336);
    env.tick.push((t,f)=>light.intensity=14+10*sin(f*PI));
}
const reedColor=0xbf8753;
function changE(env,home,furn){
    const sl=group(furn,-4.95,0,-1.466,1,.358);screen(sl,0,0,6.926,6.91,0xbc9f9f,0x672b34,4);
    const table=desk(furn,-3.603,2.779,4.108,1.888,1.275);
    candle(env,home,-3.082,1.288,2.988,1.314,true);
    flowerJar(table,-1.164,-.21,1.162);
    const lady=actor(env,home,'lady',.211,-.374,2.454,.654);
    const shadow=glow(home,-3.473,3.843,-.556,5.712,0xffb371,.42);
    const movingLight=put(home,new T.PointLight(0xbfbbff,16,10,1.11),3.051,4.22,.382);
    const veil=curtain(env,home,-6.765,1.859,11.11,2.617,0xc086a6,.53,.879);
    env.tick.push((t,f)=>{
        lady.rotation.y=.417+.486*f;
        lady.getObjectByName('眉目与冠饰').rotation.z=.271-.429*f;
        shadow.material.opacity=.59*(1-f)*(.918+.101*sin(4*t));
        movingLight.intensity=12+7*f;veil.position.x=-6.765+f*.585;
        env.sky.orb.value.y=.141-.082*f;
    });
    dust(env,home,71);
    for(let j=0;j<7;j++){
        const star=glow(home,4.79-j*1.219,8.237+.291*j,-11.793,.553,0xcfe9ff,1);
        env.tick.push((t,f)=>{star.position.y=9.772+j*.38-4.84*f+.066*sin(t+j);star.material.opacity=.297+.63*(1-f)});
    }
}
function son(env,home,furn){
    frost(env,home,1.539,1.218,4.75,8,-.452,true);dust(env,home,73,true);
    rug(furn,-.971,1.187,5.974,4.669,0x62857b);
    const mother=actor(env,home,'sew',-1.428,1.41,2.889,-.514);
    const child=actor(env,home,'child',2.317,.583,2.037,-2.784);
    const parcel=group(furn,2.089,0,2.36);
    ball(parcel,jade,0,.382,0,.796,.429,.529);
    for(let k=0;k<2;k++)curve(parcel,[[-.703+.164*k,.471,.338],[0,.826,.19-.238*k],[.495,.737,-.289]],.068,k?tan:pale);
    for(let s of [-1,1])ball(parcel,pale,.113*s,.847,.018,.231,.089,.112).rotation.z=.515*s;
    const table=desk(furn,-4.351,.695,2.378,1.702,1.297);
    for(let j=0;j<3;j++){
        radial(table,tan,-.124+j*.411,.212,.223,.117,.117,.412);
        radial(table,[scarlet,jade,gilt][j],-.124+j*.411,.198,.223,.176,.176,.255);
    }
    flowerJar(table,-.537,-.273,1.026);
    screen(furn,-4.361,-2.082,3.775,4.364,0xdca069);
    // The red thread runs all the way from the hem to the moving needle.
    const thread=new T.BufferGeometry().setFromPoints([pt(),pt(),pt()]);
    const material=new T.LineBasicMaterial({color:0xa82415});
    const cord=new T.Line(thread,material);cord.frustumCulled=false;mother.add(cord);
    env.tick.push((t,f)=>{
        const a=((1-cos(t*1.07))*.5)**.65,h=thread.attributes.position;
        h.setXYZ(0,.428,.72,-.084);h.setXYZ(1,.411,.695+.124*a,.013+.118*a);h.setXYZ(2,.438-.054*a,.731+.255*a,.031+.253*a);h.needsUpdate=true;
        child.rotation.y=-2.822+.581*f;child.getObjectByName('眉目与冠饰').rotation.z=.116-.233*fade(f,.42,.803);
    });
}
function nightRain(env,home,furn){
    const ripples=Array.from({length:22},()=>ring(env,env.rand()*16-8,-5.5-env.rand()*10,.32+env.rand()*.618,env.rand()));
    const pads=Array.from({length:7},(_,j)=>lotus(env,5.63+env.rand()*2.887,-8.28-env.rand()*5.383,.85,j===3));
    const poet=actor(env,home,'scholar',-2.859,-.059,2.185,-.593);
    const visitor=actor(env,home,'lady',2.593,-.331,2.201,-2.558,true);
    const q=desk(furn,0,1.112,4.211,1.589,1.269);
    scroll(q,-.468,.131,1.814,.957);vessel(q,1.493,-.276,.752,0x497570);
    candle(env,home,.614,1.277,.961,1.11,true);
    const shears=group(home,.518,3.165,1.243,.861,-.31);
    for(let s of [-1,1]){
        const blade=group(shears);
        line(blade,[-.5,0,0],[.583,0,0],.022,0xc7b99b);
        hoop(blade,tan,.731,0,0,.152,.029);
        env.tick.push((t,f)=>blade.rotation.z=s*(.252+.211*sin(t*2.34)));
    }
    env.tick.push((t,f)=>{
        const recall=fade(f,.253,.791);
        visitor.position.x=3.366-.844*recall;
        poet.rotation.y=-.421+.682*recall;
        shears.position.set(.908+.212*cos(t*2.34),2.101+1.056*recall,1.307-.128*recall);
        shears.visible=recall>.06;shears.scale.setScalar(.883*recall);
        const flood=.024+.361*fade(f,.17,.85);
        env.water.position.y=flood;
        for(const ripple of ripples)ripple.position.y=flood+.042;
        for(const pad of pads)pad.position.y+=flood;
    });
    curtain(env,home,5.857,.13,10.15,1.6,0x6694a1,.59,1.214);
}
function audience(env,home,furn){
    rug(furn,0,.721,10.161,5.924,0x972925);
    for(let j=0;j<8;j++){
        const h=hoop(furn,j%2?0xe1a042:0x522c27,0,.038,.706,.441+j*.151,.013);
        h.rotation.x=PI/2;
    }
    const throne=group(furn,3.734,0,-1.837,1,-.227);
    screen(throne,0,0,5.576,6.18,0xa03426,0x603124,3);
    for(let j=0;j<3;j++)hoop(throne,gilt,0,4.238,.186,.31+j*.078,.036);
    for(let s of [-1,1]){
        actor(env,home,'guard',5.971*s,-2.413,1.692,s>0?-2.47:-.79);
        candle(env,home,4.392*s,.031,2.149,1.325);
    }
    const noble=actor(env,home,'scholar',3.11,.635,2.051,-2.841);
    const poet=actor(env,home,'scholar',-2.692,.809,2.018,-.41);
    const face=noble.getObjectByName('眉目与冠饰');
    const crown=group(face);
    box(crown,gilt,-.089,.455,0,.418,.024,.336);
    box(crown,ink,-.089,.489,0,.448,.044,.357);
    for(let j=-4;j<=4;j++){
        const z=.036*j;
        line(crown,[.136,.474,z],[.139,.244,z],.0047,tan);
        for(let k=0;k<4;k++)ball(crown,gilt,.139,.447-.059*k,z,.009,.011,.011);
    }
    join(crown);
    // The emperor's gold robe and ceremonial tablet separate the two speakers.
    const gown=noble.getObjectByName('交领衣袍'),colors=gown.geometry.attributes.color;
    for(let i=0;i<colors.count;i++)if(colors.getX(i)>.7&&colors.getZ(i)>.35)colors.setXYZ(i,.976,.467,.047);
    const mat=group(home,3.11,.038,.64);rug(mat,0,0,2.33,2.101,0x4a2a20);join(mat);
    const tablet=group(poet,.336,1.275,.002,1.029);
    box(tablet,ivory,0,.13,0,.021,.431,.139);tablet.rotation.z=-.16;
    env.tick.push((t,f)=>{
        let u=fade(f,.09,.826);
        noble.position.x=mat.position.x=3.11-1.489*u;
        noble.rotation.z=.113*u;face.rotation.z=-.196*u+.021*sin(t*2.631);
        tablet.rotation.z=-.173+.066*sin(t*1.823);
    });
}
function moonlitFamily(env,home,furn){
    frost(env,home,.741,.668,6.243,7.898,-.285);
    const wife=actor(env,home,'lady',-.717,-1.516,2.381,.945);
    const child=actor(env,home,'child',-3.791,1.849,1.876,-.479);
    const young=actor(env,home,'child',-1.985,2.293,1.496,-2.67);
    const husband=actor(env,home,'scholar',1.439,-1.278,2.31,1.105,true);
    const gauze=curtain(env,home,3.93,-.924,10.673,2.594,0xbadfec,.32,1.7);
    const moon=put(home,new T.PointLight(0xa9d9fe,29,12,1.3),1.143,5.862,-1.624);
    env.tick.push((t,f)=>{
        const k=fade(f,.277,.839);
        husband.position.x=2.43-.848*k;
        wife.rotation.y=.94-.713*k;
        wife.getObjectByName('眉目与冠饰').rotation.z=.298-.421*k;
        child.position.x=-4.2+.321*sin(t*1.28);young.position.z=2.319+.31*cos(t*1.38);
        gauze.position.x=4.488+.998*sin(t*.69);moon.intensity=23+10*k;
    });
    const low=desk(furn,5.311,1.31,2.282,1.296,.931);flowerJar(low,.064,.17,1.034);
    for(let i=0;i<5;i++){
        const sheet=glow(home,0,.772+1.263*i,-2.013,1,0x94ceff,.16);
        sheet.scale.set(7.2,2.674,1);env.tick.push(t=>sheet.position.x=4.027*sin(.241*t+i*1.866));
    }
}
function unanswered(env,home,furn){
    const q=desk(furn,.287,1.315,5.433,1.904,1.473);
    candle(env,home,.828,1.481,1.184,1.589,true);
    const mirror=group(q,-1.478,0,-.396,1,.28);
    box(mirror,wood,0,.144,0,1.618,.284,.619);
    for(let s of [-1,1])line(mirror,[.613*s,.268,0],[.9*s,1.452,0],.066,gilt);
    hoop(mirror,tan,0,1.343,.064,.97,.097);
    ball(mirror,pale,0,1.343,.064,.941,.951,.066);
    curve(mirror,[[-.746,1.283,.123],[-.522,1.816,.131],[-.032,2.144,.121]],.031,ivory);
    const basket=group(q,1.85,.024,.178);
    radial(basket,0xb17a41,0,.189,0,.558,.323,.373);
    for(let j=0;j<4;j++)radial(basket,j%2?tan:gilt,0,.132+j*.093,0,.413+j*.049,.393+j*.049,.034);
    for(let j=0;j<12;j++)ball(basket,ivory,.365*cos(j*1.906),.403+.088*sin(j*3.2),.278*sin(j*1.906),.13,.092,.158);
    curve(basket,[[-.178,.435,0],[-.151,.967,0],[.207,1.128,.162],[.473,.873,.204],[.923,.888,.318]],.012,ivory);
    const woman=actor(env,home,'lady',-2.269,-.423,2.174,-.576);
    const bird=put(home,animal('swallow'),3.08,4.164,-.125,2.237,PI);
    bird.traverse(o=>{
        const a=o.geometry?.attributes?.color;
        if(!a)return;
        for(let j=0;j<a.count;j++)if(a.getZ(j)<.32)a.setXYZ(j,.027,.299,.674);
        a.needsUpdate=true;
    });
    env.tick.push((t,f)=>{
        bird.userData.tick(t);bird.position.set(4.728-4.617*f,4.296+.581*sin(t*1.61)+1.328*f,-1.8+.6*cos(t));
        bird.rotation.z=.091*sin(t*1.14);
        woman.rotation.y=-.678+.721*f;
    });
    const leaf=desk(furn,-5.54,1.29,1.763,1.171,.872);flowerJar(leaf,-.126,0,1.218);
}
export function chamber(env){
    const {home,furn}=deck(env);
    ({8:sleep,34:changE,48:son,74:nightRain,82:audience,91:moonlitFamily,107:unanswered})[env.seed]?.(env,home,furn);
    join(furn);
    // Fill light catches gold trim and hands against the dark exterior.
    put(home,new T.PointLight(env.seed===48?0xffe6ac:0xffc597,env.seed===48?8:18,12,1.36),-1.111,5.112,4.173);
}
