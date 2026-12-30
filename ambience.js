import {$,icon} from './view.js';
import {soundscape} from './soundscapes.js';

// Layers are [sample, level, playback rate, low-pass Hz, stereo position].
const beds={
    breeze:[['wind',.72,1.14,4900,-.23]],
    village:[['forest',.54,.91,3100,.28],['wind',.56,1.05,2900,-.38]],
    lake:[['river',.87,.78,4400,.23]],
    birds:[['forest',1,1.07,10500,.24]],
    snow:[['wind',.97,.79,1700,.12],['night',.21,.89,3000,-.22]],
    brook:[['river',1,1.18,9500,-.24]],
    falls:[['waves',.89,.88,7300,-.22],['river',.7,1.1,8200,.24]],
    storm:[['wind',1,.71,3200,-.3],['rain',.91,1.08,9300,.19]],
    room:[['night',.45,.88,950,.12]],
    night:[['night',.61,1,5800,-.2]],
    fire:[['fire',1.4,.97,11000,.24]],
    crickets:[['crickets',.72,1,11000,-.24]],
    river:[['river',1,1,11000,.24]],
    forest:[['forest',.82,1,11000,-.32]],
    rain:[['rain',1,1,12000,.08],['rain',.26,.9,5600,-.63]]
};
// Short sounds have independent release envelopes. A temple bell keeps its tail.
const details={
    gust:['wind',1,.82,4600,-.41,2.6],leaves:['rustle',.92,1.13,7600,.45,1.9],
    bird:['forest',.98,1.05,12000,-.38,3.1],crackle:['fire',1.45,1.06,12500,.31,2.8],
    geese:['goose',.82,.81,3700,-.4],splash:['oar',1.07,1.11,9200,.25,1.72],
    oar:['oar',1,1,11200,.28,2.7],hoof:['hoof',1,1,9900,-.21,2.16],
    chime:['bell',.9,1.64,9200,.38,3.85],bell:['bell',1.54,1,11500,-.17],
    crow:['crow',.82,1,5600,.38],drip:['drip',1.27,1,12000,.27],
    cicada:['cicada',.64,1,11000,-.34],step:['step',1.13,1,9900,-.18,2.9]
};
export function cueTime(at,r){
    const i=Math.floor(at),f=at-i,a=r.times[i],b=r.times[i+1]??r.seconds,m=r.mid?.[i];
    if(m>a&&m<b)return f<.5?a+2*f*(m-a):m+2*(f-.5)*(b-m);
    return a+(b-a)*f;
}
export function ambience(){
    const panel=$('mixPanel'),btn=$('soundBtn'),toggle=$('background'),slider=$('volume');
    let enabled=true,volume=Number(slider.value)/100,paused=false,reading=false,ctx,master,bedBus,cueBus;
    let scene='',layers=[],schedule=[],next=0,cursor=0,dawn=Infinity,light=false;
    let generation=0,phrase=0,elapsed=0,traveler=null;
    const samples=new Map(),active=new Set();
    const asleep=()=>paused||document.hidden||!!document.querySelector('dialog[open]');
    function focus(){
        if(!ctx)return;
        if(asleep()||!enabled||!volume)ctx.suspend().catch(()=>{});
        else if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }
    function init(){
        if(ctx){focus();return}
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio||!enabled||!volume)return;
        ctx=new Audio({latencyHint:'interactive'});
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-7;limiter.knee.value=6;limiter.ratio.value=8;
        limiter.connect(ctx.destination);
        master=ctx.createGain();master.connect(limiter);master.gain.value=volume;
        bedBus=ctx.createGain();bedBus.connect(master);
        cueBus=ctx.createGain();cueBus.connect(master);
        duck(reading);focus();startLayers();
    }
    function ramp(param,to,seconds){
        param.cancelScheduledValues(ctx.currentTime);
        param.setTargetAtTime(to,ctx.currentTime,seconds);
    }
    function duck(talking){
        reading=talking;
        $('autoLevel').textContent=!enabled||!volume?'环境音已关闭':reading?'朗读中 · 背景已调低':'朗读时自动调低背景';
        if(!ctx)return;
        ramp(bedBus.gain,reading?.31:1,reading?.048:.38);
        ramp(cueBus.gain,reading?.56:1,reading?.055:.35);
    }
    function load(name){
        if(!samples.has(name)){
            const data=effects[name];
            const bytes=data.startsWith('./')
                ? fetch(data).then(response=>{if(!response.ok)throw Error(response.status);return response.arrayBuffer()})
                : Promise.resolve(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
            samples.set(name,bytes.then(buffer=>ctx.decodeAudioData(buffer)).catch(e=>{
                console.warn('环境音解码失败',name,e);
                samples.delete(name);return null;
            }));
        }
        return samples.get(name);
    }
    function fade(cuesOnly=false){
        phrase++;
        if(!ctx)return;
        const t=ctx.currentTime;
        for(const item of active){
            if(cuesOnly&&item.loop)continue;
            if(item===traveler)traveler=null;
            const fadeTime=(item.travel||cuesOnly)?.09:.32;
            ramp(item.gain.gain,0,fadeTime/4);
            item.source.stop(t+fadeTime);
            active.delete(item);
        }
    }
    async function sound(key,value,loop,cfg,variant=0){
        if(!ctx||!enabled||!volume)return;
        const epoch=generation,serial=phrase;
        const [name,base=1,rate=1,hz,pan=0,limit]=cfg;
        const buffer=await load(name);
        if(!buffer||!enabled||!volume||epoch!==generation||(!loop&&serial!==phrase))return;
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        const travel=loop&&(key==='hoof'||key==='oar');
        const item={source,gain,loop,key,travel,target:base*value};
        active.add(item);
        const t=ctx.currentTime;
        const speed=rate*(loop||key==='bell'?1:1+.021*Math.sin(variant*18.7));
        source.buffer=buffer;source.loop=loop;source.playbackRate.value=speed;
        let node=source;
        if(hz){
            const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=hz;lp.Q.value=-3;
            node.connect(lp);node=lp;
        }
        if(pan&&ctx.createStereoPanner){
            const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
            node.connect(stereo);node=stereo;
        }
        node.connect(gain);gain.connect(loop?bedBus:cueBus);
        gain.gain.setValueAtTime(0,t);
        const rise=loop?(travel?.095:.56):key==='gust'?.32:.009;
        gain.gain.linearRampToValueAtTime(item.target*(key==='rain'&&light?.36:1),t+rise);
        if(!loop){
            const length=Math.min(limit||Infinity,buffer.duration/speed);
            gain.gain.setValueAtTime(item.target,t+length-Math.min(length*.28,.61));
            gain.gain.linearRampToValueAtTime(0,t+length);
        }
        source.onended=()=>{active.delete(item);source.disconnect();gain.disconnect()};
        if(travel){
            traveler=item;
            traveler.origin=t-elapsed;
            source.start(t,elapsed%buffer.duration);
        }else source.start(t);
        if(!loop&&limit)source.stop(t+limit);
    }
    function startLayers(){
        if(!ctx||!enabled||!volume)return;
        for(const [key,value] of layers)for(const cfg of beds[key]||[[key]])sound(key,value,true,cfg);
        for(const cue of schedule)load((details[cue.key]||[cue.key])[0]);
    }
    function switchScene(key,note,bed,events=[],morning=Infinity){
        generation++;fade();
        scene=key;layers=bed;schedule=events;dawn=morning;light=false;cursor=next=0;
        $('soundNote').textContent=note;
        startLayers();
    }
    function travelSeconds(mode,fallback){
        if(!traveler||ctx.state!=='running'||traveler.key!==(mode==='boat'?'oar':'hoof'))return fallback;
        return Math.max(0,ctx.currentTime-traveler.origin);
    }
    function map(vehicle,dark,season,travelTime){
        elapsed=travelTime;
        const night=dark>.52,month=Math.round(season)%4;
        const key='map-'+vehicle+'-'+night+'-'+month;
        if(key===scene)return;
        const bed=night?[['night',.3],[month===3?'wind':'crickets',.15]]:
            [[month===3?'snow':'forest',.22],['breeze',.22]];
        if(vehicle==='boat')bed.push(['oar',1.14],['river',.54]);
        if(vehicle==='horse')bed.push(['hoof',1.1],['wind',.21]);
        switchScene(key,vehicle==='boat'?'轻舟行水，双桨起落':vehicle==='horse'?'策马前行，蹄声渐近':
            month===3?'冬野风过':night?'月夜虫鸣':'山风与林鸟',bed);
    }
    function poem(id,record){
        const {note,bed,cues}=soundscape(id);
        const events=cues.map(([at,key,value])=>({key,value,time:cueTime(at,record)})).sort((a,b)=>a.time-b.time);
        switchScene('poem-'+id,note,bed,events,id===63?record.times[3]:Infinity);
    }
    function jump(to){
        fade(true);cursor=to;next=0;
        while(next<schedule.length&&schedule[next].time<to-.06)next++;
    }
    function progress(to){
        if(to+.16<cursor)jump(to);
        cursor=to;
        if(light!==(to>=dawn)){
            light=!light;
            for(const a of active)if(a.key==='rain')ramp(a.gain.gain,a.target*(light?.36:1),.84);
        }
        while(next<schedule.length&&schedule[next].time<=to){
            const {time,key,value}=schedule[next++];
            if(to-time<1.15)sound(key,value,false,details[key]||[key],next);
        }
    }
    function settings(){
        const audible=enabled&&volume>0;
        toggle.setAttribute('aria-pressed',audible);
        $('volumeLabel').textContent=Math.round(volume*100)+'%';
        icon('soundBtn',audible?'wave':'silent','环境音与朗读');
        duck(reading);
        if(!audible){generation++;fade();focus()}
        else if(!ctx)init();
        else{
            if(!active.size)startLayers();
            ramp(master.gain,volume,.032);focus();
        }
    }
    function panelOpen(open){
        btn.setAttribute('aria-expanded',open);panel.hidden=!open;
    }
    btn.onclick=()=>panelOpen(panel.hidden);
    $('mixClose').onclick=()=>panelOpen(false);
    toggle.onclick=()=>{
        enabled=!enabled||!volume;
        if(!volume){volume=.8;slider.value=80}
        settings();
    };
    slider.oninput=()=>{volume=+slider.value/100;enabled=volume>0;settings()};
    for(const event of ['click','keydown','pointerdown'])window.addEventListener(event,e=>{
        if(e.isTrusted&&(!ctx||ctx.state!=='running'))init();
        if(!panel.hidden&&!panel.contains(e.target)&&!btn.contains(e.target)&&event!=='keydown')panelOpen(false);
    },true);
    document.addEventListener('visibilitychange',focus);
    new MutationObserver(focus).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    function tap(key,pan,gain){
        if(!details[key])return;
        const cfg=details[key].slice();
        cfg[4]=pan;
        sound(key,gain*.67,false,cfg,cursor);
    }
    return {tap,travelSeconds,map,poem,duck,progress,jump,pause(v){paused=v;focus()},
        get popup(){return !panel.hidden},hide(){panelOpen(false)}};
}
