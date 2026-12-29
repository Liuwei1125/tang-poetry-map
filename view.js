import {paper,rand} from './atlas.js';
export const $=id=>document.getElementById(id);
const icons={
    wave:'<path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4" stroke-width="1.9"/>',
    trail:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 18h7a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7"/>',
    season:'<circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>',
    voice:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
    silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6"/>',
    redo:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
    eye:'<path d="M1.5 12S5 4.7 12 4.7 22.5 12 22.5 12 19 19.3 12 19.3 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.5"/>',
    eyeOff:'<path d="M3 3L21 21M9 5C18 2 22 12 22 12S20 15 19 15M15 19C7 21 2 12 2 12S4 9 6 8"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/>',
    flat:'<path d="M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17"/>',
    cube:'<path d="M2 6L12 1L22 6V18L12 23L2 18Z M2 6L12 11L22 6M12 11V23"/>',
    play:'<path fill="currentColor" d="M6 3.8Q6 2 7.6 3L21 11.2Q22 12 21 12.8L7.6 21Q6 22 6 20Z" stroke="none"/>',
    pause:'<path d="M8 5V19M16 5V19" stroke-width="3"/>',
    pin:'<path d="M12 22S4 14 4 9.5a8 8 0 1 1 16 0C20 14 12 22 12 22Z"/><circle cx="12" cy="9.5" r="2.8"/>',
    off:'<path d="M4.5 6A8 8 0 0 0 4 9.5C4 14 12 22 12 22s2-2.1 4-4.8M8 3a8 8 0 0 1 11 11M2 2l20 20"/>',
    book:'<path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21"/><path d="M5 8l4 1M5 12l4 1M15 9l4-1M15 13l4-1"/>',
    expand:'<path d="M3 9V4H9M15 4H21V9M21 15V20H15M9 20H3V15"/>',
    shrink:'<path d="M3 9H9V4M15 4V9H21M21 15H15V20M9 20V15H3"/>',
    focus:'<path d="M12 1V6M12 18V23M1 12H6M18 12H23"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
    photo:'<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="1.7"/><path d="M3 18L9 12L12 15L16 10L22 16"/>',
    moon:'<path d="M20.8 14.2A9.1 9.1 0 0 1 9.9 3.1 9.1 9.1 0 1 0 20.8 14.2Z"/><path d="M17.5 3V9M14.5 6H20.5"/>',
    sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M20 4L18 6M4 20L6 18"/>',
    plus:'<path d="M4 12H20M12 4V20"/>',minus:'<path d="M4 12H20"/>',
    close:'<path d="M5 5L19 19M19 5L5 19"/>',left:'<path d="M15 4L7 12L15 20"/>',right:'<path d="M9 4L17 12L9 20"/>'
};
function svg(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'}
export function icon(id,name,title){
    const el=$(id);
    el.querySelector('i').innerHTML=svg(name);
    if(title){el.title=title;el.setAttribute('aria-label',title)}
}
export function prepare(){
    document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
    document.querySelectorAll('dialog').forEach(d=>{
        d.querySelector('.close').onclick=()=>d.close();
        d.onclick=e=>{if(e.target===d&&(e.clientX<d.offsetLeft||e.clientX>d.offsetLeft+d.offsetWidth||e.clientY<d.offsetTop||e.clientY>d.offsetTop+d.offsetHeight))d.close()};
    });
    $('screen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()};
    if(!document.fullscreenEnabled)$('screen').hidden=true;
    document.onfullscreenchange=()=>document.fullscreenElement?icon('screen','shrink','退出全屏'):icon('screen','expand','全屏');
    const tex=paper(220,220);
    const data=tex.createImageData(220,220);
    for(let i=0;i<data.data.length;i+=4){
        let val=rand()*241+14;
        data.data.set([val,val*.92,val*.8,185],i);
    }
    tex.putImageData(data,0,0);
    document.documentElement.style.setProperty('--texture','url('+tex.canvas.toDataURL()+')');
}
export function heaven(){
    const W=Math.max(600,innerWidth*1.5),H=Math.max(270,innerHeight*.54);
    for(const dark of [false,true]){
        const canvas=$(dark?'dusk':'dawn');
        canvas.width=W;canvas.height=H;
        const ctx=canvas.getContext('2d');
        const x=W*(innerWidth>900?.49:.58),y=H*.31,r=Math.min(H*.167,W*.062);
        let grad=ctx.createLinearGradient(0,0,0,H);
        grad.addColorStop(0,dark?'#112c43':'#f8ecd3');
        grad.addColorStop(.45,dark?'#32536a':'#fbedd1');
        grad.addColorStop(1,dark?'#294657':'#f9f1da');
        ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
        if(dark){
            for(let i=0;i<320;i++){ctx.fillStyle='rgba(255,242,177,'+rand()+')';ctx.fillRect(rand()*W,rand()*H*.7,1.75,1.75)}
        }
        let glow=ctx.createRadialGradient(x,y,r,x,y,4*r);
        glow.addColorStop(0,dark?'#89caff5e':'#ffad5e6e');glow.addColorStop(1,'#fff2d300');
        ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
        const disc=ctx.createLinearGradient(x,y-r,x,y+r);
        disc.addColorStop(0,dark?'#fffee9':'#dd5c32');disc.addColorStop(1,dark?'#ffe9a7':'#ffb46e');
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=disc;ctx.fill();
        const strata=dark?['#375467','#253f55','#162c41']:['#cfb994','#a4aaa0','#668983'];
        for(let j=0;j<3;j++){
            ctx.beginPath();ctx.moveTo(0,H);
            for(let i=0;i<=W+3;i+=2){
                let u=i/W;
                let v=.46+j*.114;
                for(let k=0;k<9;k++)v+=Math.cos(u*32*1.96**k+j*8+k)*.076*.57**k;
                v+=.14*Math.max(0,1-Math.abs(u-.12)*6);
                ctx.lineTo(i,H*v);
            }
            ctx.lineTo(W,H);ctx.closePath();
            const wash=ctx.createLinearGradient(0,H*(.31+j*.1),0,H*(.59+j*.15));
            wash.addColorStop(0,strata[j]+(dark?'d3':'be'));wash.addColorStop(1,strata[j]+'00');ctx.fillStyle=wash;ctx.fill();
        }
        for(let i=0;i<68;i++){
            const a=rand()*W,b=(rand()*.48+.16)*H;
            ctx.fillStyle=(dark?'rgba(186,206,219,':'rgba(255,249,216,')+(rand()*.47)+')';
            ctx.beginPath();ctx.ellipse(a,b,10+rand()*W*.102,rand()*H*.009,0,0,Math.PI*2);ctx.fill();
        }
        for(let i=0;i<9;i++){
            const a=x-1.26*r-i*r*.246,b=y+Math.sin(i*.69)*14+(rand()-.5)*31,s=(rand()*.8+.46)*r*.118;
            ctx.beginPath();ctx.moveTo(a-s,b-s*.52);ctx.quadraticCurveTo(a-s*.2,b-s*.53,a,b);ctx.quadraticCurveTo(a+s*.28,b-s*.6,a+s,b-s*.45);ctx.lineWidth=1.7;ctx.strokeStyle=dark?'#fae6c1':'#34493e';ctx.stroke();
        }
    }
}
