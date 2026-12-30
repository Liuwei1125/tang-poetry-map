import {almanac} from './almanac.js';
import * as T from 'three';
import {$,icon} from './view.js';
import {dusk,roofSnow} from './architecture.js';

const clamp=v=>Math.min(1,Math.max(0,v)),lerp=(a,b,k)=>a+(b-a)*k;
const cos=Math.cos,pi=Math.PI;
const mix4=(p,n)=>{const d=Math.abs(((p-n+6)%4)-2);return .5+.5*cos(pi*clamp(d))};
const branches='子丑寅卯辰巳午未申酉戌亥';
const called='夜半 鸡鸣 平旦 日出 食时 隅中 日中 日昳 晡时 日入 黄昏 人定'.split(' ');
const branch=h=>Math.floor((h+1)/2)%12;
const names=['春','夏','秋','冬'];
const color=c=>new T.Color(c);
const lights=[
[0,0x07142c,0x325376,0xfff9e5,0x9fc9ff],[4.8,0x18234e,0x63476c,0xfef1d6,0xacc2ff],
[6,0x654f8a,0xff9356,0xff975b,0xffaa7c],[7.7,0x7ea2b4,0xffdfaf,0xffcb69,0xffdda9],
[12.8,0x4797bf,0xfdf3da,0xffe9b6,0xfff3db],[16,0x68a9c3,0xffe7b1,0xffcb77,0xffeab1],
[17.7,0x967096,0xffac63,0xff8051,0xffab65],[18.7,0x413368,0xb46a70,0xffdcaf,0xe5b4ad],
[20,0x0c2144,0x40618b,0xfff2ca,0xb6caff],[24,0x07142c,0x325376,0xfff9e5,0x9fc9ff]
].map(([h,...colors])=>[h,...colors.map(color)]);
function palette(h){
   let i=1;while(i<lights.length-1&&h>lights[i][0])i++;
   const a=lights[i-1],b=lights[i],f=clamp((h-a[0])/(b[0]-a[0]));
   return a.slice(1).map((c,j)=>c.clone().lerp(b[j+1],f));
}
function particles(scene,isMap){
 const count=isMap?1260:490,pos=new Float32Array(count*3),attr=new Float32Array(count*2);
 for(let j=0;j<count;j++){
   pos.set([Math.random()-.5,Math.random(),Math.random()-.5],3*j);
   attr.set([Math.random(),Math.random()],2*j)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('rand',new T.BufferAttribute(attr,2));
 const u={clock:{value:0},weights:{value:new T.Vector4()},origin:{value:new T.Vector3()},reach:{value:44},light:{value:0}};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
 vertexShader:`attribute vec2 rand;uniform float clock,reach,light;uniform vec4 weights;uniform vec3 origin;varying vec4 tint;varying vec3 seed;
 void main(){
    float s=rand.x*182.0,t=clock*(.65+rand.y*.8);vec3 p=position;
    float a=rand.x*4.;vec4 sel=vec4(float(a<1.),float(a>=1.&&a<2.),float(a>=2.&&a<3.),float(a>=3.));
    float show=dot(sel,weights);
    p.x+=sin(s+t*.83)*.046+t*.011;p.x=fract(p.x+.5)-.5;
    p.z+=.034*cos(t*.71+s);
    p.y=fract(p.y-t*(.064+sel.z*.04+sel.w*.02))*.45;
    float pulse=sin(t*2.8+s)*.38+.62;
    if(sel.y>.5)p.y=(.04+.028*sin(s+t))*(1.+rand.y);
    p=p*reach+origin;
    vec4 v=modelViewMatrix*vec4(p,1.);
    tint=vec4(sel.x*vec3(1.,.69,.76)+sel.y*vec3(1.,.92,.25)+sel.z*vec3(.98,.42,.09)+sel.w*vec3(.96,.99,1.),show*(sel.y>.5?pulse*(.15+light):.95));
    seed=vec3(t*1.9+s,sel.x+sel.z,sel.y);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(5.5*reach/max(.02,-v.z),2.,18.)*(.48+rand.y*.75)*(sel.y>.5?1.42:1.);
 }`,
 fragmentShader:`varying vec4 tint;varying vec3 seed;void main(){
   if(tint.a<.02)discard;
   vec2 q=gl_PointCoord-.5;
   float c=cos(seed.x),s=sin(seed.x);q=mat2(c,s,-s,c)*q;
   if(seed.y>.5)q.y=q.y*(1.65+.42*sin(seed.x))+q.x*q.x*.72;
   float a=1.-smoothstep(.24,.49,length(q));if(seed.z>.5)a=exp(-15.*dot(q,q));
   gl_FragColor=vec4(tint.rgb,tint.a*a);
 }`});
 const p=new T.Points(g,mat);p.renderOrder=4;p.frustumCulled=false;scene.add(p);
 return (t,year,dark,x,z,width,visible)=>{
    p.visible=visible;
    if(!visible)return;
    u.clock.value=t;u.origin.value.set(x,isMap?7:0,z);u.reach.value=width;u.light.value=dark;
    u.weights.value.set(...[0,1,2,3].map(n=>mix4(year,n)));
 };
}
function base(h,s,auto=false){return {h,s,day:auto,year:auto,originalH:!auto,originalS:!auto,target:null,clock:0}}
function darkAt(h){const f=clamp((Math.abs(h-12)-5.2)/2.05);return f*f*(3-2*f)}
export function seasons(scene){
 const map=base(9,.04,true),mapDust=particles(scene,true);
 let room=null,state=map,stage=null,pop=$('climate'),last='';
 let saved=null,transition=null;
 const branchButtons=Array.from(branches,(name,j)=>{
    const b=document.createElement('button');
    b.innerHTML='<b>'+name+'</b><small>'+called[j]+'</small>';
    b.title=name+'时 · '+called[j];
    b.setAttribute('aria-label',b.title);
    b.onclick=()=>setHour(j*2);
    $('branches').append(b);return b;
 });
 // Keep the user's map cycles separate from the settings of each poem.
 function guide(id,seconds,delay=0){
    if(!saved)saved={...map};
    const {h,s,note}=almanac(id);
    transition={h:map.h,s:map.s,dh:(h-map.h+34)%24-10,ds:(s-map.s+5.5)%4-1.5,
       age:-delay,seconds};
    Object.assign(map,{year:false,day:false,target:null,note});last='';
 }
 function release(){
    if(!saved)return;
    Object.assign(map,saved,{note:null});transition=saved=null;last='';ui();
 }
 const mapSun=scene.children.find(c=>c.isDirectionalLight);
 const moon=$('dusk'),sun=$('dawn');
 function ui(){
    const {s,h,day,year,originalH,originalS}=state;
    const i=Math.round(s)%4,tm=Math.floor(h*60);
    const key=[tm,i,day,year,originalH,originalS,!!room].join('|');if(last===key)return;last=key;
    const j=branch(h),value=branches[j]+'时',label=value+' · '+called[j];
    $('seasonLabel').textContent=names[i]+' · '+value;
    $('climateHour').textContent=label;
    $('hours').value=tm;$('hours').setAttribute('aria-valuetext',label);
    branchButtons.forEach((b,k)=>b.setAttribute('aria-pressed',k===j));
    const description=room?.note||map.note;
    $('climateNote').textContent=description?('诗境取景 · '+description):'一日十二时辰。点选时辰或拖动上方滑杆，看天色渐变。';
    $('cycleDay').setAttribute('aria-pressed',day);$('cycleYear').setAttribute('aria-pressed',year);
    $('climateReset').textContent=room?'还原诗境':'恢复流转';
    for(const [j,b] of [...$('seasons').children].entries())b.setAttribute('aria-pressed',j===i);
    $('weatherBtn').title=names[i]+'季 '+label+' · 四季与昼夜';
    $('weatherBtn').setAttribute('aria-label',$('weatherBtn').title);
    if(!room){
       const night=darkAt(h)>.53;
       document.body.classList.toggle('night',night);
       if(night!==($('light').dataset.mode==='night')){
          icon('light',night?'sun':'moon',night?'切换日景':'切换夜景');$('light').dataset.mode=night?'night':'day';
       }
    }
 }
 function reset(){
    if(room)Object.assign(state,base(room.h,room.s));
    else {transition=null;Object.assign(state,base(9,.04,true),{note:null})}
    last='';ui()
 }
 function toggle(open){pop.hidden=!open;$('weatherBtn').setAttribute('aria-expanded',open)}
 $('weatherBtn').onclick=()=>toggle(pop.hidden);
 $('weatherClose').onclick=()=>toggle(false);
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!$('weatherBtn').contains(e.target))toggle(false)});
 function manual(){if(!room){transition=null;map.note=null;last=''}}
 function setHour(h){
    manual();state.h=h;state.day=state.originalH=false;ui()
 }
 $('hours').oninput=()=>setHour(Number($('hours').value)/60);
 $('cycleDay').onclick=()=>{manual();state.day=!state.day;state.originalH=false;ui()};
 $('cycleYear').onclick=()=>{manual();state.year=!state.year;state.originalS=false;state.target=null;ui()};
 $('climateReset').onclick=reset;
 [...$('seasons').children].forEach((b,i)=>b.onclick=()=>{manual();state.year=false;state.originalS=false;state.target=i;ui()});
 $('light').onclick=()=>setHour(darkAt(map.h)>.5?10.5:22);
 function advance(dt,paused){
    const d=paused?0:dt;
    state.clock+=d;
    if(!room&&transition){
        const a=transition;
        a.age+=d;
        const t=clamp(a.age/a.seconds),v=t*t*(3-2*t);
        map.h=(a.h+a.dh*v+24)%24;map.s=(a.s+a.ds*v+4)%4;
        if(t===1)transition=null;
    }
    if(state.day)state.h=(state.h+d*24/84)%24;
    if(state.year)state.s=(state.s+d/34)%4;
    if(state.target!=null){
        const diff=(state.target-state.s+6)%4-2;
        state.s=(state.s+diff*(1-Math.exp(-dt*6))+4)%4;
        if(Math.abs(diff)<.006){state.s=state.target;state.target=null}
    }
    ui();
 }
 function world(view,time){
    const {h,s}=map;
    const dark=darkAt(h),sunset=Math.max(0,1-Math.abs(Math.abs(h-12)-6)/2);
    
    moon.style.opacity=dark;
    const offset=Math.sin((h-12)*Math.PI/12)*6;

    for(const node of [moon,sun]){
       node.style.transform='translateX('+offset+'%) scale(1.16) translateY('+(.5+2.9*cos(h/12*pi))+'%)';
       node.style.filter='saturate('+(1+sunset*.55)+') sepia('+(sunset*.33)+')';
    }
    const colors=palette(h);
    mapSun.color.copy(colors[3]);mapSun.position.set(-850*cos((h-6)*pi/12),530+550*Math.abs(cos((h-12)*pi/12)),380);
    const fog=scene.fog;
    fog.color.lerp(colors[1],.54*sunset);
    $('goldHour').style.opacity=sunset*.39;
    mapDust(time,s,dark,view.x,view.z,view.r*1.03,true);
 }
 function enter(env){
    toggle(false);
    room=almanac(env.seed);state=base(room.h,room.s);
    const ambient=env.scene.children.find(m=>m.isHemisphereLight);
    const beam=env.scene.children.find(m=>m.isDirectionalLight);
    const baseF=env.scene.fog.color.clone(),lamp=beam.color.clone(),top=ambient.color.clone();
    const native={};
    for(let k of ['sky','rim','star','moon','phase','veil','galaxy']){
      const v=env.sky[k].value;native[k]=v.clone?v.clone():v;
    }
    const water=env.water?.material.uniforms;
    const nativeWater=water?.color.value.clone();
    const leaf=[],weathers=[],clones=new Map();
    env.scene.traverse(obj=>{
       const {ground,foliage,weather,keep}=obj.userData;
       if(weather)weathers.push(obj);
       if(!obj.isMesh||obj===env.water||obj.material.isShaderMaterial||obj.material.transparent&&obj.material.opacity<.75)return;
       if(!obj.material.isMeshBasicMaterial){
         obj.castShadow=!ground&&!weather;obj.receiveShadow=true;
       }
       if((foliage||ground)&&obj.material.color){
          const k=(foliage?'f':'g')+obj.material.uuid;
          let mat=clones.get(k);
          if(!mat){
             mat=obj.material.clone();mat.onBeforeCompile=obj.material.onBeforeCompile;
             const programKey=obj.material.customProgramCacheKey();delete mat.userData.botanicAsset;
             mat.customProgramCacheKey=()=>k[0]+'-season-'+programKey;
             const change={value:new T.Vector4(0,0,0,0)};
             const hook=mat.onBeforeCompile;
             mat.onBeforeCompile=function(shader,r){
                hook.call(this,shader,r);shader.uniforms.seasonTint=change;
                shader.fragmentShader='uniform vec4 seasonTint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
                  #include <color_fragment>
                  vec3 old=diffuseColor.rgb;float Ls=dot(old,vec3(.23,.66,.11));
                  vec3 green=vec3(.29,.81,.37)*(.07+Ls*1.36);
                  vec3 pink=mix(vec3(.94,.42,.53),vec3(.55,.81,.2),.5+.48*sin(Ls*46.))*(.09+Ls*1.47);
                  vec3 amber=mix(vec3(.82,.09,.015),vec3(1.,.6,.063),smoothstep(.03,.31,Ls))*(.12+Ls*1.64);
                  vec3 snowy=vec3(.91,.97,1.)*(.42+Ls*.94);
                  diffuseColor.rgb=mix(old,pink,seasonTint.x*${foliage?'.85':'.24'});
                  diffuseColor.rgb=mix(diffuseColor.rgb,green,seasonTint.y*${foliage?'.81':'.28'});
                  diffuseColor.rgb=mix(diffuseColor.rgb,amber,seasonTint.z*${foliage?'.96':'.56'});
                  diffuseColor.rgb=mix(diffuseColor.rgb,snowy,seasonTint.w*${foliage?'.84':'.89'});
                `);
             };
             leaf.push(change);clones.set(k,mat)
          }
          obj.material=mat;
       }
    });
    beam.castShadow=true;
    const n=innerWidth<700?1024:1536;
    beam.shadow.mapSize.set(n,n);
    Object.assign(beam.shadow.camera,{left:-24,right:24,top:22,bottom:-22,near:1,far:110});
    beam.shadow.camera.updateProjectionMatrix();beam.shadow.normalBias=.027;beam.shadow.bias=-.00038;beam.shadow.radius=2;beam.shadow.intensity=.61;
    const dust=particles(env.scene,false);
    const daySky=color(0xfff3de),nightSky=color(0xafcefa),nightWater=color(0x142b45);
    const wet=env.cloudy||env.mode.includes('雨');
    stage=f=>{
      const {s,originalH,originalS}=state;
      // Use the same normalized position as the narration. Scrubbing, replay,
      // a new voice, and a change of tempo all keep the sky on the same line.
      if(originalH&&env.solarClock){
         state.h=env.solarClock(f);
         ui();
      }
      const h=state.h,alpha=darkAt(h),u=env.sky;
      const [sky,rim,star,sun]=palette(h);
      roofSnow.value=originalS?(env.snow?1:0):mix4(s,3);
      const springRain=originalH&&env.seed===63;
      dusk.value=(springRain?.05:.86)*alpha;
      const scripted=originalH&&room.endH!=null;
      // Keep the painted skies of individual scenes, including the crescent
      // in 暮江吟 and the sudden clearing in 行路难. Grade them in solar time.
      const blend=originalH?(scripted?.83:wet?.26:.21):1;
      if(wet){
         const cloud=color(0x9db2bb).lerp(color(0x263952),alpha);
         sky.lerp(cloud,.34);rim.lerp(cloud,.45);
      }
      const custom=originalH&&[33,63,100].includes(env.seed);
      if(!(custom&&env.seed!==63))u.sky.value.copy(native.sky);
      if(!(custom&&env.seed!==100))u.rim.value.copy(native.rim);
      u.sky.value.lerp(sky,custom?.25:blend);u.rim.value.lerp(rim,custom?.29:blend);
      if(!originalH||env.seed!==100)u.veil.value=wet?.8:native.veil;
      if(env.seed===42&&originalH)u.veil.value=1;
      if(!originalH||env.seed!==33){
          u.moon.value=alpha;u.phase.value=native.phase*alpha;
      }
      u.star.value.copy(native.star).lerp(star,blend);
      u.galaxy.value=alpha*(originalH?native.galaxy:.63);
      if(scripted&&[41,59,63,66,84,89,95,96,97].includes(env.seed)){
          const elev=.042+.106*Math.abs(cos((h-12)*pi/12));
          u.orb.value.y=elev;
          if(env.seed===66)u.orb.value.y=lerp(-.032,.111,clamp((h-5.3)/1.35));
          if(springRain){
             u.veil.value=1;u.moon.value=0;
             const overcast=clamp((h>18?h-18:6.5-h)/1.2);
             u.rim.value.lerp(color(0x1d3753),overcast*.7);
             u.sky.value.lerp(color(0x091329),overcast*.61);
          }
      }
      if(originalH&&env.seed===46)u.orb.value.y=.14-.18*clamp(f/.78);
      if(!originalH){
         const crossing=(h+6)%12/12;
         u.orb.value.set(crossing*.36-.18,.051+.096*Math.sin(Math.PI*crossing),-1);
      }
      const solar=cos((h-12)*pi/12),duskiness=1-Math.abs(solar);
      beam.position.set(-32*cos((h-6)*pi/12),17+28*Math.abs(solar),21);
      beam.color.copy(lamp).lerp(sun,originalH?.67:1);
      beam.intensity=lerp(wet?1.45:2.08,.94,alpha)*(1-.12*duskiness);
      ambient.color.copy(daySky).lerp(nightSky,alpha);
      if(originalH&&!scripted&&env.seed!==17)ambient.color.lerp(top,.49);
      if(originalH&&env.seed===17)ambient.color.set(0xffc98a).lerp(color(0xfaffcc),f);
      ambient.intensity=lerp(1.8,1.27,alpha);
      env.scene.fog.color.copy(baseF).lerp(u.rim.value,blend);
      if(water){
        water.day.value=1-alpha;
        water.color.value.copy(nativeWater).lerp(u.rim.value,.15*blend).lerp(nightWater,alpha*(env.night?.18:.77));
      }
      document.body.classList.toggle('night',alpha>.5);
      const weight=originalS?(env.snow||env.dry||env.seed===30?0:.24):1;
      const tint=[0,1,2,3].map(i=>mix4(s,i)*weight);
      for(let q of leaf)q.value.set(...tint);
      for(let m of weathers){
          m.visible=originalS;
          if(env.seed===63&&m.userData.weather==='rain')m.material.opacity=.45*(1-(springRain?.84*clamp((f-.72)/.24):0));
      }
      dust(state.clock,s,alpha,0,0,37,!originalS&&env.kind!=='room');
    };
    env.animateClimate=stage;env.disposeClimate=()=>{beam.shadow.dispose();for(let m of clones.values())m.dispose()};
    last='';ui();
 }
 function leave(follow){
    if(follow&&room){
       transition=null;
       Object.assign(map,{s:room.s,h:state.originalH?state.h:room.h,note:room.note,day:false,year:false,target:null});
    }
    toggle(false);room=null;state=map;stage=null;last='';ui()
 }
 ui();
 function exposure(){
    if(!room)return null;
    return {dark:darkAt(state.h),reference:darkAt(room.h),season:state.s,manual:!state.originalH,custom:!state.originalS};
 }
 return {get exposure(){return exposure()},advance,enter,leave,world,guide,release,get dark(){return darkAt(map.h)},get season(){return map.s},get popup(){return !pop.hidden},hide(){toggle(false)}};
}
