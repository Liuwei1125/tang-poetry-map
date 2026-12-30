import {cardPlaces} from './card-places.js';
import {poems} from './poems.js';
import {$} from './view.js';

const tau=Math.PI*2, clamp=n=>Math.max(0,Math.min(1,n)), pick=n=>(n*.61803398875)%1;
const ease=t=>(t=clamp(t),t*t*(3-2*t)), mix=(a,b,t)=>a+(b-a)*t;
const featured=[30,23,15,1,46,20,13,24,35,6,14,72];

// Keep the orbit in screen space. The last part of each path, and the
// lingering sparks, track the actual 3D coordinates even while zooming.
export function overture(atlas,camera){
    const places=cardPlaces(atlas);
    const stage=$('stage'),root=$('overture'),stars=$('starDust'),field=$('skyCards'),ctx=stars.getContext('2d');
    let deck,age,then,W,H,home,distance,dim,hero,settled;
    const smallMotion=matchMedia('(prefers-reduced-motion: reduce)');
    function start(view){
        home={...view};then=null;age=0;deck=[];settled=false;
        // Distribute poems from the same town over the full descent.
        const used=new Map();
        const order=[...featured,...places.map(p=>p.id).filter(id=>!featured.includes(id)).sort((a,b)=>pick(a)-pick(b))];
        const repeats=places.map(p=>places.filter(q=>p.place===q.place).length);
        for(const [i,id] of order.entries()){
            const {place,point}=places[id-1],rank=used.get(place)||0;
            used.set(place,rank+1);
            const lane=i<12?0:i<44?1:2;
            const idx=i-[0,12,44][lane],u=pick(id*31),v=pick(id*13);
            const node=document.createElement('div');
            node.dataset.poem=id;node.dataset.ring=lane;
            const pic=new Image();pic.alt='';window.frameImage(pic,id);node.append(pic);
            if(!lane){
                const slip=document.createElement('span');slip.textContent=poems[id-1].title;node.append(slip);
            }
            field.append(node);
            // The foreground paintings leave last. Offset the waves to keep
            // different copies of the same pin distinct.
            const n=repeats[id-1];
            const fall=n>1?(n-rank-.45)/n:lane===0?.78+v*.22:.05+v*.76;
            deck.push({node,place,point:point.clone(),dest:point,lane,u,v,
                angle:tau*(idx/[12,32,64][lane]+.03*lane),delay:.025+u*.46,
                land:3.57+1.29*fall,flight:.86+u*.22,trail:[]});
        }
        stage.inert=true;
        document.body.classList.add('opening');
        root.hidden=false;
        root.tabIndex=-1;root.style.outline='none';root.focus({preventScroll:true});
        return size();
    }
    function size(reset){
        if(reset)home=reset;
        W=innerWidth;H=innerHeight;
        const res=Math.min(devicePixelRatio,1.65);
        stars.width=W*res;stars.height=H*res;ctx.setTransform(res,0,0,res,0,0);
        hero=Math.min(W*.103,H*.172,205);
        if(W<H)hero=Math.min(W*.147,H*.084);
        for(const c of deck)c.trail.length=0;
        // On portrait screens use a wider lens instead of clipping the far bank.
        const r=Math.max(2350,3450*H/W+180);
        distance=Math.min(5500,r);dim=distance/r;
        camera.zoom=dim;
        return {x:705,y:38,z:751,a:0,b:1.02,r:distance,fx:0,fy:0};
    }
    function stop(){
        if(!deck)return;
        field.replaceChildren();deck=null;
        root.hidden=true;stage.inert=false;
        document.body.classList.remove('opening');
        if(age>=6.22&&!smallMotion.matches){
            for(const el of stage.querySelectorAll('header,nav,#orientation,#zoom,#openCards,#labels')){
                el.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});
            }
        }
        camera.zoom=1;
        document.body.dataset.ready='true';
        return {...home};
    }
    function tick(now){
        if(!document.hidden&&then!=null)age+=Math.min(.18,(now-then)*.001);
        then=now;
        if(age>=6.22)return stop();
        if(age<4.88)return;
        const f=ease((age-4.88)/1.34);
        camera.zoom=mix(dim,1,f);
        const view={x:705,y:38,z:751,a:0,b:1.02,r:distance,fx:0,fy:0};
        // Interpolate apparent scale, not the raw distance to the subject.
        for(const k in view)view[k]=k==='r'?1/mix(1/view[k],1/home[k],f):mix(view[k],home[k],f);
        return view;
    }
    function star(x,y,r,alpha){
        ctx.globalAlpha=alpha;ctx.fillStyle='#fff4bc';ctx.beginPath();
        ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+.7,y-.8,x+r*.75,y);
        ctx.quadraticCurveTo(x+.7,y+.8,x,y+r);ctx.quadraticCurveTo(x-.7,y+.8,x-r*.75,y);
        ctx.quadraticCurveTo(x-.7,y-.8,x,y-r);ctx.fill();
    }
    function draw(){
        const t=age, cx=W*.5,cy=H*.495,dissolve=ease((t-2.59)/1.29);
        const rx=Math.min(W*(W<H?.37:.338),H*.75),ry=Math.min(H*.327,W*.69);
        const reveal=ease((t-.1)/1.12),end=ease((t-5.32)/.86);
        $('introVeil').style.opacity=1-.7*dissolve-.3*ease((t-4.49)/1.06);
        $('introTitle').style.opacity=reveal*(1-ease((t-2.59)/.65));
        $('introTitle').style.transform='translate(-50%,-50%) scale('+(.85+.18*reveal+.02*t-.24*dissolve)+')';
        $('skipIntro').style.setProperty('--intro',clamp(t/6.22));
        ctx.clearRect(0,0,W,H);
        if(dissolve<1){
            const alpha=(1-dissolve)*reveal;
            for(let j=0;j<5;j++){
                ctx.lineWidth=j===1?1.1:.55;ctx.globalAlpha=(j===1?.45:.24)*alpha;
                ctx.strokeStyle='#efca7e';ctx.beginPath();
                const factor=.88+j*.093;
                const tilt=Math.sin(j*4+t*.26)*.13;
                ctx.ellipse(cx,cy,rx*factor,ry*factor,tilt,0,tau);ctx.stroke();
                for(let m=0;m<4;m++){
                    const a=t*.51+j*.59+m*1.571;
                    const x=rx*factor*Math.cos(a),y=ry*factor*Math.sin(a);
                    star(cx+x*Math.cos(tilt)-y*Math.sin(tilt),cy+y*Math.cos(tilt)+x*Math.sin(tilt),2+j,alpha*.9);
                }
            }
            for(let j=1;j<280;j++){
                const a=j*7.41+t*(.18+.23*pick(j*13)),d=.63+.93*pick(j*5);
                ctx.globalAlpha=alpha*(.42+.38*Math.cos(j+3*t));ctx.fillStyle='#ffe3a0';
                const s=.65+pick(j*7)*1.8;
                ctx.fillRect(cx+Math.cos(a)*rx*d,cy+Math.sin(a)*ry*d,s,s);
            }
        }
        const marks=new Map();
        for(const c of deck){
            const {node,lane,u,v,angle,land,delay}=c,dt=t-land;
            if(t<delay)continue;
            const p=c.point.copy(c.dest).project(camera),tx=(1+p.x)*W/2,ty=(1-p.y)*H/2;
            if(dt>=0){
                if(!node.hidden)node.hidden=true;
                if(p.z<1&&(!marks.has(c.place)||marks.get(c.place)[2]>dt))marks.set(c.place,[tx,ty,dt,v]);
                continue;
            }
            const progress=clamp((t-delay)/(1.33-.22*v));
            const enter=1-(1-progress)**3,fall=ease(1+dt/c.flight);
            const a=angle+.40*t+.48*lane-1.64*(1-enter)-.37+.52*fall;
            const sin=Math.sin(a),cos=Math.cos(a);
            const ring=lane===0?1:lane===1?1.26+u*.3:1.59+u*.61;
            const spread=ring+(2.3+1.6*v)*(1-enter);
            const x=mix(cx+cos*rx*spread,tx,fall);
            const y=mix(cy+sin*ry*spread,ty,fall)-Math.sin(fall*Math.PI)*H*(.09+.1*v);
            const depth=sin*.5+.5;
            const width=hero*[.87+.24*depth,.34+u*.25,.15+u*.15][lane]*(1+.62*(1-enter))*(1-fall**1.6);
            const zturn=sin*.08+cos*.22+(1-enter)*(v-.5)*4+(2*u-1)*fall*1.45;
            const tilt=cos*.36+(1-enter)*tau*(v>.5?1:-1)+fall*2.78;
            node.style.transform='translate3d('+x+'px,'+y+'px,0) perspective(690px) rotateZ('+zturn+'rad) rotateY('+tilt+'rad) rotateX('+(-.17*sin+fall*.96)+'rad) scale('+Math.max(.002,width/160)+')';
            node.style.opacity=clamp(progress*5)*[1,.88,.61][lane]*(1-ease((fall-.94)/.06));
            if(lane===0)node.style.zIndex=Math.round(12+depth*12);
            if(fall>.04||(!lane&&progress<1)){
                c.trail.push([x,y,t]);
                while(c.trail[0][2]<t-.18)c.trail.shift();
                ctx.lineWidth=lane===0?1.5:.7;ctx.strokeStyle='#fff0ab';ctx.globalAlpha=.57*Math.sin((fall||progress)*Math.PI);
                ctx.beginPath();for(const [a,b] of c.trail)ctx.lineTo(a,b);ctx.stroke();
            }
        }
        if(marks.size){
            if(!settled&&t>=4.87){settled=true;field.replaceChildren()}
            const scale=.5+.5*clamp((Math.min(W,H)-310)/450+(t-4.88)*.78);
            for(const [x,y,dt,v] of marks.values()){
                const spark=1-ease(dt/.65),pulse=.5+.46*Math.cos(6*dt+v*9);
                const r=(9+spark*18+pulse*4)*scale;
                ctx.globalAlpha=(1-end)*(.62+.38*pulse);
                const halo=ctx.createRadialGradient(x,y,0,x,y,r);
                halo.addColorStop(0,'#fff9cb');halo.addColorStop(.29,'#ffb139be');halo.addColorStop(1,'#ffad0000');
                ctx.fillStyle=halo;ctx.fillRect(x-r,y-r,2*r,2*r);
                if(spark>0){
                    ctx.globalAlpha=spark*.9;ctx.strokeStyle='#fff1ad';ctx.lineWidth=1.5;
                    ctx.beginPath();ctx.ellipse(x,y,(4+dt*46)*scale,(2+dt*29)*scale,0,0,tau);ctx.stroke();
                }
                star(x,y,(4+5*pulse+spark*10)*scale,(1-end)*(.7+.3*pulse));
            }
        }
        ctx.globalAlpha=1;
    }
    return {start,tick,stop,size,draw,get active(){return !!deck},get auto(){return !smallMotion.matches}};
}
