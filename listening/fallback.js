import {framing} from './framing.js'
import {layout,ease,approach} from './path.js'
export function flat(c,tex,hit){
 const g=c.getContext('2d')
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 let W,H,cfg,ring=null,now=0,elapsed=0
 const {pose,recenter}=framing(c,()=>render(elapsed,now))
 const src=k=>tex[k].image
 function resize(){
  W=c.width=c.clientWidth;H=c.height=c.clientHeight;cfg=layout(W/H)
 }
 function onResize(){resize();render(elapsed,now)}
 function dispose(){window.removeEventListener('resize',onResize)}
 window.addEventListener('resize',onResize);resize()
 function render(t,clock){
   now=clock;elapsed=t
   const {pan,tilt,zoom}=pose
   if(!pose.manual&&!quiet)pose.travel=approach(t,cfg.portrait)
   const [x0,y,z,a,b,ang]=[0,2.06,13-pose.travel,0,cfg.skyPitch,cfg.open]
   const lens=H*.5/Math.tan(ang*Math.PI/360)/zoom
   const u=W/2-(a+pan)*lens,h=H/2+(b+tilt)*lens
   const x=x0
   const mx=u+cfg.mx*lens,my=h-lens*(cfg.my-ease((t-3.6)/11.2)*(cfg.my+.06))
   const lamp=(x,y,r,color)=>{
     const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,'transparent')
     g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)
   }
   g.fillStyle='#071726';g.fillRect(0,0,W,H)
   g.drawImage(src('sky'),u-lens*1.4,h-1.12*lens,2.8*lens,1.12*lens)
   if(my<h){lamp(mx,my,lens*.22,'#ffc97777');g.fillStyle='#fff6dc';g.beginPath();g.arc(mx,my,.028*lens,0,7);g.fill()}
   const water=g.createLinearGradient(0,h,0,H+1);water.addColorStop(0,'#315871');water.addColorStop(1,'#071420')
   g.fillStyle=water;g.fillRect(0,h,W,H-h)
   const item=(k,X,Y,Z,w,r=0,f=1)=>{
    if(z-Z<.1)return
    const s=lens/(z-Z),p=src(k)
    const sw=w*s,sh=sw*p.height/p.width,xx=u+(X-x)*s-sw*.5,yy=h+y*s
    g.save();g.globalAlpha=f;g.drawImage(p,xx,yy-Y*s-sh*r,sw,sh)
    if(r>.66){
       g.translate(0,yy);g.scale(1,-1);g.globalAlpha=f*.36
       g.drawImage(p,xx,-Y*s-sh*r,sw,sh)
    }
    g.restore()
   }
   item('woods',0,0,-83,96,.823,.5)
   item('isle',cfg.bellX,0,-48,cfg.bellW,.83,.77)
   item('bridge',cfg.bridgeX,0,-35,cfg.bridgeW,.875,.8)
   item('fisher',3+Math.sin(clock*.4),0,-15,4,.95)
   item('boat',cfg.boatLeft,-.096+.019*Math.sin(clock*2),0,5.77,.917)
   g.fillStyle='#6498ad44'
   for(let j=0;j<150;j++)g.fillRect(W*((Math.sin(j*213)+1)*.5),h+(H-h)*j/150,15+Math.sin(j+clock)*14,1)
   item('branch',-cfg.span*.4,4.55,5.83,cfg.span*.87,.5)
   item('reeds',-cfg.span*.64,0,5,4.3,1)
   if(ring&&clock-ring.t<2){g.strokeStyle='#d7d9bf8c';g.beginPath();g.ellipse(ring.x,ring.y,(clock-ring.t)*62,(clock-ring.t)*18,0,0,7);g.stroke()}
 }
 function save(){const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.96);a.download='听钟.jpg';a.click()}
 return {render,recenter,touch(x,y){hit(y>.54?'water':x>.6?'bell':'crow',x-.5,.78);if(y>.54)ring={x:x*W,y:y*H,t:now}},save,reset(){ring=null},quiet,dispose}
}
