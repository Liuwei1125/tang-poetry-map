const brush='Ink,"Kaiti SC",KaiTi,"Songti SC",STSong,serif';

// In long poems each column contains a couplet. Thin spaces mark caesuras
// without printing sideways punctuation or splitting a line in mid-phrase.
function inscription(poem){
    const phrases=poem.body.split(/[，。？！、；：]/).filter(Boolean);
    if(poem.id===1)phrases.splice(0,3,phrases.slice(0,3).join(''));
    if(poem.id===47)phrases.splice(2,2,phrases.slice(2,4).join(' '));
    if(poem.id===100)phrases.splice(8,4,phrases.slice(8,10).join(' '),phrases.slice(10,12).join(' '));
    if(poem.id===97)phrases.splice(16,2,phrases.slice(16,18).join(' '));
    const groups=[];
    const count=phrases.length>=18?2:1;
    for(let i=0;i<phrases.length;i+=count)groups.push(phrases.slice(i,i+count).join(' '));
    return groups;
}

export async function renderPoster(poem,src){
    const image=new Image();
    image.crossOrigin='anonymous';
    image.src=src;
    await Promise.all([image.decode(),document.fonts.load('100px '+brush,poem.title+poem.author+poem.body+'唐')]);
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1620;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const {width:w,height:h}=canvas;
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
    const iw=image.naturalWidth*scale,ih=image.naturalHeight*scale;
    ctx.imageSmoothingQuality='high';
    const focus=image.naturalWidth>image.naturalHeight?window.aim(poem.id):.5;
    const left=Math.max(w-iw,Math.min(0,w/2-iw*focus));
    ctx.drawImage(image,left,(h-ih)/2,iw,ih);

    // Editorial corrections for subjects that can be as pale as their background,
    // such as egrets, moons and the snow-covered flag. x, y and optional type size.
    const placement={
        4:[739,88],18:[643,74,30],33:[811,92],34:[717,86,35],35:[664,88],47:[984,66],52:[660,76],57:[991,72,34],60:[1012,66,33],
        61:[756,83],65:[798,84],66:[974,75],69:[926,60],70:[764,78],72:[823,82],73:[491,64],
        75:[820,85],76:[800,98],82:[819,103],
        95:[838,69,31],96:[987,70,30],97:[936,74,31],102:[709,103],108:[985,88]
    };
    const columns=inscription(poem);
    const units=line=>line.replaceAll(' ','').length+line.split(' ').length*.36;
    const length=Math.max(...columns.map(units));
    const size=placement[poem.id]?.[2]||Math.min(columns.length>5?34:39,Math.floor(547/length));
    const step=Math.min(size*1.53,882/(columns.length+1.4));
    // Test the actual glyph boxes rather than a rectangle over the whole sky.
    // A bright moon or a small dark branch can get lost in a regional average.
    const span=step*(columns.length+1.65);
    const titleSize=Math.min(46,Math.floor(398/poem.title.length));
    const height=Math.ceil(Math.max(315,length*size*1.13+64,poem.title.length*titleSize*1.13+30));
    const marks=[];
    function column(line,x,y,px,a){
        for(const c of line){
            if(c===' '){y+=px*.36;continue}
            marks.push({c,x,y,px,a});
            y+=px*1.13;
        }
    }
    column(poem.title,0,0,titleSize,.82);
    columns.forEach((line,i)=>column(line,-1.27*step-i*step,32,size,.79));
    const ax=-(columns.length+1.4)*step,ay=90;
    column(poem.author,ax,ay,29,.72);
    const samples=ctx.getImageData(0,0,w,Math.min(h,height+238)).data;
    const light=new Uint8Array(samples.length/4);
    for(let i=0;i<light.length;i++)light[i]=(54*samples[i*4]+183*samples[i*4+1]+19*samples[i*4+2])>>8;
    function grade(x,top){
        let black=0,cream=0,texture=0,brightest=0,dimmest=255;
        for(const m of marks){
            let low=255,high=0,sum=0,n=0;
            const mx=Math.round(x+m.x),my=Math.round(top+m.y);
            const offset=Math.ceil(m.px*.43);
            for(let y=my-offset;y<=my+offset;y+=5){
                for(let j=mx-offset;j<=mx+offset;j+=5){
                    const v=light[y*w+j];low=Math.min(v,low);high=Math.max(v,high);
                    sum+=v;n++;
                }
            }
            const avg=sum/n;
            brightest=Math.max(brightest,avg);
            dimmest=Math.min(dimmest,avg);
            texture+=Math.min(145,high-low);
            black+=Math.max(0,155-avg)**2;
            cream+=Math.max(0,avg-105)**2;
        }
        const dense=marks.length;
        const inkPenalty=Math.sqrt(black/dense)+.32*Math.max(0,128-dimmest);
        const ivoryPenalty=Math.sqrt(cream/dense)+.32*Math.max(0,brightest-130);
        const dark=ivoryPenalty<inkPenalty;
        const risk=Math.min(inkPenalty,ivoryPenalty)+texture/dense*.26;
        const margin=Math.min(x-span,w-x);
        const score=risk+.11*Math.abs(top-105)+.048*Math.abs(margin-108)+(x<w*.76?7:0);
        return {x,top,score,risk,dark};
    }
    const candidates=[];
    for(const margin of [108,78,148,200,250,300]){
        if(margin+span>w-70)continue;
        for(const top of [105,73,138,175]){
            candidates.push(grade(w-margin,top),grade(margin+span,top));
        }
    }
    const {x,top,dark,risk}=placement[poem.id]?grade(...placement[poem.id]):candidates.sort((a,b)=>a.score-b.score)[0];
    const rgb=[0,0,0];
    for(const m of marks){
        const ix=4*(Math.round(top+m.y)*w+Math.round(x+m.x));
        rgb.forEach((v,i)=>rgb[i]+=samples[ix+i]/marks.length);
    }
    const pigment=dark?[252,236,201]:[24,38,37];
    const ink=pigment.map((v,i)=>Math.round(.88*v+.12*rgb[i])).join(',');
    if([95,96,97].includes(poem.id)){
        const veil=ctx.createLinearGradient(0,0,0,top+height+190);
        const shade=dark?'#192432':'#fcf2df';
        veil.addColorStop(0,shade+'53');
        veil.addColorStop(.63,shade+'7b');
        veil.addColorStop(1,shade+'00');
        ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
    }else if(risk>32){
        ctx.save();
        ctx.translate(x-span/2,top+height/2-20);
        ctx.scale(span*.65+120,height*.78+90);
        const fade=ctx.createRadialGradient(0,0,.22,0,0,1.12);
        const shade=dark?'#122737':'#fff6e0';
        fade.addColorStop(0,shade+'92');
        fade.addColorStop(.6,shade+'6a');
        fade.addColorStop(1,shade+'00');
        ctx.fillStyle=fade;ctx.fillRect(-1.2,-1.2,2.4,2.4);
        ctx.restore();
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(const m of marks){
        ctx.font=m.px+'px '+brush;
        ctx.fillStyle='rgba('+ink+','+m.a+')';
        if(m.c==='（'||m.c==='）'){
            ctx.save();ctx.translate(x+m.x,top+m.y);ctx.rotate(Math.PI/2);ctx.fillText(m.c,0,0);ctx.restore();
        }else ctx.fillText(m.c,x+m.x,top+m.y);
    }
    ctx.save();ctx.translate(x+ax,top+ay+poem.author.length*33+13);ctx.rotate(-.04);ctx.globalAlpha=.78;
    ctx.strokeStyle=ctx.fillStyle=dark?'#d57852':'#963b27';ctx.lineWidth=1.7;
    ctx.strokeRect(-13,-14,26,28);ctx.font='22px '+brush;ctx.fillText('唐',0,0);
    ctx.restore();
    return canvas;
}
