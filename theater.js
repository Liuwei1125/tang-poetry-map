import * as T from 'three';
import {landscape,discard,put,group,mesh,ball,box,curve,line,glow,ring,shade,mound,brush,pt,clamp,fade,cycle,sin,cos,PI,tau} from './nature.js';
import {tree,grass,lotus,weather,courtyard} from './grove.js';
import {architecture,dusk,windTime} from './architecture.js';
import {animal} from './fauna.js';
import {steed} from './steed.js';
import {person} from './cast.js';
import {createBoat,createCrane} from './voyage.js';
import {chamber} from './chamber.js';
import {frontier} from './frontier.js';
import {scores} from './scores.js';

const lerp=(a,b,f)=>a+(b-a)*f;
const smooth=(t)=>.5-.5*cos(clamp(t)*PI);
const ochre=0x9c6239,wood=0x64361f;
function stage(env){
    const {seed:id,scene:S,tick,rand,palette:P,water,mode,kind,snow}=env;
    const on=fn=>tick.push(fn);
    const plant=(type,x,z,h,y)=>tree(env,type,x,z,h,y);
    const tufts=(x,z,w,d,n,type,y)=>grass(env,x,z,w,d,n,type,y);
    const hill=(...args)=>mound(env,...args);
    const rock=(x,z,s,c=snow?0xe5efff:0x596456,y=0)=>{let m=mesh(S,'rock',c,x,y,z,s*1.22,s*.72,s);m.rotation.y=x;return m};
    const leaves=(x,z,n,w=10,d=4,bloom=true)=>{for(let i=0;i<n;i++)lotus(env,x+(rand()-.5)*w,z+(rand()-.5)*d,.59+.57*rand(),bloom&&i%3!==2)};
    function bank(x,z,w,d,c=P[3],h=1.02){
        hill(x,z,w,d,h,c,1.15,.66);
        for(let i=0;i<14;i++){
            let a=i*tau/14;rock(x+.87*w*sin(a),z+.84*d*cos(a),rand()*.53+.24);
        }
        return h-.24;
    }
    function build(k,x,z,w,angle=0,y,style=1){
        const s=w/100,platform=k!=='bridge';
        if(y==null)y=water&&platform?bank(x,z,w*.88,w*.69,env.snow?0xe7f2fa:P[3],1.25):.155;
        const m=put(S,architecture(k,style),x,y,z,s,angle);
        m.traverse(n=>n.userData.keep=true);
        if(platform)shade(env,x,z,w*.66,w*.48,y+.042);
        return m;
    }
    function actor(obj,x,y,z,s,angle=0,parent=S){
        const m=put(parent,obj,x,y,z,s,angle),j=rand()*4;
        on((t,f)=>m.userData.tick(t+j,m.userData.idle?'idle':undefined));return m;
    }
    function man(k,x,z,s=2,a=-.37,y=.16,parent=S){
        const m=actor(person(k),x,y,z,s,a,parent);
        if(parent===S)shade(env,x,z,1.1*s,s*.64,y+.043);
        return m;
    }
    function crit(k,x,y,z,s,a=0){return actor(animal(k),x,y,z,s,a)}
    function travel(m,x0,z0,x1,z1,from=.03,to=.96,face=true){
        if(face)m.rotation.y=Math.atan2(z0-z1,x1-x0);
        on((t,f)=>{let u=fade(f,from,to);m.position.x=lerp(x0,x1,u);m.position.z=lerp(z0,z1,u)});
        return m;
    }
    function walk(x,z,to,end,s=1.89,y=.16){
        const m=actor(person('walk'),x,y,z,s),sh=shade(env,x,z,s,s*.6,y+.05);
        travel(sh,x,z,to,end,0,1,false);return travel(m,x,z,to,end);
    }
    function ride(k,x,z,ex,ez,s=1.58){
        const m=actor(steed(k),x,.16,z,s),sh=shade(env,x,z,s*1.96,s*.8,.195);
        travel(sh,x,z,ex,ez,0,id===20?.67:1,false);travel(m,x,z,ex,ez,.03,id===20?.67:.96);
        on((t,f)=>m.userData.idle=(Math.abs(ex-x)+Math.abs(ez-z)<.1||f>.91||f<.07));
        return m;
    }
    function swim(k,x,z,s,speed=.37,y=.07){
        const m=crit(k,x,y,z,s,-.1),phase=rand()*tau;
        const r1=ring(env,x,z,s*.9),r2=ring(env,x,z,s*1.21,.5);
        on(t=>{
            let a=t*speed+phase;
            m.position.set(x+sin(a)*s*1.24,y+.044*sin(2*a),z+cos(a)*1.02);
            m.rotation.y=Math.atan2(sin(a),cos(a)*s*1.24);
            if(id===1&&s>4){m.position.x=-3.45+t*.57;m.rotation.y=-.22+.29*cos(t*.44)}
            for(const e of [r1,r2]){e.position.x=m.position.x-s*.28*cos(m.rotation.y);e.position.z=m.position.z+s*.28*sin(m.rotation.y)}
        });return m;
    }
    function flight(k,count,y=8,z=-6,s=1.46,rise=0,x0=-17,x1=18){
        for(let j=0;j<count;j++){
            const wings=k==='crane';
            const m=actor(wings?createCrane(j+1):animal(k),0,y,z,wings?s/34:s,0);
            const phase=j*2.3;
            on((t,f)=>{
                let u=clamp((f-.028*j)*1.22);
                const dx=x1-x0;
                const x=lerp(x0,x1,u)-(dx>0?1:-1)*Math.ceil(j/2)*s*1.63;
                m.position.set(x,y+rise*u+Math.sin(t*.92+phase)*.5+(j%2?.53:0),z+(j%2?-1:1)*Math.ceil(j/2)*1.75+2*sin(4*u));
                m.rotation.y=(dx<0?PI:0)+cos(u*4)*-.117;
                m.rotation.z=.079*sin(t*1.15+phase)+Math.atan2(rise,Math.abs(dx))*.49;
            });
        }
    }
    function perch(k,x,y,z,s=1.1,ang=-.3){
        const b=crit(k,x,y,z,s,ang);b.userData.perched=true;
        on(t=>b.rotation.y=ang+.24*sin(t*2+x));return b;
    }
    function butterfly(x,y,z,s,k='butterfly'){
        const b=crit(k,x,y,z,s);
        on(t=>{let a=t*1.27+x;
            b.position.set(x+2.6*cos(a),y+.7*sin(1.93*a),z+sin(2*a)*1.32);b.rotation.y=Math.atan2(-2*cos(a*2),-sin(a)*2.6);
        });return b;
    }
    function boat(type,x,z,w,x2=x,z2=z,passenger=null,a=-.13,variant=1){
        const b=actor(createBoat(type,variant),x,.04,z,w/50,a);
        if(passenger){
            const aa=passenger==='lady'? -1.09:-.28;
            man(passenger,passenger==='fisher'?12:1,0,passenger==='child'?14:10.3,aa,2.3,b);
            if(passenger==='child')line(b,[3,11,2],[12,-2,7],.26,ochre);
        }
        const wakes=[ring(env,x,z,w*.245),ring(env,x,z,w*.21,.45)];
        const moving=x!==x2||z!==z2;
        if(moving)travel(b,x,z,x2,z2,.015,.985);
        if(env.night)glow(b,10,6,3,18,0xff9c2e,.86);
        on((t,f)=>{
            if(!moving){b.position.x=x+.42*sin(t*.66);b.rotation.y=a+.09*sin(t*.71)}
            b.position.y=.08+.061*sin(t*2.42+x);
            for(const q of wakes){q.position.x=b.position.x-w*.35*cos(b.rotation.y);q.position.z=b.position.z+w*.35*sin(b.rotation.y)}
        });
        return b;
    }
    function jetty(x,z,w=6,d=4){
        const a=brush(S);
        for(let j=0;j<12;j++){
            const u=x-w/2+j*w/12,v=u+w*.079,c=j%2?0x9c693b:0x7e4931;
            a.tri([u,.69,z-d*.5],[v,.69,z-d*.5],[v,.69,z+d*.5],c);a.tri([v,.69,z+d*.5],[u,.69,z+d*.5],[u,.69,z-d*.5],c);
        }
        for(let j of [-1,1])for(let k of [-1,1])line(S,[x+j*w*.48,-.2,z+d*.46*k],[x+j*w*.48,1.26,z+d*.46*k],.137,wood);
        for(let k of [-1,1])box(S,wood,x,.5,z+d*.46*k,w,.33,.17);
        a.finish();return .7;
    }
    function lamp(x,y,z,s=.5){
        let g=group(S,x,y,z,s);
        ball(g,0xe13419,0,0,0,1,1.16,1,true);
        line(g,[0,-1.19,0],[0,1.23,0],.62,0xffaa43);line(g,[0,-2.17,0],[0,-.91,0],.117,0xd91d0c);
        let halo=glow(g,0,0,1,6,0xff9a23);on(t=>{g.rotation.z=.1*sin(t*1.74+x);halo.material.opacity=.76+.09*sin(t*2.86+x)});
    }
    function flag(x,y,z,s,c=0xcc3423){
        const g=group(S,x,y,z,s);line(g,[0,0,0],[0,5,0],.048,wood);
        const m=mesh(g,new T.PlaneGeometry(2.8,1.4,16,4),c,1.4,4,0),p=m.geometry.attributes.position;
        on(t=>{for(let i=0;i<p.count;i++){let f=p.getX(i)+1.4;p.setZ(i,.18*f*sin(3*f-t*5.8));}p.needsUpdate=true;m.geometry.computeVertexNormals()});
    }
    function echo(x,y,z,r,tilt=0){
        for(let j=0;j<3;j++){
            const m=new T.MeshBasicMaterial({color:0xffd479,transparent:true,depthWrite:false,side:T.DoubleSide});
            const q=mesh(S,'ring',m,x,y,z,1);q.rotation.x=tilt;
            on(t=>{let f=cycle(t*.31+j/3);q.scale.setScalar(.01+f*r);m.opacity=.53*(1-f)});
        }
    }
    function cliffs(){
        for(const sign of [-1,1])for(let j=0;j<3;j++){
            const x=sign*(17+rand()*3),z=4-j*11;
            const height=10+rand()*7;
            hill(x,z,10.4,9,height,0x397370,.73,.14);
            for(let i=0;i<4;i++)plant('pine',x+rand()*2,z+rand()*2,1.3+rand()*2.2,height-.37);
        }
    }
    function waterFall(){
        hill(-3,-13,13,9,16,0x30626b,.53,.46);
        hill(-12,-8,8,5,11,0x4b786b,.52,.16);
        hill(9,-15,9,8,12,0x296264,.61,.33);
        build('temple',-7,-12,6,.2,15.75);
        for(let i=0;i<16;i++)plant('pine',-4+rand()*8,-14+rand()*2,2.25+rand()*1.9,15.64);
        const g=new T.PlaneGeometry(1,1,25,85),p=g.attributes.position,uv=g.attributes.uv;
        for(let i=0;i<p.count;i++){
            const u=uv.getX(i)-.5,v=1-uv.getY(i);
            p.setXYZ(i,-2.3+u*(3+1.1*v)+.27*sin(v*10+u),16.04*(1-v*v),-10+6.7*Math.pow(v,.63)+.41*sin(v*5)+.11*sin(u*48));
        }
        const mat=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,side:T.DoubleSide,vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 q;uniform float t;void main(){float s=sin(q.x*128.+sin(q.y*33.+t*6.));float v=sin(q.y*34.+t*12.+7.*sin(q.x*21.));gl_FragColor=vec4(vec3(.76,.92,.99)+.11*s+.16*v,smoothstep(0.,.12,min(q.x,1.-q.x))*(.83+.14*s));}`});
        mesh(S,g,mat);
        on(t=>mat.uniforms.t.value=t);
        for(let j=0;j<22;j++){
            const mist=glow(S,-4+rand()*4,.4,-3,3+rand()*3.5,0xc6ebff,.18);
            on(t=>{mist.position.y=.29+cycle(t*.71+j*.69)*1.55;mist.material.opacity=(1-cycle(t*.71+j*.69))*.19});
        }
        for(let i=0;i<4;i++)ring(env,-2,-3,4.8,i*.24);
        for(let i=0;i<11;i++)rock(i%2?5+rand()*4:-8-rand()*4,rand()*6,1+rand()*1.8);
        plant('pine',9,2,8,.8);
    }
    function breakers(){
        for(let i=0;i<4;i++){
            const g=new T.PlaneGeometry(77,3,96,7),m=new T.MeshBasicMaterial({color:0xe9fff5,side:T.DoubleSide,transparent:true,opacity:.78}),p=g.attributes.position;
            const wave=mesh(S,g,m);
            on((t,f)=>{
                const a=cycle(t*.114+i*.25),h=sin(a*PI);
                wave.position.z=a*49-33;
                for(let j=0;j<p.count;j++){
                    const x=p.getX(j),v=g.attributes.uv.getY(j);
                    p.setXYZ(j,x,(.27+sin(x*.8+t)*.055)*h*(1+3*v)*v*(id===31?2.8:1.02),v*2.1+sin(x*.33+t)*.88+.23*cos(x*7+t*4));
                }p.needsUpdate=true;m.opacity=.59*h;
            });
        }
    }
    function heavenBridge(red=false){
        for(let j=0;j<115;j++){
            let x=-15+30*j/114,y=9.7-x*x*.022,zz=-10;
            let star=glow(S,x,y,zz,red?1.15:1.66,red?0xff6551:0xffe5b3,.73);
            on((t,f)=>{star.material.opacity=.49+.38*sin(t*3+j*.61);star.position.y=y+.13*sin(j*.32+t*2)});
        }
        if(red)curve(S,[[-7,3,-1],[-5,5,-2],[1,5.7,-6],[6,8.8,-10]],.07,0xea4331);
        const a=actor(person('lady'),-9,8,-10,1.17,-.18),b=actor(person('scholar'),9,8,-10,1.17,PI);
        on((t,f)=>{let x=10-9*fade(f,.02,.64);a.position.set(-x,9.7-x*x*.022,-10);b.position.set(x,9.7-x*x*.022,-10)});
    }
    function grassland(x0,x1,z,type,count=170){tufts((x0+x1)/2,z,x1-x0,7,count,type)}
    function scroll(x,y,z){
        const q=group(S,x,y,z);
        const sheet=box(q,0xf8e1a8,0,0,0,2.7,1.58,.024);
        for(let i of [-1,1])line(q,[i*1.36,-.95,0],[i*1.36,.95,0],.105,wood);
        for(let i=0;i<10;i++)box(q,0x77502c,i*.22-1,.12,.035,.048,rand()*.7+.48,.01);
        on((t,f)=>{q.scale.x=.22+.78*fade(f,.12,.62);q.rotation.z=.14*sin(t);q.rotation.y=t*.33;q.position.y=y+.34*cos(t*.92);sheet.rotation.x=.07*sin(t)});
    }
    function gale(){
        let g=brush(S);
        for(let i=0;i<56;i++){
            let b=i/56;
            g.dot(5+6*b,.4,-3+4*sin(i),.79,.52,.65,0x46413a);
        }g.finish();
        for(let j=0;j<18;j++){
            let q=glow(S,0,0,-3,3,0xff7d25);
            on((t,f)=>{const k=cycle(t*.62+j*.56);q.position.set(-12+j*1.2+sin(k*5)*.44,.32+k*2.5,-4+sin(j));q.material.opacity=(1-k)*.84*(1-fade(f,.26,.69))});
        }
    }
    // Set the margins of the landscape before staging the action in the foreground.
    const bloom=['peach','dawn'].includes(env.light),leafTone=bloom?'peach':env.light==='gold'?'maple':snow?'snow':'green';
    if(['wood','field','village','mountain'].includes(kind)){
        for(let j=0;j<(kind==='wood'?17:10);j++){
            let x=(j%2?1:-1)*(8+rand()*18),z=-6-rand()*19;
            plant(j%3===0?'pine':leafTone,x,z,5+rand()*10,.22);
        }
        if(kind!=='field')for(const sign of [-1,1])tufts(10*sign,3,9,10,102,bloom?'flower':'grass');
    }
    if(kind==='pond'&&id!==74){
        for(const sign of [-1,1]){
            bank(17*sign,-12,11,8);
            for(let j=0;j<4;j++)plant(j%2?'willow':'green',sign*(14+rand()*5),-14+rand()*6,7+rand()*5,.72);
            leaves(sign*8,6,7,5,5);
        }
    }
    if(kind==='court'){
        courtyard(env);
        plant(leafTone,13,-4,10);plant('pine',-14,-8,12);
    }
    if(kind==='gorge')cliffs();
    if(!water&&!['court','room','pass','desert'].includes(kind)){
        for(let i=0;i<9;i++){
            const a=(i%2?1:-1)*(6+rand()*13),z=rand()*13-2;
            tufts(a,z,3.8,2.1,28,leafTone==='peach'?'flower':'grass');
        }
    }
    if(kind==='tide')breakers();
    switch(id){
    case 1:{
        swim('goose',-.6,1,4.8,.245);
        swim('goose',-3,-5,2.05,.37);swim('goose',4.7,-6,1.74,.44);
        leaves(-7,-3,6,4,5);leaves(7,-1,4,5,6,false);
        for(let i=0;i<5;i++)tufts(-12+6*i,-14,3,2,20,'reed',.06);
        break;
    }
    case 2:
        hill(-4,-19,13,8,14,0x256c66,.86,.13);
        plant('peach',-8,-1,9,bank(-9,-2,6,4));perch('oriole',-5.1,4.62,-.68,1.36);
        build('bridge',0,-7,18);
        {let traveler=walk(-5,-7,4,-7,1.13,5.36);on(()=>traveler.position.y=5.4-.059*traveler.position.x**2)}break;
    case 3:{
        grassland(-19,-2,2,'rice',420);grassland(2,19,2,'rice',420);grassland(-14,14,-6,'rice',480);
        man('farmer',-1.29,1.9,2.79,-.22);man('farmer',5,-6,1.7,-.51);build('village',-9,-19,12);
        for(let i=0;i<8;i++){const p=ball(S,0xe4f6ff,0,0,0,.032,.072,.032,true);
            on(t=>{const u=cycle(t*.68+i*.36);p.position.set(.1+sin(i)*.67+.24*u,4-3.78*u*u,2+cos(i)*.34)})}break;
    }
    case 4:
        plant('pine',-10,-3,11);man('child',-.5,2,2.37,.68);build('temple',9,-16,12,-.44);
        env.sky.phase.value=0;break;
    case 5:
        for(let i=0;i<4;i++)plant('bamboo',10+i*2.32,-5+i*3.45,11,1.74);
        plant('maple',-10,0,12,1.25);plant('plum',-12,-6,8,1.56);
        breakers();break;
    case 6:
        build('village',-6,-9,17,.33);plant('peach',4,0,8.4);plant('willow',-11,1,11);
        flight('swallow',4,6,-2,1.36,3,-8,16);perch('oriole',1.45,5.9,.56,1.32);
        tufts(-1,3,14,8,82,'flower');butterfly(-2,2,1,.65);break;
    case 7:
        jetty(-10,1,12,5);plant('peach',-13,-1,10,.75);
        man('scholar',-6.3,1,1.98,-.6,.71);man('wine',-9,1,1.58,-.65,.71);
        boat('open',-.8,2,8.1,11,-11,'scholar');leaves(-8,6,8,6,5);break;
    case 9:
        plant('pine',-5,0,13);man('scholar',-1.7,3,2.28,-.42);man('child',2,3,1.94,PI+.57);
        for(let j=0;j<11;j++)rock(rand()*9-6,-1-rand()*4,rand()+.67);break;
    case 10:{
        const b=boat('open',-6,-5,6.9,6,6,'child');
        leaves(-6,3,9,6,4);leaves(6,-4,11,5,4);
        for(let i=0;i<91;i++){
            const x=rand()*14-7,z=rand()*8-4,p=ball(S,i%2?0x548f44:0x76b464,x,.048,z,.23,.023,.16);
            on(t=>{let v=x*.86-z;p.position.z=z+(v>0?-1:1)*2.38*fade(Math.abs(v),3,0)*fade(x-b.position.x,2,-2)});
        }break;
    }
    case 11:{
        const y=bank(-5,1,5.4,4.4);tufts(-6.3,1.5,6,5,95,'grass',y);plant('willow',-7,-3,8,y);
        const child=man('child',-2,1,2.04,-.09,y);
        curve(child,[[.24,.62,.11],[1.2,1.32,.24],[2,1.44,.28],[2.85,1.4,.32]],.022,0x734726);
        line(child,[2.85,1.4,.32],[2.91,-.4,.35],.006,0xede8d0);ring(env,4,1.9,.76);
        swim('fish',4,1.7,1.13,.5,-.11);break;
    }
    case 12:
        build('tower',-5,-7,13,.36,undefined,'yongji');boat('sail',5,-12,5.7,12,1);flight('wildgoose',5,8,-16,1.26,2);
        env.sky.orb.value.y=.16;break;
    case 13:waterFall();break;
    case 14:
        boat('open',-1,3,10,-1,3,'fisher',-.13);
        for(let j=0;j<5;j++)rock(-12+j*1.06,-13,.9+rand()*1.55);
        plant('dead',-11,-12,7,.77);ring(env,6.3,4.21,1.2);break;
    case 15:
        hill(-4,-7,13,12,4.5,0x3f535d,.64,.55);build('pagoda',-4,-7,7.31,.41,4.26);
        for(let i=0;i<8;i++)plant('pine',-5+rand()*8,-2,rand()*2+2,4.1);
        for(let i=0;i<12;i++){const s=glow(S,-6+rand()*14,14+rand()*5,-7,1.4,0xffe39e);on(t=>s.material.opacity=.6+.3*sin(t*3+i))}break;
    case 16:
        plant('willow',-.64,-1,9.66,bank(-1,-1,5.7,2.8));
        for(let i=0;i<6;i++)ring(env,-6+i*2.35,2.9,.6,i*.13);
        flight('swallow',2,3,4,1.04,2);break;
    case 17:
        grassland(-23,23,-4,'grass',760);grassland(-21,21,4,'grass',780);gale();
        on((t,f)=>{S.children.filter(m=>m.type==='HemisphereLight').forEach(m=>m.color.set(0xffc98a).lerp(new T.Color(0xfaffcc),f))});break;
    case 18:
        plant('willow',-8,-1,10,bank(-9,-1,6,4));
        curve(S,[[-6.9,5.9,-1],[-5,5.3,0],[-4,5.42,1],[-1,5.53,.67]],.089,wood);
        perch('oriole',-4.6,5.5,.59,1.33);perch('oriole',-2.3,5.67,.73,1.37,PI+.12);
        flight('crane',7,6,-8,3.1,7,-4,26);boat('sail',6,-6,8,6,-6,null,-.31,2);
        hill(3,-34,15,11,14,0xe6edf2,.86);break;
    case 19:
        grassland(-20,-1,1,'rice',550);grassland(1,20,1,'rice',550);
        man('farmer',-1,1,2.38,-.42);build('village',6,-21,13);
        for(let i=0;i<19;i++){
            let p=ball(S,0xefbc4d,(rand()-.5)*4,.19,rand()*1.6+4,.14,.06,.058);
            const height=rand()*1.4;
            on((t,f)=>p.position.y=.21+(1-fade(f,.01,.36))*height);
        }break;
    case 20:{
        for(let i=0;i<8;i++)plant('maple',i%2?10:-10,-14+3*i,7+rand()*4);
        build('village',-4,-21,16,.3);let cart=ride('coach',-8,3.7,2,1,1.48);
        on((t,f)=>{if(f>.66)cart.userData.idle=true});break;
    }
    case 21:boat('sail',-3,-27,10.6,2,7,null,0,2);break;
    case 22:
        hill(-2,-14,8.4,5.1,4.8,0x457d59,.84);
        for(let i=0;i<9;i++)plant('pine',-3+rand()*3,-14+rand()*2,1+rand(),3.6);
        ring(env,1.6,3,7);ring(env,1.6,3,6,.48);break;
    case 23:
        build('temple',-10,-18,9,.52,bank(-11,-18,8,7,0x488074,10.2));
        boat('skiff',-6,-18,10,5,9);flight('crane',4,9,-12,2.26,-3);break;
    case 24:
        leaves(-5,1,19,6,11);leaves(5,-1,20,6,12);boat('open',-1,-7,6.65,1,2.5,'lady');
        leaves(.5,5,5,5,2);butterfly(3,3.2,3,.55);break;
    case 25:
        bank(-6,-1,5.1,5.1,0xd4b878);plant('peach',-6,-2,8,.84);tufts(-5,.3,6,3,56,'flower',.78);
        swim('duck',1,2,2.25,.183);swim('duck',4,-.4,1.98,.223);flight('swallow',4,3,1,1.3,4,-11,16);break;
    case 26:
        build('village',-8,-10,15,.18);build('bridge',8,-12,17);
        plant('plum',-7,1,8,bank(-9,1,5,5));tufts(-7,2,5,4,69,'flower',.82);boat('skiff',9,-5,8,-2,3);break;
    case 27:
        build('village',5,-11,19,-.32);plant('white',-7,-2,8.6);plant('white',10,-6,9);
        walk(-8,5,-2,1);ride('ox',4,.1,4,.1,1.48);flag(2,.23,-6,1.08);break;
    case 28:
        hill(-5,-9,10,10,6,0x876247,.85,.68);plant('maple',-7,-11,7,5.7);plant('gold',11,-8,9);
        for(let i=0;i<3;i++)man('scholar',-6+i*2,-6,.96,.16,5.8);
        man('walk',4,2,1.97,2.6);tufts(6,3,5,4,68,'flower');break;
    case 29:
        plant('green',-10,-2,12,1.36);tufts(-9,3,5,9,103,'reed',.16);perch('oriole',-5.9,7.51,-1.3,1.15);
        boat('open',-1,1,11,-1,1,null,.11);break;
    case 30:
        build('temple',1,-11,17,-.23);
        for(let i=0;i<6;i++)plant('peach',i%2?7:-7+rand()*2,-7+i*2,7+rand()*3);
        butterfly(-3,4,2,.66);butterfly(4,4.2,-3,.54);break;
    case 31:
        for(let i=0;i<7;i++)rock(-13+i*1.8,3+rand()*4,1+rand()*2);
        hill(-14,-14,12,10,10,0x4c776a);break;
    case 32:{
        for(let j=0;j<26;j++)rock(rand()*16-8,-4+rand()*7,rand()*1.56,0x43654a);
        for(let i=0;i<8;i++)plant('pine',rand()*27-14,-4-rand()*7,8+rand()*9);
        const sun=new T.PointLight(0xffc663,37,14);S.add(sun);
        on((t,f)=>sun.position.set(-6+11*f,3,1));break;
    }
    case 33:
        tufts(-9,4,6,6,56,'reed',0);tufts(12,3,6,5,39,'reed',0);
        for(let i=0;i<24;i++){const q=glow(S,-12+rand()*7,rand()*1.7,rand()*3+3,.53,0xfff7bf);on(t=>q.material.opacity=.57+.35*sin(t*2+i))}
        on((t,f)=>{env.sky.moon.value=fade(f,.36,.8);env.sky.phase.value=fade(f,.38,.64)*.73;
            env.sky.sky.value.set(0x865d91).lerp(new T.Color(0x11234e),f);env.sky.rim.value.set(0xff993c).lerp(new T.Color(0x6783a7),fade(f,.38,.98))});break;
    case 37:
        man('scholar',-5,1,2.15,.2);walk(-1,2,11,-4,2.1);flight('wildgoose',7,9,-14,1.52,-1.1,14,-19);plant('dead',-12,-2,9);break;
    case 38:
        build('pagoda',-9,-16,6.45,.26);plant('peach',2,-1,9,bank(3,-1,5,3));plant('plum',5,-3,8,.71);boat('open',-7,2,7,4,6,'scholar');break;
    case 39:
        for(let j=0;j<5;j++)tufts((j-2)*4,0,5,8,69,'flower');
        butterfly(-2,2.5,2,1.45,'bee');butterfly(2.5,2.16,1,1.09,'bee');butterfly(-3.4,3.1,-2,.79,'bee');break;
    case 40:
        hill(4,-17,13,11,13,0x477673,.76,.12);plant('pine',-11,1,9);rock(-3,1,1.89);man('scholar',-3,1,1.88,.89,1.34);
        flight('wildgoose',4,7,-13,1.04,8,-4,19);break;
    case 41:
        build('tower',-9,-10,10,.33);jetty(-8,1,8);man('scholar',-5.6,.8,1.91,0,.71);boat('skiff',1,1,7.7,9,-18);break;
    case 43:{
        plant('green',-5,-3,10);curve(S,[[-5,2,-2],[-3,2,0],[1,2.24,1],[5,3,1]],.29,0x42352a);
        for(let i=-3;i<=4;i++)mesh(S,'ell',0x669d48,i,2.6+i*.17,1.16,.87,.137,.45).rotation.z=.51;
        crit('cicada',-.39,2.92,1.58,2.12,-.14);ball(S,0xa9edff,.9,2.86,1.53,.176);echo(.14,3,1,3.2);break;
    }
    case 44:heavenBridge(true);man('sew',-3,1,1.97,-.48);man('lady',1,1,1.6,.53);build('village',9,-17,18);break;
    case 45:
        plant('pine',-9,1,10,bank(-10,1,5,6));plant('bamboo',9,-2,10,bank(10,-3,6,4));
        for(let j=0;j<10;j++)rock(-7+rand()*6,rand()*5,rand()+.51);
        leaves(5,4,7,5,3);boat('skiff',3,-12,7,1,3);man('lady',8,-.3,1.5,2.51,.8);break;
    case 46:
        build('bridge',-5,-8,17,.16);build('pagoda',-12,-19,5.62,.22);
        plant('maple',-11,-2,9,bank(-11,-2,4,4));plant('maple',10,-6,10,bank(11,-6,5,6));
        boat('skiff',.6,3,10);boat('skiff',7,-9,5.3);echo(-11.8,6,-13,5.72);flight('wildgoose',3,7,-6,1.04,2);break;
    case 47:
        plant('peach',-10,0,10,bank(-11,0,6,4));flight('crane',3,7,-7,4.09,-4.6);boat('open',-5,1,8,3,3,'fisher');swim('fish',5,4,1.67,.7,-.13);break;
    case 49:
        plant('gold',-8,-2,11,bank(-10,-2,6,4));plant('pine',9,.2,9,1.55);for(let j=0;j<9;j++)rock(rand()*9-5,-5+rand()*6,rand()+.67);
        flight('wildgoose',3,3,-5,1.28,8,-8,8);break;
    case 51:
        build('village',-7,-8,15,.34);plant('peach',7,-2,9);
        man('wine',-.8,3,2.37,-.7,.22);man('lady',3.3,2,1.81,3.43,.22);scroll(-3,3.4,3.8);flight('swallow',5,7,-8,1.1,3);break;
    case 53:
        build('tower',-10,-8,10,.56);plant('peach',-15,1,8,bank(-15,1,5,5));jetty(-8,3,6);man('scholar',-6,3,1.57,.73,.73);
        {const sail=boat('sail',1,4,9.75,8,-42,null,.81,2);on((t,f)=>{sail.rotation.y=1.03-.47*f;sail.scale.setScalar(.191*(1-.76*fade(f,.39,.97)))})}break;
    case 54:
        bank(7,-3,8,4);plant('willow',8,-4,7,.68);boat('skiff',-8,4,10,1,-.7);tufts(-11,5,5,4,68,'reed',0);break;
    case 55:
        build('village',2,-11,20,-.27);plant('green',-8,-2,10);plant('green',10,1,7);
        man('wine',-2,2,1.78,-.45);man('scholar',2,1,1.82,PI+.3);grassland(-14,-5,2,'rice');tufts(7,2,7,5,42,'flower');break;
    case 56:
        build('village',6,-10,18,-.23);plant('willow',-8,-4,9);walk(-10,3,-2,1);
        man('child',2,2,1.74,PI+.13);man('child',3.6,1,1.34,PI+.33);break;
    case 57:heavenBridge(false);boat('sail',-5,5,8,3,-23,null,.1,2);break;
    case 58:
        build('village',-6,-9,16,.3);build('pagoda',10,-17,5.7);build('temple',-15,-21,11);
        plant('willow',-12,-3,8,1);plant('peach',11,-5,8,.88);flag(-2,.95,-4,1.31);boat('skiff',7,0,8,-6,3);flight('oriole',4,6,-4,1.04,1);break;
    case 59:
        build('capital',0,-13,24,.21);plant('willow',-11,1,10);plant('willow',12,-4,8);
        for(let j=-2;j<=2;j++)lamp(j*4,3,-4);
        walk(-11,2,8,2);break;
    case 60:
        plant('gold',-6,-3,10);build('temple',9,-10,13,-.14);man('lady',0,2,1.86,1.05,.22);
        line(S,[-6.3,4.6,-2.33],[-2.6,5.94,-.83],.085,0x50382a);
        for(let j=0;j<3;j++)perch('crow',-5.2+j*1.15,5.05+j*.415,-1.89+j*.46,1.29,j===1?PI+.3:-.4);
        break;
    case 62:
        build('village',-5,-11,17,.22);plant('willow',9,0,10);man('wine',-3,2,2.26,-.44);man('walk',1.5,1,2.04,3.55);ride('horse',6,-1,6,-1);break;
    case 63:
        build('village',-10,-12,14);plant('peach',-9,1,9,bank(-10,0,6,4));
        boat('skiff',2,0,11);tufts(-7,1.1,4,3,33,'flower',.81);
        on((t,f)=>{const u=fade(f,.61,1);env.sky.rim.value.set(0x51728d).lerp(new T.Color(0xffc6ac),u);S.children[0].intensity=1.28+u*1.73});break;
    case 64:
        build('capital',1,-15,26,-.17);plant('willow',-11,0,9);plant('willow',11,0,10);
        tufts(0,-3,21,4,376,'grass',.24);tufts(0,3,20,6,58,'grass',.22);walk(-7,1,4,2,1.58);break;
    case 65:
        plant('willow',-8,0,9,bank(-8,-1,6,6));man('scholar',-5.7,1,1.98,.74,.79);
        boat('sail',3,5,7.3,8,-23,null,0,2);flight('wildgoose',1,7,-8,2.3,2);break;
    case 66:build('temple',-13,-14,11);boat('sail',-6,3,11.3,5,-8,null,.2,2);flight('wildgoose',8,9,-8,1.27,2);break;
    case 67:boat('skiff',-6,-10,9,5,8);hill(-15,-14,9,11,16,0x354057);break;
    case 68:
        build('temple',-3,-13,17,.36);plant('peach',-9,1,9);plant('peach',7,0,8.6);man('qin',-2,2,2.1,-.94);walk(9,1,1.7,1);break;
    case 69:
        build('gate',-5,-16,19,.15);man('guard',2,1,1.96,PI+.49);tufts(-4,2,5,4,39,'flower');flag(-6,.27,-7,1.63);break;
    case 71:
        build('temple',-9,-12,17,.33);man('lady',-.84,2,2.08,-.79,.23);lamp(-4,2,2,.65);
        for(let i=0;i<12;i++){const g=glow(S,0,0,0,.74,0xfcf85a);on(t=>g.position.set(1+4*cos(t*.69+i),2.24+sin(t*1.28+i)*1.71,1+3*sin(t*.74+i)))}
        break;
    case 72:heavenBridge();flight('swallow',9,7,-9,1.2,2,15,-11);plant('pine',-11,0,9);break;
    case 73:
        hill(-9,-16,12,8,9,0xad7451);plant('gold',-8,2,9);flight('crane',1,1,0,6.3,12,-7,7);break;
    case 75:
        for(let i=0;i<6;i++)plant('bamboo',-12+4.7*i,-6-rand()*5,10+rand()*5);
        plant('bamboo',-8,4,12);plant('bamboo',9,3,11);man('qin',-1,2,2.63,-.93);tufts(-4,.2,6,5,53);echo(.4,2.1,3.3,2.37,1.23);break;
    case 76:
        build('capital',0,-14,24,.13);plant('willow',8,1,10);plant('willow',-9,-2,8);man('flute',-1,2,2.14,-.62,.25);echo(.75,3.8,2,4.81);for(let j=0;j<5;j++)lamp(-9+j*4.4,3,-7,.38);break;
    case 78:
        for(let i=0;i<9;i++)plant(['peach','plum','white'][i%3],-12+i*3,-5-rand()*6,5+rand()*5);
        grassland(-13,13,1,'flower',178);butterfly(1,3,1,1.12);break;
    case 79:
        for(let i=0;i<5;i++)box(S,0x887253,0,.34+i*.54,-2,15-i*1.43,.64,10-i*.85);
        man('scholar',-.2,-1,2.21,1.13,2.86);break;
    case 80:
        hill(-5,-13,16,11,16,0x467368,.82,.14);hill(10,-16,13,9,11,0x5a8b74);
        build('temple',-5,-13,5,.4,15.76);plant('pine',-9,3,9);flight('wildgoose',5,5,-3,1.5,9,10,-13);break;
    case 81:
        build('village',-8,-9,18,.17);build('village',9,-8,17,-.34);boat('skiff',-4,2,10,4,1);
        for(let j=0;j<9;j++)lamp(j*3.7-14,2.75,-3.1,.42);echo(-5,4,-4,4.2);break;
    case 83:
        build('village',-9,-16,15);plant('gold',-11,-1,9);plant('maple',11,0,10);
        ride('ox',8,-3,-10,-3);ride('rider',13,4,-5,4,1.48);man('scholar',-8,6,1.81,.73);break;
    case 84:
        build('tower',-6,-9,14,.41);plant('pine',-13,-8,8,1.02);plant('gold',-1,-6,5,1.03);
        flight('crane',1,9,-2,6.7,6,-7,20);boat('sail',5,0,8,12,-16,null,1,2);break;
    case 86:boat('sail',-5,-24,10,4,7,null,.31,2);build('tower',17,-26,7,.24);break;
    case 87:
        build('pagoda',-12,-16,5.6,0,undefined,'hangzhou');build('bridge',5,-8,17,.17);
        plant('willow',-9,0,10,bank(-10,0,5,5));tufts(-7,2,5,5,44,'flower',.81);
        flight('swallow',5,4,1,1.26,4);perch('oriole',-5.8,6.5,-1,1.1);boat('skiff',4,1,7.6);break;
    case 88:
        build('gate',-1,-13,21,.31);flag(-8,1,-9,1.4);plant('dead',10,0,9);man('scholar',-3,2,2.04,-.57,.25);
        tufts(-4,3,19,6,170,'grass');scroll(.2,2.4,3);flight('wildgoose',3,4,-4,1.24,6);break;
    case 90:{
        bank(-4,1,6,5,0xc49860);let p=group(S,-3,.53,1,1,.1);
        line(p,[0,0,0],[2.6,4,0],.15,0x655344);line(p,[1.3,3.67,0],[3.33,2.68,0],.124,0x867362);
        mesh(p,new T.ConeGeometry(.29,1.91,7),0x81775f,3,4.65,0).rotation.z=-.57;ring(env,-.5,4,2.6);
        boat('sail',5,0,8,8,-16);break;
    }
    case 92:
        build('gate',1,-13,21,.17);man('scholar',-3,2,2.17,-.29,.22);walk(-.1,2,12,-4);ride('horse',8,-4,8,-4);break;
    case 93:
        build('tower',-10,-16,10,.19,undefined,'yueyang');jetty(-6,1,9);man('fisher',-3,1,1.9,-.08,.7);
        ring(env,1.8,1.44,2);swim('fish',3,1.38,1.4,.51,-.17);break;
    case 94:flight('wildgoose',1,1,2,9.2,15,-7,7);break;
    case 95:
        build('village',-2,-8,21,.16);lamp(-3,2,-2);man('guard',1,3,1.99,3.56);man('guard',3.6,3,1.96,3.36);
        man('lady',-2,2,1.92,-.53);walk(-4,-2,-13,-3,1.55);break;
    case 96:
        build('village',-5,-8,20,.24,undefined,'chengdu');plant('bamboo',10,-6,11);
        man('scholar',-.6,3,1.94,-.36);man('child',6,1,1.33,3.5);break;
    case 98:
        build('temple',-1,-12,19,.26);plant('peach',-11,-5,10,1);plant('pine',9,-9,12,1);
        leaves(-2,2,11,12,8);flight('oriole',3,6,-4,1.2,4);echo(1,5,-10,6.4);break;
    case 99:
        build('gate',-5,-16,22,.27);man('scholar',-4,4,1.97,-.09);ride('rider',0,1,14,-2,1.83);
        ride('horse',-7,2,-7,2);plant('willow',10,-4,9);break;
    case 100:
        hill(-16,-16,10,9,15,0xd3e1ee);boat('sail',-5,2,12,8,-18,null,.27,2);
        on((t,f)=>{let k=fade(f,.46,.97);env.sky.sky.value.set(0x202436).lerp(new T.Color(0x589bdd),k);env.sky.veil.value=1-k});break;
    case 101:{
        plant('dead',-9,-2,9,bank(-9,-1,6,4));const live=plant('green',-7,-4,10,.78);
        on((t,f)=>live.scale.setScalar(1+8*fade(f,.17,.84)));
        let wreck=boat('open',-4,3,8);on(()=>{wreck.rotation.x=.83;wreck.position.y=-.42});
        for(let j=0;j<6;j++)boat('sail',-8+3*j,-19+2*j,6+j*.84,14-1.61*j,-11+2.5*j,null,.2,j+2);break;
    }
    case 103:
        build('village',3,-10,18,-.15);walk(-10,4,-2,1);plant('dead',-7,-3,11);plant('maple',10,1,12);tufts(-2,1,16,8,154,'reed');break;
    case 105:
        build('village',-9,-13,16,.29);jetty(0,2,19,4);walk(-7,2,7,2,1.77,.73);
        for(let j=0;j<18;j++){
            let p=ball(S,0x63584a,-7+j*.81,.709,2+.19*(j%2?1:-1),.23,.019,.093);
            on((t,f)=>p.visible=f>j/18);
        }
        plant('white',-11,-2,10,1.07);swim('duck',6,-8,1.4);break;
    case 106:
        build('tower',-4,-10,12,.44,undefined,'yongji');flag(-7,5,-6,1.7);
        plant('willow',10,0,9,bank(11,1,5,6));tufts(6,4,5,3,47,'reed',0);flight('wildgoose',6,10,-9,1.24,-7);break;
    default:throw Error('缺少第'+id+'首诗的场景');
    }
}
const study=[8,34,48,74,82,91,107],border=[35,36,42,50,52,61,70,77,85,89,97,102,104,108];
export function makePlay(id){
    const score=scores[id],{kind,light,mode,dolly}=score;
    const env=landscape(id,kind,light,mode);
    if(study.includes(id))chamber(env);
    else if(border.includes(id))frontier(env);
    else stage(env);
    weather(env);
    let yaw=0,pitch=0,scale=1;
    const room=study.includes(id);
    return {
        env,score,
        reset(){yaw=pitch=0;scale=1},
        turn(dx,dy){yaw=clamp(yaw-dx*.0047,room?-.67:-PI,room?.67:PI);pitch=clamp(pitch+dy*.003,-.11,room?.51:.97)},
        zoom(d){scale=clamp(scale*d,.47,room?1.3:1.72)},
        remove(){env.disposeClimate?.();discard(env)},
        draw(renderer,cam,t,f,W,H,panel,phone,clean=false){
            for(const fn of env.tick)fn(t,f);
            dusk.value=env.night?.86:0;windTime.value=t;
            let k=smooth(f),angle=yaw+.037*sin(.38*t+id),b=(room?.127:.151)+pitch;
            let r=score.r*scale,focus=score.h;
            if(dolly==='up'){b+=.068*(1-k);focus+=3.8*k-1.75;r*=1.06-.09*k}
            if(dolly==='in'){r*=1.12-.25*k;angle+=.125*(k-.5)}
            if(dolly==='away'){r*=.81+.4*k;angle+=.133*(.5-k)}
            if(dolly==='across'){angle+=.285*(k-.5);r*=.952+.079*sin(f*PI)}
            if(dolly==='glide'){b-=.056;angle+=.14*sin(f*PI)}
            if(dolly==='pan')angle+=.53*(k-.5);
            if(id===4){b=.101+pitch;env.sky.orb.value.set(.018,.073+f*.095,-1)}
            if(id===8||id===91||id===74||id===107||id===34)env.sky.orb.value.x=(id===8||id===107?-.081:.069);
            if(room)env.sky.orb.value.y=.109+.018*sin(f*PI);
            else env.sky.orb.value.y=Math.min(env.sky.orb.value.y,.249-b+pitch);
            let width=clean?W:phone?W:W-panel.width-20,height=clean?H:phone?H-panel.height:H;
            if(phone&&!clean){height=Math.min(height,H*.63);angle*=.85}
            const virtualHeight=Math.max(1,Math.min(height,width/(phone?1:1.13)));
            cam.near=.15;cam.far=590;
            cam.fov=2*Math.atan(Math.tan(.332)*H/virtualHeight)*180/PI;
            cam.position.set(r*sin(angle)*cos(b),focus+r*sin(b),r*cos(angle)*cos(b));
            cam.lookAt(0,focus,0);
            cam.setViewOffset(W,H,(W-width)/2,(H-height)/2-(phone&&!clean?22:0),W,H);
            cam.updateMatrixWorld();
            env.animateClimate?.(f);renderer.render(env.scene,cam);
        }
    };
}
