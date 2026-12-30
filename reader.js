import {setupArt} from './share.js';
import {clockFor} from './almanac.js';
import {$,icon} from './view.js';
import {poems} from './poems.js';
import {shelves} from './shelves.js';
import {browserSpeech,speechTiming} from './speech.js';
import {makePlay} from './theater.js';
import {earn} from './listened.js';
import {projection} from './seasons108/projection.js';
const all=poems.map(p=>p.id);
const riverRoute=[23,22,84,13,81,101,46,87];
const stamp=val=>Math.floor(val/60)+':'+String(Math.floor(val)%60).padStart(2,'0');
export function reader({stageAudio,renderer,cam,climate,exit,playback,state}){
    const art=setupArt(),picture=projection(art,climate,stageAudio);
    let play=null,p=null,duration=0,journey=all,roam=false,num=0,mark=-1,bare=false,layout=null,hold=0;
    const card=$('reading'),article=$('paperText'),verse=$('verse'),seek=$('seek');
    let visit=null,enabled=true,record,pass=0;
    const choice=$('voiceChoice'),pace=$('pace');
    const locked=()=>document.hidden||!!document.querySelector('dialog[open]');
    const heard=new Set();
    const speech=browserSpeech(choice,talking=>stageAudio.duck(talking),displayVoice,segment=>{
        // Credit only completed spoken phrases. Scrubbing the scene, a blocked
        // speech engine or repeating a phrase cannot fill a gap.
        heard.add(segment);
        if(heard.size===record.segments.length)earn(p.id);
    });
    function displayVoice(){
        if(!p)return;
        const reading=enabled&&!pass&&speech.ready;
        const label=!speech.available?'无音色':pass?'重听':!speech.ready?'点读':!enabled?'朗读':state()?'已暂停':'朗读中';
        $('speak').setAttribute('aria-pressed',reading);
        $('speak').querySelector('span').textContent=label;
        icon('speak',reading?'voice':'silent',!speech.available?'查看中文语音设置':reading&&!state()?'关闭朗读':'开启朗读');
        $('speaker').textContent=speech.status;
        $('speaker').title=speech.label;
        document.body.dataset.narrator=reading?'browser':'silent';
    }
    function jump(at){
        speech.cancel();
        pass=hold=0;
        duration=Math.max(0,Math.min(at,p.seconds));
        stageAudio.jump(duration);
        displayVoice();highlight();
        if(enabled&&!state()&&!locked())speech.advance(record,duration,0,+pace.value);
    }
    function choose(){
        record=speechTiming(p);
        heard.clear();
        picture.track(record);
        stageAudio.poem(p.id,record);
        p.seconds=record.seconds;
        play.env.solarClock=clockFor(p.id,record);
        $('endtime').textContent=stamp(p.seconds);
        jump(0);
    }
    function readHere(){
        if(!p)return;
        const at=pass||mark<0?0:record.times[mark];
        enabled=true;
        speech.reset();
        if(state())playback();
        jump(at);
    }
    $('speak').onclick=()=>{
        if(!p)return;
        if(!speech.available){
            speech.reset();
            if(!speech.available){
                if(picture.active)$('folio').click();
                if(!stageAudio.popup)$('soundBtn').click();
                displayVoice();
                return;
            }
        }
        if(pass||state()||!enabled||!speech.ready)readHere();
        else{enabled=false;speech.cancel();displayVoice()}
    };
    choice.onchange=readHere;
    pace.onchange=()=>{if(p&&enabled&&!pass)jump(record.times[Math.max(0,mark)])};
    const modal=()=>{if(locked())speech.cancel()};
    new MutationObserver(modal).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    document.addEventListener('visibilitychange',modal);
    window.addEventListener('pagehide',speech.cancel);
    const library=shelves((id,steps)=>open(id,steps),art.browse);
    const update=()=>{
        const label=roam?'暂停连播':journey===riverRoute?'继续漫游':'自动连播';
        $('auto').querySelector('span').textContent=label;
        icon('auto',roam?'pause':'play');
        $('progress').hidden=true;
    };
    function measure(){
        const {width,height}=card.getBoundingClientRect();
        if(width&&height){
            layout={width:width+Math.min(56,Math.max(22,.031*innerWidth)),height:height+20};
            document.body.style.setProperty('--cardW',layout.width+'px');
            document.body.style.setProperty('--cardH',layout.height+'px');
        }
    }
    function showText(visible){
        bare=!visible;
        document.body.classList.toggle('bare',bare);
        icon('bare',bare?'eyeOff':'eye',bare?'显示诗页':'隐去诗页');
        if(visible)measure();
    }
    function prepareRoute(id){
        if(id&&!p)enabled=true;
    }
    function detach(completed){
        const previous=visit;visit=null;
        $('visitFoot').hidden=true;$('sheetFoot').hidden=false;
        $('returnMap').title='回到地图';
        if(previous)previous.end(completed);
    }
    function open(id,list=all,auto=false,arrival=null){
        if(!poems[id-1])return;
        if(visit)detach(false);
        visit=arrival;
        if(visit){
            $('visitLabel').textContent=visit.label;
            $('visitFoot').hidden=false;$('sheetFoot').hidden=true;
            $('returnMap').title='暂停漫游，返回地图';
        }
        speech.reset(true);
        let prior=play;
        play=makePlay(id);prior?.remove();
        climate.enter(play.env);
        p={...poems[id-1]};art.setPoem(p);
        if(state()){pass=1;playback();}
        journey=list.length>1||document.body.classList.contains('tracing')?list:all;
        for(const id of ['next','previous','auto'])$(id).disabled=journey.length<2;
        num=journey.indexOf(p.id);roam=auto;duration=0;mark=-1;hold=0;
        document.body.classList.add('reading');
        document.body.classList.toggle('night',play.env.night);
        document.body.dataset.poem=id;
        $('place').textContent=p.place;
        $('modern').textContent='第 '+String(p.id).padStart(3,'0')+' 首 · '+'〇一二三四五六七八九'[p.grade]+'年级';
        const related=poems.filter(q=>q.place===p.place).length;
        $('same').hidden=related<2;$('same').textContent='同地 '+related+' 首';
        $('poemTitle').textContent=p.title;$('author').textContent='唐 · '+p.author;
        verse.replaceChildren();
        for(const [j,line] of p.lines.entries()){
            const el=document.createElement('button');
            el.textContent=line;el.title='跳到这一句';
            el.onclick=()=>{if(state())playback();if(enabled)speech.reset();jump(record.times[j])};
            verse.append(el);
        }
        $('note').textContent=p.note;
        $('endtime').textContent=stamp(p.seconds);
        $('back').title='关闭诗页';$('back').setAttribute('aria-label','关闭诗页');
        card.hidden=false;article.scrollTop=0;showText(true);
        $('world').getAnimations().forEach(a=>a.cancel());
        $('world').animate([{opacity:.35},{opacity:1}],{duration:515,easing:'ease-out'});
        update();
        picture.open(p,visit);
        choose();
    }
    function highlight(){
        const f=duration/p.seconds;
        let index=-1;while(index+1<record.times.length&&duration+.072>=record.times[index+1])index++;
        if(index!==mark){
            mark=index;
            const el=verse.children[mark];
            for(const b of verse.children)b.classList.toggle('reciting',b===el);
            if(!el)article.scrollTop=0;
            if(el&&!bare&&article.scrollHeight>article.clientHeight+2){
                const dy=el.getBoundingClientRect().top-article.getBoundingClientRect().top;
                if(mark===0)article.scrollTop=0;
                else if(dy<2||dy+el.offsetHeight>article.clientHeight-4)article.scrollTo({top:article.scrollTop+dy-article.clientHeight*.38,behavior:'smooth'});
            }
        }
        seek.value=Math.round(f*1000);
        seek.style.setProperty('--fraction',(100*f)+'%');
        $('played').textContent=stamp(duration);
    }
    function move(dir){
        if(!p)return;
        if(visit){
            if(dir>0){if(state())playback();stop(true)}
            else {play.reset();picture.reset();jump(0)}
            return;
        }
        if(journey.length<2)return;
        open(journey[(num+dir+journey.length)%journey.length],journey,roam);
    }
    function stop(completed=false){
        if(!p)return;
        picture.close();delete document.body.dataset.narrator;
        speech.cancel();p=null;play.remove();play=null;card.hidden=true;roam=false;bare=false;
        document.body.classList.remove('reading','bare');delete document.body.dataset.poem;
        exit(!!visit&&completed===true);detach(completed===true);
    }
    function frame(dt){
        if(!state()&&!locked()){
            const rate=+pace.value;
            if(enabled&&!pass)duration=speech.advance(record,duration,dt,rate);
            else if(!pass||!picture.active)duration=Math.min(p.seconds,duration+dt*rate);
            if(!(pass&&picture.active)&&duration>=p.seconds){
                hold+=dt;
                if(visit&&hold>.65){stop(true);return}
                if(hold>1.18){
                    if(roam&&num+1<journey.length)move(1);
                    else {roam=false;update();duration=picture.active?p.seconds:0;hold=0;pass=1;displayVoice()}
                }
            }
        }
        stageAudio.progress(duration);highlight();
        if(picture.frame(state()?0:dt,duration,play.env))return;
        play.draw(renderer,cam,duration,duration/p.seconds,innerWidth,innerHeight,layout,innerWidth<=760&&innerHeight>530,bare);
    }
    function interrupt(){if(roam){roam=false;update()}}
    seek.oninput=()=>jump(Number(seek.value)/1000*p.seconds);
    $('replay').onclick=()=>{play.reset();picture.reset();speech.reset();if(state())playback();jump(0)};
    $('bare').onclick=()=>showText(bare);
    $('index').onclick=()=>library({reset:true});
    $('browse').onclick=()=>library();
    $('same').onclick=()=>library({location:p.place});
    $('returnMap').onclick=stop;
    $('back').onclick=()=>picture.active?$('fold').click():stop();
    $('skipVisit').onclick=()=>{if(visit){if(state())playback();stop(true)}};
    $('previous').onclick=()=>move(-1);$('next').onclick=()=>move(1);
    $('cruise').onclick=()=>open(riverRoute[0],riverRoute,true);
    $('auto').onclick=()=>{roam=!roam;if(roam&&pass)jump(0);if(roam&&state())playback();update()};
    window.addEventListener('resize',()=>{if(p)measure()});
    new ResizeObserver(()=>{if(p)measure()}).observe(card);
    return {open,stop,frame,move,interrupt,prepareRoute,browse:art.browse,listen(id){enabled=true;open(id)},paused(){
         if(state())speech.cancel();
         displayVoice();
    },get active(){return !!play},turn(dx,dy){interrupt();play.turn(dx,dy)},zoom(f){interrupt();play.zoom(f)}};
}
