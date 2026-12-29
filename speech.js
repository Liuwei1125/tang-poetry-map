// A separate utterance for each verse keeps long poems interruptible and
// gives the animation a reliable sync point even on engines without boundaries.
export function speechTiming(poem){
    const times=[],mid=[];
    let seconds=0;
    for(const line of poem.lines){
        times.push(seconds);
        const comma=line.indexOf('，',poem.id===1?4:0);
        const length=text=>[...text].reduce((n,c)=>n+(/[，。？！：；]/.test(c) ? .36 : .39),0);
        mid.push(comma<0?null:seconds+length(line.slice(0,comma+1)));
        seconds+=length(line)+.35;
    }
    return {times,mid,seconds};
}

export function browserSpeech(select,duck,redraw){
    const engine=window.speechSynthesis;
    const supported=!!engine&&!!window.SpeechSynthesisUtterance;
    let choices=[],voice=null,turn=0,current=null,error='',quiet=false;
    function prefer(v){
        // Prefer local Mandarin. Other Chinese voices remain selectable.
        const mandarin=/^(cmn|zh(?:$|[-_](CN|Hans|SG|TW|Hant)))/i.test(v.lang);
        return (mandarin?0:8)+(v.localService?0:4)+(/[-_](CN|Hans)/i.test(v.lang)?0:2)+(v.default?0:1);
    }
    function pick(){
        if(select.value==='rotate')return choices[turn%choices.length];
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
    engine?.addEventListener('voiceschanged',()=>{refresh();redraw()});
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
    function speak(line,start,end,rate){
        const utterance=new window.SpeechSynthesisUtterance(line);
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
            if(current!==token)return;
            clearTimeout(token.timer);
            token.done=true;
            token.rest=.32/rate;
        };
        utterance.onerror=failure;
        // Several mobile engines never report an error on blocked autoplay.
        token.timer=setTimeout(failure,4200);
        try{engine.speak(utterance)}catch{failure()}
    }
    function advance(poem,record,time,dt,rate){
        if(!voice||error||time>=record.seconds){
            if(current)cancel();
            return Math.min(record.seconds,time+dt*rate);
        }
        let index=0;
        while(index+1<record.times.length&&record.times[index+1]<=time)index++;
        const start=record.times[index],end=record.times[index+1]??record.seconds;
        if(!current)speak(poem.lines[index],start,end,rate);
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
        // Keep the last fraction of the line visible until speech actually ends.
        return Math.max(time,Math.min(end-.1,time+dt*rate));
    }
    return {
        advance,cancel,reset,
        get ready(){return !!voice&&!error},
        get status(){return !supported?'不支持朗读':error||(!voice?'无中文音色':voice.localService?'本机':'在线')},
        get label(){return voice?.name||'请在设备上添加中文语音'}
    };
}
