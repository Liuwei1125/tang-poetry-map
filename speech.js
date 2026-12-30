// Use the same breaths as the projected captions. Speech events anchor the
// scene even when a voice exposes no word-level timing.
export function speechTiming(poem){
    const times=[],mid=[],segments=[];
    let seconds=0;
    const length=text=>[...text].reduce((n,c)=>n+(/[，。？！：；]/.test(c) ? .36 : .39),0);
    for(const [i,line] of poem.lines.entries()){
        times.push(seconds);
        // Keep “鹅，鹅，鹅” and “青箬笠，绿蓑衣” together.
        const cut=poem.id===1&&i===0?3:poem.id===47&&i===1?2:1;
        const pause=[...line.slice(0,-1).matchAll(/[，？！]/g)][cut-1];
        const parts=pause?[line.slice(0,pause.index+1),line.slice(pause.index+1)]:[line];
        mid.push(pause?seconds+length(parts[0]):null);
        for(const [j,text] of parts.entries()){
            const start=seconds,last=j===parts.length-1;
            seconds+=length(text)+(last ? .35 : 0);
            segments.push({text,start,end:seconds,rest:last ? .35 : .18});
        }
    }
    return {times,mid,seconds,segments};
}

export function browserSpeech(select,duck,redraw,heard){
    const engine=window.speechSynthesis;
    const supported=!!engine&&!!window.SpeechSynthesisUtterance;
    let choices=[],voice=null,turn=-1,current=null,error='',quiet=false;
    function prefer(v){
        // Prefer local Mandarin. Other Chinese voices remain selectable.
        const mandarin=/^(cmn|zh(?:$|[-_](CN|Hans|SG|TW|Hant)))/i.test(v.lang);
        return (mandarin?0:8)+(v.localService?0:4)+(/[-_](CN|Hans)/i.test(v.lang)?0:2)+(v.default?0:1);
    }
    function pick(){
        if(select.value==='rotate'&&choices.length)return choices[Math.max(turn,0)%choices.length];
        return choices.find(v=>v.voiceURI===select.value)||choices[0];
    }
    function refresh(){
        const previous=select.value;
        choices=supported?engine.getVoices().filter(v=>/^(zh|cmn|yue)(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>prefer(a)-prefer(b)):[];
        select.replaceChildren(new Option(choices.length?'自动选择':'未找到中文音色','auto'));
        if(choices.length>1)select.add(new Option('按首轮换','rotate'));
        for(const v of choices)select.add(new Option(v.name+' · '+(v.localService?'本机':'在线'),v.voiceURI));
        select.disabled=!choices.length;
        if([...select.options].some(o=>o.value===previous))select.value=previous;
        voice=pick();
    }
    refresh();
    engine?.addEventListener?.('voiceschanged',()=>{refresh();redraw()});
    function mix(active){
        if(quiet!==active){quiet=active;duck(active)}
    }
    function cancel(){
        const pending=current;
        current=null;
        if(pending){
            clearTimeout(pending.timer);
            if(!pending.done)engine.cancel();
        }
        mix(false);
    }
    function reset(next=false){
        cancel();
        error='';
        if(next)turn++;
        refresh();
    }
    function speak(segment,rate){
        const {text,start,end,rest}=segment;
        const utterance=new window.SpeechSynthesisUtterance(text);
        utterance.lang=voice.lang;
        utterance.voice=voice;
        utterance.rate=.86*rate;
        const token=current={utterance,started:false,done:false};
        function failure(){
            if(current!==token||token.done)return;
            error='朗读受限';
            cancel();
            redraw();
        }
        utterance.onstart=()=>{
            if(current!==token)return;
            token.started=true;
            clearTimeout(token.timer);
            token.timer=setTimeout(failure,Math.max(10000,3000*(end-start)/rate));
            mix(true);
        };
        utterance.onend=()=>{
            if(current!==token||token.done)return;
            clearTimeout(token.timer);
            token.done=true;
            token.rest=rest/rate;
            if(token.started)heard(segment);
        };
        utterance.onerror=failure;
        // Several mobile engines never report an error on blocked autoplay.
        token.timer=setTimeout(failure,4200);
        try{engine.speak(utterance)}catch{failure()}
    }
    function advance(record,time,dt,rate){
        if(!voice||error||time>=record.seconds){
            if(current)cancel();
            return Math.min(record.seconds,time+dt*rate);
        }
        const segment=record.segments.find(part=>time<part.end);
        const {end}=segment;
        if(!current)speak(segment,rate);
        if(!current)return time;
        if(current.done){
            current.rest-=dt;
            if(current.rest<=0){
                current=null;
                if(end===record.seconds)mix(false);
                return end;
            }
        }
        if(!current.started&&!current.done)return time;
        // Keep the last fraction of the phrase visible until speech ends.
        return Math.max(time,Math.min(end-.1,time+dt*rate));
    }
    return {
        advance,cancel,reset,
        get available(){return !!voice},
        get ready(){return !!voice&&!error},
        get status(){return !supported?'不支持朗读':error||(!voice?'无中文音色':voice.localService?'本机':'在线')},
        get label(){return voice?.name||'请在设备上添加中文语音'}
    };
}
