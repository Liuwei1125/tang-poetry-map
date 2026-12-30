// A manual scheduler lets CI test individual speech boundaries even on a
// machine with no Mandarin voice installed. Native mode never replaces speak.
export function installVoiceProbe(native) {
    const probe = window.voiceProbe = {requests:[],started:[],ended:[],failed:[]};
    if (native) {
        const speech = window.speechSynthesis;
        if (!speech) return;
        const speak = speech.speak.bind(speech);
        speech.speak = utterance => {
            probe.requests.push(utterance.text);
            utterance.addEventListener('start', () => probe.started.push(utterance.text));
            utterance.addEventListener('end', () => probe.ended.push(utterance.text));
            utterance.addEventListener('error', event => probe.failed.push(event.error));
            return speak(utterance);
        };
        return;
    }
    const voices=['zh-A','zh-B'].map((voiceURI,i) => ({
        voiceURI, name:voiceURI, lang:'zh-CN', localService:true, default:i===0
    }));
    class Utterance extends EventTarget {
        constructor(text) { super(); this.text = text; }
        fire(type) {
            const event = new Event(type);
            this.dispatchEvent(event);
            this['on'+type]?.(event);
        }
    }
    let active;
    const engine = Object.assign(new EventTarget(), {
        getVoices: () => voices,
        speak(utterance) {
            active=utterance;
            probe.requests.push({text:utterance.text,voice:utterance.voice?.voiceURI,rate:utterance.rate});
            queueMicrotask(() => {
                if (active!==utterance) return;
                probe.started.push(active.text);
                active.fire('start');
            });
        },
        cancel() { active=null; }
    });
    probe.complete = () => {
        if (!active) throw Error('No active utterance');
        const utterance = active;
        active=null;
        probe.ended.push(utterance.text);
        utterance.fire('end');
    };
    Object.defineProperty(window,'speechSynthesis',{value:engine});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Utterance});
}
