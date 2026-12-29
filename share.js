import {renderPoster} from './poster.js';
const $=id=>document.getElementById(id);

export function setupArt(){
    const dlg=$('artDialog'),preview=$('artPreview'),save=$('saveArt'),send=$('sendArt'),status=$('artStatus');
    let active,poem,epoch=0,file,url,wall=false,collection=[],onEnter;
    function clear(){
        epoch++;
        if(url)URL.revokeObjectURL(url);
        url=file=null;
        preview.removeAttribute('src');
        save.removeAttribute('href');
        send.disabled=true;
        save.hidden=true;
    }
    async function paint(plain){
        clear();
        const key=epoch;
        wall=plain;
        status.textContent='正在装裱…';
        $('artName').textContent=poem.title;
        $('enterPoem').firstChild.nodeValue=poem.author+' · 入诗听读';
        $('asWallpaper').setAttribute('aria-pressed',plain);
        $('asPoster').setAttribute('aria-pressed',!plain);
        try{
            const src=paintings[poem.id];
            let canvas;
            if(plain){
                const img=new Image();
                img.src=src;
                await img.decode();
                if(epoch!==key)return;
                canvas=document.createElement('canvas');
                canvas.width=img.naturalWidth;
                canvas.height=img.naturalHeight;
                canvas.getContext('2d').drawImage(img,0,0);
            }else canvas=await renderPoster(poem,src);
            if(epoch!==key)return;
            const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
            if(epoch!==key)return;
            if(!blob)throw Error('PNG');
            const name=poem.title+'·'+poem.author+'·'+(plain?'无字壁纸':'诗笺')+'.png';
            file=new File([blob],name,{type:blob.type});
            preview.src=url=URL.createObjectURL(file);
            preview.alt=name;
            save.href=url;
            save.download=name;
            save.hidden=false;
            send.disabled=false;
            status.textContent=canvas.width+' × '+canvas.height+'　PNG';
            const shareable=navigator.canShare?.({files:[file]});
            send.textContent=shareable?'分享图片':'复制图片';
            send.hidden=!shareable&&!(navigator.clipboard?.write&&window.ClipboardItem);
        }catch{
            if(key===epoch)status.textContent='图片未能载入，请点上方选项重试';
        }
    }
    function show(p,items=[],enter=null){
        if(!p)return;
        poem=p;
        collection=items;
        onEnter=enter;
        $('artPrev').hidden=$('artNext').hidden=items.length<2;
        $('enterPoem').hidden=!enter;
        dlg.classList.toggle('fromAlbum',!!enter);
        dlg.showModal();
        paint(!!enter);
    }
    function turn(delta){
        if(collection.length<2)return;
        const index=collection.findIndex(p=>p.id===poem.id);
        poem=collection[(index+delta+collection.length)%collection.length];
        paint(wall);
    }
    $('artPrev').onclick=()=>turn(-1);
    $('artNext').onclick=()=>turn(1);
    dlg.onkeydown=e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
            e.preventDefault();e.stopPropagation();
            turn(e.key==='ArrowRight'?1:-1);
        }
    };
    let swipe;
    preview.ontouchstart=e=>{swipe=e.touches.length===1?e.touches[0]:null};
    preview.ontouchend=e=>{
        if(!swipe)return;
        const dx=swipe.clientX-e.changedTouches[0].clientX,dy=swipe.clientY-e.changedTouches[0].clientY;
        if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy))turn(Math.sign(dx));
        swipe=null;
    };
    $('enterPoem').onclick=()=>{dlg.close();onEnter?.(poem.id)};
    $('showArt').onclick=()=>show(active);
    $('closeArt').onclick=()=>dlg.close();
    dlg.onclose=()=>{if(!dlg.open)clear()};
    $('asWallpaper').onclick=()=>paint(true);
    $('asPoster').onclick=()=>paint(false);
    send.onclick=async()=>{
        if(!file)return;
        const key=epoch;
        try{
            if(navigator.canShare?.({files:[file]}))await navigator.share({title:poem.title,files:[file]});
            else{
                await navigator.clipboard.write([new ClipboardItem({'image/png':file})]);
                if(key===epoch)status.textContent='图片已复制，可粘贴到聊天中';
            }
        }catch(e){
            if(key===epoch&&e.name!=='AbortError')status.textContent='请保存图片后分享';
        }
    };
    $('linkArt').onclick=async()=>{
        const base=location.protocol==='file:'?'https://liuwei1125.github.io/tang-poetry-map/':location.origin+location.pathname;
        const link=base+'#poem='+poem.id;
        try{
            await navigator.clipboard.writeText(link);
            status.textContent='已复制本诗链接';
        }catch{window.prompt('复制本诗链接',link)}
    };
    return {
        browse:show,
        setPoem(p){
            active=p;
            $('reading').style.setProperty('--art','url("'+paintings[p.id]+'")');
        }
    };
}
