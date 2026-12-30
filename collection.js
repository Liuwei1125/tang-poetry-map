import {$} from './view.js';
import {poems} from './poems.js';
import {hasCard,cardIds,canSave} from './listened.js';

const num=id=>String(id).padStart(3,'0');
function image(id){
    const img=new Image();img.alt='';window.frameImage(img,id);img.draggable=false;
    return img;
}

export function collection({listen,browse,replay}){
    const modal=$('cardBook'),list=$('cardList'),tabs=modal.querySelectorAll('[data-show]');
    const toast=$('earned'),empty=$('cardEmpty'),draw=$('drawCard');
    let filter='all',timer,fresh;
    function update(){
        const latest=cardIds(),n=latest.length;
        $('collected').textContent=n;
        $('tally').textContent=n+' / '+poems.length;
        const fan=[...new Set([...latest,46,30,23])].slice(0,3);
        $('fan').replaceChildren(...fan.reverse().map(image));
        $('meter').firstChild.style.width=n/poems.length*100+'%';
        if(!modal.open)return;
        $('cardHint').textContent=(n===poems.length?'山河入卷，已集齐全部诗卡。点开诗卡可赏画、保存或重听。':'听完一首诗，点亮一幅画。点亮后可赏画、保存或重听。')+
          (canSave()?'':' 当前浏览器只能临时记录。');
        draw.querySelector('span').textContent=n===poems.length?'随机重听':'抽一首';
        draw.title=n===poems.length?'随机重听一首':'从待点亮的诗里随机抽一首听';
        for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.show===filter);
        const lit=latest.map(id=>poems[id-1]);
        const items=filter==='lit'?lit:filter==='unlit'?poems.filter(p=>!hasCard(p.id)):poems;
        const frag=document.createDocumentFragment();
        for(const p of items){
            const card=document.createElement('button'),litUp=hasCard(p.id);
            card.dataset.id=p.id;
            card.className=litUp?'lit':'';
            card.setAttribute('aria-label',p.title+' · '+p.author+(litUp?'，已点亮，查看画作':'，待点亮，入诗听读'));
            card.innerHTML='<em>'+num(p.id)+'</em><div><strong>'+p.title+'</strong><small>'+p.author+'</small></div>'+
                (litUp?'<i>已藏</i>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8v8l6-4Z" fill="currentColor"/></svg>');
            card.prepend(image(p.id));
            card.onclick=()=>litUp?browse(p,lit,enter):enter(p.id);
            frag.append(card);
        }
        list.replaceChildren(frag);
        empty.hidden=!!items.length;
        empty.textContent=filter==='lit'?'抽一首听听，收下第一张诗卡。':'一百零八首，已尽入囊中。';
    }
    function enter(id){modal.close();listen(id)}
    $('openCards').onclick=()=>{
        filter='all';modal.showModal();update();list.scrollTop=0;
        if(fresh){
            const card=list.querySelector('[data-id="'+fresh+'"].lit');
            if(card){
                card.scrollIntoView({block:'nearest'});
                card.classList.add('unveil');
            }
            fresh=null;
        }
    };
    modal.onclose=()=>{if(!modal.open)list.replaceChildren()};
    $('revisit').onclick=()=>{modal.close();replay()};
    tabs.forEach(button=>button.onclick=()=>{
        filter=button.dataset.show;list.scrollTop=0;update();
    });
    draw.onclick=()=>{
        const rest=poems.filter(p=>!hasCard(p.id));
        const pool=rest.length?rest:poems;
        enter(pool[Math.floor(Math.random()*pool.length)].id);
    };
    addEventListener('poem-cards-changed',update);
    addEventListener('poem-earned',({detail:{id}})=>{
        fresh=id;
        clearTimeout(timer);
        const n=cardIds().length;
        window.frameImage(toast.querySelector('img'),id);
        toast.querySelector('small').textContent=n===poems.length?'全部集齐 · 108 首':'诗卡点亮　'+n+' / '+poems.length;
        toast.querySelector('b').textContent=poems[id-1].title;
        toast.hidden=false;
        timer=setTimeout(()=>toast.hidden=true,3200);
    });
    update();
}
