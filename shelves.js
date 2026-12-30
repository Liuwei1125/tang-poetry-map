import {$} from './view.js';
import {poems} from './poems.js';
export function shelves(select,preview){
    const dialog=$('library'),entries=$('entries'),filters=$('grades'),field=$('query');
    let album=false,grade=0,visible=poems,placeOnly='';
    function show({reset=false,location=''}={}){
        if(reset||location){field.value=placeOnly=location;grade=0;render()}
        if(!dialog.open)dialog.showModal();
        if(innerWidth>760)field.focus({preventScroll:true});
        if(reset||location)entries.scrollTop=0;
    }
    addEventListener('art-changed',render);
    function render(){
        const text=field.value.trim().replace(/[，。！？\s、·《》]/g,'');
        visible=poems.filter(p=>(!grade||p.grade===grade)&&(placeOnly?p.place===placeOnly:!text||(/^\d+$/.test(text)?p.id===Number(text):
            (p.title+p.author+p.body+p.place).replace(/[，。！？\s、·《》]/g,'').includes(text))));
        $('total').textContent=visible.length===108?'108 首':visible.length+' / 108 首';
        $('clearQuery').hidden=!field.value;
        $('noResults').hidden=visible.length>0;
        for(let i=0;i<10;i++)filters.children[i].setAttribute('aria-pressed',grade===i);
        entries.replaceChildren();
        for(const p of visible){
            const line=document.createElement('button');
            line.dataset.id=p.id;
            line.innerHTML='<small>'+String(p.id).padStart(3,'0')+'</small><div><strong>'+p.title+'</strong><span>'+p.body.split(/[。！？]/)[0]+'</span></div><em>'+p.author+'</em>';
            const enter=id=>{dialog.close();select(id,visible.map(q=>q.id))};
            if(album){
                const img=new Image();
                img.alt='';img.loading='lazy';img.decoding='async';window.frameImage(img,p.id);line.prepend(img);
                line.title=p.title+' · '+p.author;
                line.onclick=()=>preview(p,visible,enter);
            }else line.onclick=()=>enter(p.id);
            entries.append(line);
        }
        entries.scrollTop=0;
    }
    $('album').onclick=()=>{
        album=!album;
        entries.classList.toggle('album',album);
        $('album').setAttribute('aria-pressed',album);
        $('album').querySelector('b').textContent=album?'列表':'画册';
        render();
    };
    for(let i=0;i<10;i++){
        const label=document.createElement('button');
        label.textContent=i?'〇一二三四五六七八九'[i]+'年级':'全部';
        label.onclick=()=>{grade=i;render()};filters.append(label);
    }
    $('openAlbum').onclick=()=>{
        show({reset:true});
        if(!album)$('album').click();
    };
    field.oninput=()=>{placeOnly='';render()};field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();entries.firstElementChild?.click()}};
    $('clearQuery').onclick=()=>{field.value=placeOnly='';render();field.focus()};
    render();
    return show;
}
