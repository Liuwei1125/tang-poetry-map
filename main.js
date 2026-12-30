import * as T from 'three';
import {trails} from './trails.js';
import {seasons} from './seasons.js';
import {makeWorld,V} from './atlas.js';
import {animateWorld} from './life.js';
import {poems,leads,localities} from './poems.js';
import {ambience} from './ambience.js';
import {reader} from './reader.js';
import {$,heaven,icon,prepare} from './view.js';
import {overture} from './overture.js';
import {collection} from './collection.js';
import {hasCard} from './listened.js';
import {init} from './seasons108/preferences.js';

init();

const cap=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=u=>u*u*(3-2*u),mix=(a,b,v)=>a*(1-v)+b*v;
async function openAtlas(){
    const canvas=$('world'),scene=new T.Scene();
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const camera=new T.PerspectiveCamera(35,1,2,6800);
    const atlas=await makeWorld(scene);
    const animate=animateWorld(scene,atlas),{sites}=atlas;
    prepare();
    const climate=seasons(scene);
    const small=()=>innerWidth<=760&&innerHeight>530;
    const top=()=>({x:small()?966:932,y:5,z:small()?840:854+cap((innerWidth/innerHeight-1.61)*320,0,78)*cap((950-innerHeight)/185,0,1),r:small()?2025:cap(1640*Math.pow(1.68*innerHeight/innerWidth,.52),1390,2185),a:-.054,b:.653,fx:0,fy:0});
    const overhead=()=>({x:863,y:0,z:853,r:small()?2570:Math.min(3290,Math.max(2600,3430*innerHeight/innerWidth)),a:0,b:1.566,fx:0,fy:0});
    let flat=false;
    function perspective(value){
        flat=value;
        document.body.classList.toggle('flat',flat);
        icon('elevation',flat?'cube':'flat',flat?'立体山水':'俯瞰地图');
        $('elevation').querySelector('span').textContent=flat?'立体':'俯瞰';
    }
    $('elevation').onclick=()=>{perspective(!flat);home(true)};
    const waterText=[['黄河',777,292,-6],['长江',791,1131,-22],['东海',1802,979,90],['秦岭',725,798,11],['太行山',1115,403,81],['洞庭湖',1070,1183,0],['祁连山',234,422,18],['南岭',953,1527,-7]];
    const captions=waterText.map(([txt,x,z,a])=>{
        const el=document.createElement('div');el.textContent=txt;$('rivers').append(el);return {el,v:V(x,atlas.ground(x,z)+12,z),a};
    });
    let view=top(),flight=null,paused=false,night=false,dark=0,labels=true;
    let W=innerWidth,H=innerHeight,time=0;
    let last=performance.now(),duration=0;
    const library=$('library');
    const cam=new T.PerspectiveCamera();
    const stageAudio=ambience();
    const book=reader({stageAudio,renderer,cam,climate,playback:motion,state:()=>paused,exit(follow){
        climate.leave(follow);
        $('world').animate([{opacity:.39},{opacity:1}],{duration:430});
        draw.previous=null;
    }});
    const tour=trails({stageAudio,scene,atlas,camera,climate,
        begin(id){if(paused)motion();book.prepareRoute(id)},
        focus(p,tracking=false){
           if(tracking){
              flight=null;
              const k=1-Math.exp(-tracking*3.35);
              for(const [key,value] of Object.entries(p)){
                  view[key]=['x','z','y'].includes(key)?value:mix(view[key],value,k);
              }
           }
           else{perspective(false);fly(p,1180)}
        },
        restore(){fly(flat?overhead():top(),860)},
        read(id,ids,visit){flight=null;book.open(id,ids,false,visit)}
    });
    $('author').onclick=()=>{
        const name=poems[Number(document.body.dataset.poem)-1]?.author;
        if(name){book.stop();tour.selectByName(name)}
    };
    const pins=[];
    const major=['changan','wuhan','chengdu','yangzhou','liangzhou'];
    const more=Object.entries(localities).map(([place,[x,z]])=>({place,x,z,n:poems.find(p=>p.place===place)?.id})).filter(p=>p.n);
    for(const [key,[id,name]] of [...Object.entries(leads),...more.map(p=>[p.place,[p.n,p.place]])]){
        const el=document.createElement('button');
        const extended=!sites[key];
        el.className='label'+(major.includes(key)?' key':extended?' minor':'');
        el.innerHTML='<span>'+name+'</span><em></em>';
        el.setAttribute('aria-label',name+' · '+poems[id-1].title);
        el.onclick=()=>{flight=null;book.open(id)};
        el.dataset.place=key;
        $('labels').append(el);
        const p=sites[key]||more.find(q=>q.place===key);
        const v=V(p.x,extended?atlas.ground(p.x,p.z)+7:p.y+p.size.y+3,p.z);
        pins.push({id:key,el,v,point:new T.Vector3(),extended,works:poems.filter(p=>p.place===name)});
    }
    pins.sort((a,b)=>Number(major.includes(b.id))-Number(major.includes(a.id)));
    function markPlaces(){
        for(const pin of pins){
            const count=pin.works.filter(p=>hasCard(p.id)).length;
            pin.el.classList.toggle('visited',count>0);
            pin.el.title=count?'此地点亮 '+count+' / '+pin.works.length+' 张诗卡':'';
        }
        draw.previous=null;
    }
    markPlaces();
    addEventListener('poem-cards-changed',markPlaces);
    const intro=overture(atlas,camera);
    const direct=Number(/^#poem=(\d+)$/.exec(location.hash)?.[1]);
    function showIntro(){
        if(tour.active||book.active||intro.active)return;
        climate.hide();stageAudio.hide();
        flight=null;draw.previous=null;
        view=intro.start(view);
    }
    $('skipIntro').onclick=()=>{
        if(intro.active){view=intro.stop();draw.previous=null}
    };
    collection({listen(id){flight=null;book.listen(id)},browse:book.browse,replay:showIntro});
    function resize(){
        W=innerWidth;H=innerHeight;
        renderer.setPixelRatio(Math.min(devicePixelRatio,W>1750?1.23:1.6));
        renderer.setSize(W,H,false);
        heaven();
        if(intro.active){view=intro.size(flat?overhead():top());draw.previous=null}
        else if(tour.active)tour.resize();else if(view.r>1310||view.fx||view.fy){view=flat?overhead():top();flight=null}
    }
    window.addEventListener('resize',resize);resize();
    if(!poems[direct-1]&&intro.auto)showIntro();
    function fly(end,ms=1700){
        const start={...view};
        end.a=start.a+Math.atan2(Math.sin(end.a-start.a),Math.cos(end.a-start.a));
        const extra=cap(Math.hypot(end.x-start.x,end.z-start.z)*.44-85,0,650);
        flight={start,end,ms,extra,age:0};
    }
    function labelPositions(){
        if(tour.active){tour.project();return}
        const placed=[];
        $('rivers').hidden=!(labels&&view.b>1.32);
        if(!$('rivers').hidden)for(const p of captions){
            const pt=p.v.clone().project(camera);
            p.el.style.transform='translate('+((pt.x*.5+.5)*W)+'px,'+((.5-pt.y*.5)*H)+'px) translate(-50%,-50%) rotate('+p.a+'deg)';
        }
        for(const pin of pins){
            const {el,v,point}=pin;
            if(!labels||(pin.extended&&view.r>(flat?1920:1170)&&!el.classList.contains('visited'))){el.hidden=true;continue}
            point.copy(v).project(camera);
            let x=(point.x*.5+.5)*W,y=(-point.y*.5+.5)*H;
            if(point.z>=1||point.z<0||x<17||x>W-17||y<24||y>H-8){el.hidden=true;continue}
            const push=(view.r>1100&&view.b<1.15&&!small()&&Math.abs(Math.sin(view.a))<.2&&Math.cos(view.a)>0);
            const ahead=push&&pin.id==='suzhou'?30:push&&pin.id==='yueyang'?29:push&&pin.id==='liangzhou'&&y<184?56:0;
            const offsets=[ahead,0,43,-43,69,-69];
            const ok=(dx,dy)=>x+dx>31&&x+dx<W-31&&y+dy>60&&y+dy<H-14&&
             !(x+dx>W-94&&y+dy>H-224)&&!(x+dx<(small()?95:202)&&y+dy>H-(small()?153:204))&&!(x+dx<W*.255+38&&y+dy<(small()?149:Math.min(185,.14*H+65)))&&!(x+dx>W-(small()?215:495)&&y+dy<(small()?88:119))&&
             !(Math.abs(x+dx-W*.5)<(small()?186:257)&&y+dy>H-(small()?74:111))&&
             !placed.some(p=>Math.abs(p.x-x-dx)<(small()?58:78)&&Math.abs(p.y-y-dy)<(small()?41:44));
            let dx=offsets.find(d=>ok(d,0)),dy=0;
            // The western pass sits under the cartouche in the northwest.
            // Point below its walls so neither its marker nor the title is obscured.
            if(pin.id==='dunhuang'&&dx===undefined&&x<W*.34&&y>40&&!small()){
                const base=V(sites.dunhuang.x,sites.dunhuang.y+5,sites.dunhuang.z).project(camera);
                x=(base.x*.5+.5)*W;y=(.5-base.y*.5)*H;
                const safe=flat?Math.max(127,W*.082):Math.min(185,.14*H+65);
                dy=Math.max(53,safe+31-y);
                dx=cap(x,54,W-56)-x;
                if(flat&&x<300)dx+=-24;
            }
            if(dx===undefined){dy=-32;dx=offsets.find(d=>ok(d,dy));}
            if(dx===undefined){el.hidden=true;continue}
            const stem=el.lastElementChild;
            stem.style.transform='rotate('+Math.atan2(dx,15-dy)+'rad)';
            stem.style.height=Math.hypot(dx,15-dy)+'px';
            stem.style.zIndex=dy>0?'-1':'0';
            x+=dx;y+=dy;
            placed.push({x,y});
            el.hidden=false;
            el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)';
        }
    }
    function arrange(){
        const {x,z,y,r,a,fx,fy}=view;
        let b=view.b;
        {
            const near=atlas.ground(x+r*Math.cos(b)*Math.sin(a),z+r*Math.cos(b)*Math.cos(a));
            b=Math.max(b,Math.asin(cap((near+21-y)/r,0,.96)));
        }
        const c=Math.cos(b);
        camera.position.set(x+r*c*Math.sin(a),y+r*Math.sin(b),z+r*c*Math.cos(a));
        camera.lookAt(x,y,z);
        camera.setViewOffset(W,H,W*fx,H*fy,W,H);
        camera.updateMatrixWorld();
        $('dial').style.transform='rotate('+a+'rad)';
        $('sky').style.opacity=cap((.938-b)*4.6,0,1)*cap(1+fy*4,.2,1);
        if(!intro.active)labelPositions();
    }
    function home(keepMode=false){
        if(book.active){book.stop();return}
        if(tour.active){tour.close();return}
        if(keepMode!==true)perspective(false);
        fly(flat?overhead():top(),1020);
    }
    function motion(){
        paused=!paused;stageAudio.pause(paused);
        icon('motion',paused?'play':'pause',paused?'播放动画':'暂停动画');
        if(paused&&book.active)book.interrupt();
        if(book.active)book.paused();
        else if(tour.active)tour.freeze(paused);
    }
    $('home').onclick=home;
    $('motion').onclick=motion;
    $('tags').onclick=()=>{
        labels=!labels;$('tags').setAttribute('aria-pressed',labels);
        icon('tags',labels?'pin':'off',labels?'隐藏地名':'显示地名');
    };
    $('north').onclick=()=>fly({...view,a:0},710);
    function interrupt(){
        if(book.active)book.interrupt();
        if(tour.active&&!book.active)tour.pause();
        flight=null;
    }
    function zoom(f,button=false){
        if(book.active){book.zoom(f);return}
        const r=cap((flight&&flight.ms===310?flight.end.r:view.r)*f,166,flat?3450:2530);
        interrupt();
        if(button)fly({...view,r},310);else view.r=r;
    }
    $('plus').onclick=()=>zoom(.72,true);$('minus').onclick=()=>zoom(1.39,true);
    const ray=new T.Raycaster();
    const floor=new T.Plane(V(0,1,0),0);
    const terrainPick=(x,y)=>{
        ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},camera);
        return ray.ray.intersectPlane(floor,new T.Vector3());
    };
    function pan(dx,dy){
        if(book.active)return;
        const scale=2*view.r*Math.tan(17.5*Math.PI/180)/H,a=view.a;
        dx*=scale;dy*=scale/Math.sin(view.b);
        view.x=cap(view.x-dx*Math.cos(a)-dy*Math.sin(a),25,1680);
        view.z=cap(view.z+dx*Math.sin(a)-dy*Math.cos(a),222,1500);
    }
    const points=new Map();
    let down=null;
    const pinch=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e);down=points.size===1?e:null;
    };
    canvas.onpointermove=e=>{
        const prev=points.get(e.pointerId);if(!prev)return;
        const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;
        if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<4)return;
        down=null;
        interrupt();
        if(points.size===2){
            const length=pinch();points.set(e.pointerId,e);zoom(length/Math.max(1,pinch()));
            pan(dx*.5,dy*.5);return;
        }
        if(book.active)book.turn(dx,dy);
        else if(e.buttons===2||e.shiftKey||e.buttons===4)pan(dx,dy);
        else{view.a-=dx*.0051;view.b=cap(view.b+dy*.0044,.22,1.566);if(flat&&view.b<1.2)perspective(false)}
        points.set(e.pointerId,e);
    };
    canvas.onpointerup=e=>{
        points.delete(e.pointerId);
        if(down&&e.button===0&&!book.active&&!tour.active){
            terrainPick(e.clientX,e.clientY);
            const id=ray.intersectObjects(atlas.targets,false)[0]?.object.userData.id;
            if(id){flight=null;book.open(leads[id][0])}
        }
        down=null;
    };
    canvas.onpointercancel=e=>{points.delete(e.pointerId);down=null};
    canvas.ondblclick=e=>{
        if(book.active||tour.active)return;
        const p=terrainPick(e.clientX,e.clientY);
        if(p)fly({...view,x:cap(p.x,35,1670),z:cap(p.z,229,1480),r:Math.max(256,view.r*.55)},780);
    };
    canvas.onwheel=e=>{
        e.preventDefault();
        const pos=terrainPick(e.clientX,e.clientY),r=view.r;
        zoom(Math.exp(cap(e.deltaY*(e.deltaMode?21:1)*.0012,-.36,.36)));
        if(pos&&!book.active){
            const d=(1-view.r/r)*.88;
            view.x=cap(view.x+(pos.x-view.x)*d,12,1690);
            view.z=cap(view.z+(pos.z-view.z)*d,190,1520);
        }
    };
    window.addEventListener('keydown',e=>{
        if(intro.active){
            if(e.key==='Escape')$('skipIntro').click();
            return;
        }
        if(e.key==='Escape'&&stageAudio.popup){stageAudio.hide();return}
        if(e.key==='Escape'&&climate.popup){climate.hide();return}
        if(document.querySelector('dialog[open]')||(['INPUT','SELECT'].includes(e.target.tagName)&&e.key!=='Escape'))return;
        if(e.key==='Escape'||e.key==='Home')home();
        if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();motion()}
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
            const n=e.key==='ArrowLeft'?-1:1;if(book.active)book.move(n);else if(tour.active)tour.step(n);else fly({...view,a:view.a+n*.26},360);
        }
        if(e.key==='='||e.key==='+')zoom(.78,true);
        if(e.key==='-')zoom(1.28,true);
    });
    let first=true;
    function draw(now){
        const dt=cap((now-last)*.001,0,.15);last=now;
        const muted=$('artDialog').open||$('look').open||library.open||$('poetList').open||$('cardBook').open||document.hidden;
        if(muted&&!first){requestAnimationFrame(draw);return}
        if(intro.active){
            const next=intro.tick(now);
            if(next)view=next;
            else if(draw.previous==='intro'){intro.draw();requestAnimationFrame(draw);return}
        }
        climate.advance(dt,paused||(!book.active&&tour.resting));
        if(book.active){
            flight=null;book.frame(dt);requestAnimationFrame(draw);return;
        }
        if(tour.active){
            tour.update(paused?0:dt);
            if(book.active){requestAnimationFrame(draw);return}
        }
        dark=climate.dark;night=dark>.52;
        stageAudio.map(tour.vehicle,dark,climate.season,tour.elapsed);
        const pose=[dark,climate.season,tour.active,W,H,view.r,view.x,view.z,view.y,view.a,view.b,view.fx,view.fy,night,labels].join(',');
        const fixed=paused&&!flight&&!tour.active;
        if(fixed&&pose===draw.previous){requestAnimationFrame(draw);return}
        draw.previous=fixed?pose:null;
        if(!muted&&!paused)time+=dt;
        if(!muted&&flight){
            const f=flight;
            f.age+=dt*1000;
            let u=ease(cap(f.age/f.ms,0,1));
            for(const k in view)view[k]=mix(f.start[k],f.end[k],u);
            view.r+=Math.sin(u*Math.PI)*f.extra;
            if(u>=1)flight=null;
        }

        $('dusk').style.opacity=dark;
        arrange();
        atlas.adjust(time,dark,view.r,view.b,climate.season);climate.world(view,time);
        animate(time,dark,view.r,null);
        renderer.render(scene,camera);
        tour.drawTraveler(renderer);
        if(intro.active){draw.previous='intro';intro.draw()}
        if(first){
            first=false;
            $('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),420);
            if(!intro.active)document.body.dataset.ready='true';
            if(poems[direct-1])book.open(direct);
        }
        requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
}
openAtlas().catch(e=>{
    console.error(e);
    $('loading').innerHTML='<h2>唐诗地图</h2><span>无法建立三维场景，请使用支持 WebGL 2 的浏览器打开。</span>';
});
