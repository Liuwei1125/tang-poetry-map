import * as T from 'three';
import {$,icon} from './view.js';
import {person} from './cast.js';
import {journeys as routes} from './journeys.js';
import {passage} from './passages.js';
import {gestureTime} from './cadence.js';
import {createCaravan} from './caravan.js';

const ease=t=>t*t*(3-2*t),cyan=0x103e38;
export function trails({scene,atlas,camera,focus,restore,read,begin,climate,stageAudio}){
 const root=new T.Group(), layer=$('trailPins'),panel=$('itinerary'),chooser=$('poetList');
 scene.add(root);
 const mount=createCaravan(),reader=person('scholar');
 const solo=new T.Group();root.add(solo);
 const standingHeight=new T.Box3().setFromObject(reader,true).max.y;
 const foreground=new T.Scene(),sun=new T.DirectionalLight(0xffe6ba,2);
 sun.position.set(-17,38,15);foreground.add(new T.HemisphereLight(0xfff8ed,0xd6bb91,1.8),sun);
 const figures=new T.Group();figures.add(mount,reader);foreground.add(figures);
 function badge(color,r){
   const m=new T.Mesh(new T.RingGeometry(.78,1,48),new T.MeshBasicMaterial({color,side:T.DoubleSide,depthTest:false,depthWrite:false,transparent:true}));
   m.scale.setScalar(r);m.rotation.x=-Math.PI/2;m.renderOrder=13;solo.add(m);return m;
 }
 badge(0xffdf89,.82);badge(0xac3e24,.61);
 const dot=badge(0xfff5bd,1);
 reader.traverse(o=>{
    if(!o.isMesh)return;
    o.material=o.material.clone();
    o.material.fog=false;
    o.material.emissive?.set(0x342318);o.renderOrder=7;
 });
 let route=null,steps=[],paths=[],idx=0,play=false,progress=0,idle=0,frameTime=0;
 let suspended=false;
 let phase='ready',poemIndex=0,mode='',ridingTime=0,altitude=0;
 const meter=$('travelMeter'),track=meter.firstElementChild;
 const here=()=>route.stops[idx],pending=()=>here().works[poemIndex];
 const vec=new T.Vector3();
 const setText=(id,s)=>$(id).textContent=s;
 const list=$('stopList');
 const select=(a)=>{chooser.close();start(a)};
 function find(){
   let query=$('poetQuery').value.trim();
   const frag=document.createDocumentFragment();
   for(const r of routes.filter(r=>r.name.includes(query)||r.works.some(w=>w.title.includes(query)))){
      const b=document.createElement('button');
      b.dataset.poet=r.name;
      b.innerHTML='<strong>'+r.name+'</strong><span>'+r.works.length+' 首</span><small>'+r.stops.slice(0,3).map(s=>s.place).join(' · ')+(r.stops.length>3?' …':'')+'</small>';
      b.onclick=()=>select(r);frag.appendChild(b);
   }
   $('emptyPoet').hidden=!!frag.childElementCount;
   $('poets').replaceChildren(frag);
 }
 function show(){
   pause();$('poetQuery').value='';find();chooser.showModal();
   if(innerWidth>760)$('poetQuery').focus();
 }
 function reset(){
   for(let path of paths)for(let obj of path.meshes){root.remove(obj);obj.geometry.dispose();obj.material.dispose()}
   steps=[];paths=[];layer.replaceChildren();list.replaceChildren();
 }
 function fit(n=idx,overview=false){
   const stops=route.stops;
   const xs=stops.map(s=>s.x), zs=stops.map(s=>s.z);
   const w=Math.max(...xs)-Math.min(...xs), d=Math.max(...zs)-Math.min(...zs);
   const mobile=innerWidth<=760;
   const spanW=Math.max(130,innerWidth-(mobile?108:panel.offsetWidth+120));
   const spanH=innerHeight-(mobile?panel.offsetHeight+176:163);
   const s=stops[n],next=stops[n+1]||s;
   let r=Math.max(550,Math.min(5500,Math.max(1.66*(w+d*.06)*innerHeight/spanW,1.68*(d+w*.06)*innerHeight/Math.max(120,spanH))+155+.26*d));
   const following=!overview&&stops.length>1;
   const x=following?s.x:(Math.min(...xs)+Math.max(...xs))/2;
   const z=following?s.z:(Math.min(...zs)+Math.max(...zs))/2;
   if(following)r=Math.min(r,Math.max(525,Math.min(880,Math.hypot(s.x-next.x,s.z-next.z)*.6+520)));
   focus({x,z,y:following?atlas.ground(x,z)+8:18,a:overview?-.04:-.24,b:overview?1.115:.586,r,fx:mobile?0:-(panel.offsetWidth+46)/(2*innerWidth),fy:mobile?(panel.offsetHeight-36)/(2*innerHeight):-.018});
 }
 function highlight(){
    const s=here(),linked=pending()||s.works[0],b=$('atStop');
    mode='';meter.hidden=true;delete panel.dataset.vehicle;
    setText('stepTitle',s.place);setText('stepNote',s.note);
    b.hidden=!linked;
    if(linked){
       b.textContent='听《'+linked.title+'》';
       b.onclick=()=>{pause();read(linked.id,route.works.map(p=>p.id))};
    }
    setText('trackNo',String(idx+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0'));
    steps.forEach(({el,b},i)=>{
       b.classList.toggle('now',i===idx);el.classList.toggle('now',i===idx);
       el.classList.toggle('arrived',i<idx);
    });
    const row=steps[idx].b;
    if(innerWidth<=760)list.scrollTo({left:row.offsetLeft-list.clientWidth*.24,behavior:'smooth'});
    else if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTo({top:row.offsetTop-list.clientHeight*.32,behavior:'smooth'});
    $('stepBack').disabled=!idx;$('stepNext').disabled=idx===steps.length-1;
 }
 function start(r){
    reset();climate.release();suspended=false;route=r;idx=idle=progress=frameTime=poemIndex=ridingTime=0;phase='ready';
    document.body.classList.add('tracing');root.visible=true;
    setText('traveler',r.name);
    const extra=r.stops.length-r.historyCount;
    setText('routeSummary',r.historyCount+' 处行迹'+(extra?' · '+extra+' 处诗图站':'')+' · '+r.works.length+' 首');
    $('routeRefs').innerHTML='<summary>行迹与诗图站说明</summary><p>行迹按生平先后选取。标有「诗图」的站点按诗意补入，供入诗赏读。连线、车马舟行和时令为游览演绎，不能据此推定行程或作诗地点。</p>'+r.refs.map(([title,url])=>'<a target="_blank" rel="noreferrer" href="'+url+'">'+title+' ↗</a>').join('');
    $('routeRefs').open=false;
    const workIds=r.works.map(p=>p.id);
    $('routeWorks').replaceChildren(...r.works.map(p=>{
      const b=document.createElement('button');b.textContent=p.title+(r.works.some(q=>q.id!==p.id&&q.title===p.title)?' · '+p.lines[0].split('，')[0]:'');b.dataset.work=p.id;
      b.onclick=()=>{pause();read(p.id,workIds)};return b;
    }));
    for(let [i,s] of r.stops.entries()){
       const el=document.createElement('button'),b=document.createElement('button');
       el.innerHTML='<span>'+(i+1)+'</span><b>'+s.place+'</b>';
       el.title=s.note;el.dataset.station=i;
       b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em><strong>'+s.place+'</strong><span>'+s.note+'</span>';
       if(s.works.length){
          if(s.literary)b.querySelector('span').textContent='「'+s.works[0].lines[0].split(/[，。！？]/)[0]+'」';
          const info=document.createElement('small');
          info.textContent=(s.literary?'诗图 · ':'')+s.works.length+' 首';
          b.dataset.poems=s.works.map(p=>p.id).join(',');
          b.title=s.works.map(p=>'《'+p.title+'》').join(' ');
          b.appendChild(info);el.classList.add('poetic');
       }
       el.onclick=b.onclick=()=>go(i);
       list.append(b);layer.append(el);
       const v=new T.Vector3(s.x,atlas.ground(s.x,s.z)+5,s.z);
       steps.push({v,el,b});
       if(i===0)continue;
       const {points,modes}=passage(r.stops[i-1],s,atlas);
       const knots=points.map(({x,z},j)=>{
           const water=modes[j]==='boat'||modes[j-1]==='boat';
           return new T.Vector3(x,water?3:atlas.ground(x,z)+4,z);
       });
       const curve=new T.CatmullRomCurve3(knots);
       curve.arcLengthDivisions=Math.max(200,knots.length*7);
       const length=curve.getLength(),segments=Math.max(24,Math.ceil(length/4));
       const meshes=[];
       for(let [w,col,opa,n] of [[3.6,cyan,.74,9],[2.05,0xffe7a2,.94,10],[2.45,0xbc4024,1,11]]){
          const g=new T.TubeGeometry(curve,segments,w,5,false);
          const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,transparent:true,depthTest:false,depthWrite:false,opacity:opa,fog:false}));
          // Contract the ribbon along the tube normals in the close tracking shot.
          const width={value:0};
          m.material.onBeforeCompile=shader=>{
              shader.uniforms.inset=width;
              shader.vertexShader='uniform float inset;\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position - inset * normal;');
          };
          m.userData.narrow=active=>{width.value=active?w*.57:0};
          m.renderOrder=n;root.add(m);meshes.push(m);
       }
       const seconds=3.1+Math.min(7,length/130)+(modes.includes('boat')?.9:0);
       const angle=Math.atan2(s.x-r.stops[i-1].x,s.z-r.stops[i-1].z);
       const yaw=Math.abs(Math.sin(angle))>.66?-.14:Math.sin(angle)*Math.cos(angle)>0?-.69:.69;
       paths.push({curve,meshes,segments,modes,seconds,yaw});
    }
    pause();highlight();fit(0,true);
 }
 function controls(){
    panel.dataset.phase=phase;
    const running=play&&!suspended;
    icon('routeAuto',running?'pause':'play');
    const title=running?'暂停漫游':phase==='finished'?'再游一程':phase==='ready'?'循迹漫游':'继续漫游';
    setText('routeAutoTitle',title);
    $('routeAuto').setAttribute('aria-pressed',running);
 }
 function freeze(value){
    suspended=value&&play;
    controls();
 }
 function pause(){
    suspended=play=false;controls();
 }
 function arrive(n){
    idx=n;progress=idle=poemIndex=0;phase='station';
    highlight();fit();controls();
    if(pending())climate.guide(pending().id,1.08);
 }
 function go(n){
    suspended=play=false;arrive(Math.max(0,Math.min(n,steps.length-1)));phase='ready';controls();
 }
 function run(){
    if(play&&!suspended){pause();return}
    if(phase==='finished')go(0);
    begin(pending()?.id||route.stops.slice(idx+1).find(s=>s.works.length)?.works[0].id);
    suspended=false;play=true;
    if(phase==='ready')arrive(idx);
    else if(phase!=='moving'){idle=0;fit();if(pending())climate.guide(pending().id,1)}
    controls();
 }
 function close(){
    pause();root.visible=false;route=null;document.body.classList.remove('tracing');reset();climate.release();restore();
 }
 function enterPoem(){
    const station=here(),p=pending(),count=station.works.length;
    const same=poemIndex+1<count,last=idx===steps.length-1&&!same;
    phase='reading';controls();
    const label=station.place+(count>1?' '+(poemIndex+1)+'/'+count:'')+' · '+(last?'读完回到地图':same?'读完听下一首':'读完继续行程');
    read(p.id,route.works.map(q=>q.id),{label,end(completed){
        if(!route||station!==here()||phase!=='reading')return;
        idle=0;
        if(completed){
            poemIndex++;phase='return';
            if(pending())climate.guide(pending().id,.98);
        }else{play=false;phase='station'}
        highlight();controls();
    }});
 }
 function next(){
    if(pending()){enterPoem();return}
    if(!paths[idx]){
        phase='finished';pause();setText('stepNote','行至终站 · 本程已结束');return;
    }
    phase='moving';altitude=steps[idx].v.y;controls();
    const upcoming=route.stops[idx+1].works[0];
    if(upcoming)climate.guide(upcoming.id,paths[idx].seconds*.65,paths[idx].seconds*.35);
 }
 function transport(path,u){
    const k=path.curve.getUtoTmapping(u)*path.modes.length;
    const vehicle=path.modes[Math.min(path.modes.length-1,Math.floor(k))];
    if(mode!==vehicle){
        mode=vehicle;ridingTime=0;panel.dataset.vehicle=mode;
        $('atStop').hidden=true;meter.hidden=false;
        const dest=route.stops[idx+1],q=dest.works[0];
        setText('stepTitle',(mode==='boat'?'乘舟':'骑马')+'往'+dest.place);
        setText('stepNote',q?'到站听《'+q.title+'》':here().place+' → '+dest.place);
    }
    track.style.transform='scaleX('+u+')';
 }
 function update(dt){
   if(!route)return;
   frameTime+=dt;
   if(play&&dt>0){
      if(phase==='moving'){
          const path=paths[idx];
          progress+=dt/path.seconds;
          if(progress>=1)arrive(idx+1);
      }else if(phase==='station'||phase==='return'){
          idle+=dt;
          if(idle>(phase==='return'?1.22:1.65))next();
          if(phase==='reading')return;
      }
   }
   const u=.55*progress+.45*ease(progress),moving=phase==='moving';
   mount.visible=moving;reader.visible=solo.visible=!moving;
   if(moving){
      const path=paths[idx],rail=path.curve,delta=Math.min(.16,16/rail.getLength());
      rail.getPointAt(u,solo.position);
      const dir=rail.getPointAt(Math.min(1,u+delta)).sub(rail.getPointAt(Math.max(0,u-delta)));
      const target=Math.atan2(-dir.z,dir.x),diff=target-solo.rotation.y;
      if(!mode)solo.rotation.y=target;
      else if(play)solo.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*12));
      transport(path,u);
      const speed=.62+.38*Math.sin(progress*Math.PI);
      if(play&&dt>0)ridingTime=stageAudio.travelSeconds(mode,ridingTime+dt);
      mount.userData.tick(mode,gestureTime(mode,ridingTime),speed,climate.dark);
      mount.scale.setScalar(mode==='boat'?1.01:1.35);
      if(play&&dt>0){
          altitude+=(solo.position.y-altitude)*(1-Math.exp(-dt*5));
          const sailing=path.modes.includes('boat');
          const mobile=innerWidth<=760;
          focus({x:solo.position.x,z:solo.position.z,y:altitude+9,
             r:sailing?365:434,b:sailing?.947:.673,a:path.yaw,
             fx:mobile?0:-(panel.offsetWidth+46)/(2*innerWidth),fy:mobile?(panel.offsetHeight-36)/(2*innerHeight):-.018},dt||.001);
      }
   }else{
      solo.position.copy(steps[idx].v);solo.rotation.y=-.54;
      reader.userData.tick(frameTime);
      dot.scale.setScalar(.98+.24*Math.sin(frameTime*2.3));
      reader.scale.setScalar(innerWidth<760?1.74:1.98);reader.position.y=.12;
   }
   sun.intensity=2-.57*climate.dark;
   const scale=Math.max(3,Math.min(105,camera.position.distanceTo(solo.position)*.018*Math.min(1,930/innerHeight)));
   solo.scale.setScalar(scale);
   figures.position.copy(solo.position);figures.quaternion.copy(solo.quaternion);figures.scale.copy(solo.scale);
   for(let i=0;i<paths.length;i++){
      const {meshes,segments}=paths[i];
      for(let j=0;j<3;j++){
          meshes[j].visible=!moving||(i===idx&&j>0);
          meshes[j].userData.narrow(moving);
      }
      const sailing=moving&&mode==='boat';
      meshes[1].material.opacity=moving?(sailing?.27:.78):.94;
      meshes[2].material.opacity=moving?(sailing?.34:.87):1;
      meshes[1].material.color.setHex(sailing?0xabf6fc:0xffe7a2);
      meshes[2].material.color.setHex(sailing?0x7fe8f3:0xbc4024);
      meshes[2].geometry.setDrawRange(0,30*Math.round(segments*(i<idx?1:i===idx?u:0)));
   }
 }
 function drawTraveler(renderer){
   if(!route)return;
   const auto=renderer.autoClear;
   renderer.autoClear=false;renderer.clearDepth();renderer.render(foreground,camera);renderer.autoClear=auto;
 }
 const sWidth=(place,active)=>place.length*(active?16:14);
 function project(){
   if(!route)return;
   const bounds=panel.getBoundingClientRect(),mobile=innerWidth<=760;
   let occupied=[];
   const moving=phase==='moving';
   vec.copy(solo.position).project(camera);
   const centerX=(vec.x+1)*.5*innerWidth,centerY=(1-vec.y)*.5*innerHeight;
   const order=[idx,...steps.map((_,i)=>i).filter(i=>i!==idx)];
   for(const i of order){
     const {el,v}=steps[i];
     vec.copy(v).project(camera);
     const x=(vec.x+1)*.5*innerWidth,y=(1-vec.y)*.5*innerHeight;
     el.hidden=vec.z<0||vec.z>1||x<10||x>innerWidth-8||y<54||y>innerHeight-10||(mobile?y>bounds.top-7:x<bounds.right+9);
     if(moving&&(Math.abs(x-centerX)<161&&y>centerY-157&&y<centerY+90||i!==idx&&i!==idx+1))el.hidden=true;
     if(el.hidden)continue;
     const active=!moving&&i===idx;
     el.classList.toggle('now',active);
     let originX=x-(active?39:11),originY=y-12;
     if(active){
       vec.copy(v);vec.y+=solo.scale.y*(.24+standingHeight*reader.scale.y);
       vec.project(camera);
       originY=Math.min(y-48,(1-vec.y)*.5*innerHeight-39);
       if(originY<54){originY=y-16;originX=x>innerWidth*.64?x-112:x+28}
     }
     const maxY=(mobile?bounds.top:innerHeight)-34, minX=mobile?5:bounds.right+5;
     let best;
     const shifts=active?[0]:[0,-29,29,-58,58];
     for(const dy of shifts){
        for(const slim of active?[false]:[false,true]){
           const width=slim?26:41+sWidth(route.stops[i].place,active);
           const left=Math.min(innerWidth-width-5,Math.max(minX,originX)),top=Math.max(52,Math.min(originY+dy,maxY));
           if(occupied.some(([a,b,w])=>left<a+w+4&&left+width+4>a&&Math.abs(b-top)<28))continue;
           if(mobile&&top<182&&left+width>innerWidth-53&&!active)continue;
           best={left,top,width,slim};break;
        }
        if(best)break;
     }
     if(!best){el.hidden=true;continue}
     const {left,top,width,slim}=best;
     el.classList.toggle('slim',slim);
     const ox=x-left-11,oy=y-top-12,len=Math.hypot(ox,oy);
     el.style.setProperty('--stem',!active&&len>15?len+'px':'0px');
     el.style.setProperty('--turn',Math.atan2(oy,ox)+'rad');
     occupied.push([left,top,width]);
     el.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
   }
 }
 $('tracks').onclick=$('switchPoet').onclick=show;
 $('poetQuery').oninput=find;
 $('poetQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('poets').firstElementChild?.click()}};
 $('exitTrail').onclick=close;$('stepNext').onclick=()=>go(idx+1);$('stepBack').onclick=()=>go(idx-1);
 $('routeAuto').onclick=run;$('viewRoute').onclick=()=>{pause();fit(0,true)};
 root.visible=false;
 return {drawTraveler,show,freeze,selectByName(name){start(routes.find(r=>r.name===name))},close,update,project,pause,resize(){if(route&&!document.body.classList.contains('reading'))fit(idx,phase==='ready')},step(n){go(idx+n)},get elapsed(){return ridingTime},get vehicle(){return route&&play&&!suspended&&phase==='moving'?mode:''},get active(){return !!route},get resting(){return !!route&&!play&&phase==='moving'},get playing(){return play}};
}
