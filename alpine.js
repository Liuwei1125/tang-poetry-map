// Alpine terrain is formed from parameterised crags: weathering acts strongest
// on sloping rock, with a quiet plateau at the top to support the temples.
import * as T from 'three';
import {seeded,layers} from './botany.js';

const {max,min,sin,cos,PI,abs,pow}=Math,tau=2*PI;
function smooth(x,a,b){
    const t=max(0,min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
}
function patch(parent,material){
    const v=[],colors=[],faces=[];
    function vertex(x,y,z,c){
        v.push(x,y,z);colors.push(c.r,c.g,c.b);return v.length/3-1;
    }
    function quad(a,b,c,d){faces.push(a,b,c,a,c,d)}
    function finish(){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.setIndex(faces);geo.computeVertexNormals();
        const m=new T.Mesh(geo,material);m.userData.ground=true;parent.add(m);return m;
    }
    return {vertex,quad,finish};
}
export function silhouettes(env,material) {
    const {scene,palette:P,rand,dry,snow}=env;
    const shade=new T.Color(P[5]),horizon=new T.Color(P[1]),snowcap=new T.Color(snow?0xd8effb:0xe9ebdf);
    const art=patch(scene,material),c=new T.Color();
    for(let layer=0;layer<3;layer++){
        const radius=134-layer*28,phase=rand()*390,count=737,rough=dry?.49:1;
        const octave=a=>1.06+.48*sin(a*7+phase)+.36*sin(a*14+phase*.7)+.26*sin(a*26+phase*.18)+rough*(.151*sin(a*53+phase*.67)+.074*sin(a*107+phase)+.042*cos(a*234+phase));
        let last=[];
        for(let i=0;i<=count;i++){
            const a=tau*(i%count)/count,x=sin(a),z=-cos(a);
            const opening=z<0?.36+.64*smooth(abs(x),.083,.48):1;
            const h=(5+max(.06,octave(a))*radius*(.151-.024*layer)*rough)*opening;
            const side=octave(a-.014)-octave(a+.014);
            let row=[];
            for(let j=0;j<=8;j++){
                const f=j/8,aa=a+.024*(1-f)*sin(a*29+phase);
                const crest=sin(53*aa+phase)+.4*sin(119*aa+phase*.56)+.24*sin(231*aa);
                const r=radius*(.73+.27*f+.046*crest),y=h*f-2;
                c.copy(shade).multiplyScalar(.77+.21*crest+.35*side+.21*f);
                if(snow||(!dry&&layer<2&&h>26)){
                    const high=snow?.66:.79;
                    c.lerp(snowcap,.62*smooth(f+side*.12+crest*.061,high,high+.12));
                }
                c.lerp(horizon,.12+.129*(2-layer)+.42*pow(1-f,1.6));
                row.push(art.vertex(r*x,y,r*z,c));
                if(i&&j)art.quad(last[j-1],last[j],row[j],row[j-1]);
            }
            last=row;
        }
    }
    art.finish();
}
export function peak(env,material,x,z,w,d,h,c,slope,top){
    const {scene,palette:P,dry,night,snow,water}=env;
    const base=new T.Color(c??P[3]),shadow=new T.Color(P[5]),haze=new T.Color(P[1]);
    const summit=c===0xf9ffff,far=Math.hypot(x,z)>37;
    const white=snow||summit||c===0x516376||base.b>.59;
    const rugged=h>3.8&&(slope<1.49||!dry);
    const slopeRock=rugged&&!summit&&c!==0x516376;
    const bluff=top>0&&slopeRock;
    const sides=rugged?(far?53:87):42,steps=rugged?(far?15:26):12;
    // The snow crown shares its position seed with the rock immediately below.
    const rand=seeded(x*29.52+z*15.33+env.seed),phase=rand()*tau;
    const art=patch(scene,material),ink=new T.Color(),sand=new T.Color(dry?0xeba85f:0xe1d5a6);
    const onShore=water&&h<3&&d>=2.5&&w>=3&&!far;
    const green=!white&&!dry&&h>3.3&&w>5;
    const grove=green||onShore?layers(scene):null;
    const capTint=new T.Color(0xe4eefa),brown=new T.Color(dry?0x70462c:night?0x162032:0x34424a);
    function trees(X,Y,Z,scale,shore=false){
        if(shore){
            const hue=night?0x38645c:0x547a42;
            for(let k=0;k<5;k++){
                const a=k*2.4,l=scale*(.21+rand()*.52);
                grove.blade(X,Y-.043,Z,.24*cos(a),l,.25*sin(a),.031,.12,hue,.71+rand()*.6);
            }
            return;
        }
        const hue=night?0x2f5c5b:env.light==='gold'?0x8f7235:env.light==='peach'?0x668341:0x376348;
        const H=(.47+rand())*scale;
        // Angular pine belts occupy the weathered ledges, not the steep faces.
        for(let k=0;k<3;k++){
            const angle=k*2.4,span=H*(.42-.071*k);
            grove.spray(X,Y+H*(.17+.27*k),Z,angle,-.26,span*1.34,span,far?base:hue,.65+.24*k);
        }
    }
    const east=(rand()-.5)*.46,north=(rand()-.5)*.28;
    let prev=[];
    for(let i=0;i<=sides;i++){
        const a=tau*(i%sides)/sides,C=cos(a),S=sin(a);
        const massif=.61*sin(3*a+phase)+.31*cos(7*a-.69*phase)+.166*sin(16*a+phase);
        const jag=.053*sin(4*a+phase)+.045*sin(9*a)+.024*sin(16*a+phase);
        const row=[];
        for(let j=0;j<=steps;j++){
            const f=j/steps,u=1-f,r=max(0,(u-top)/(1-top));
            const flex=a+.051*sin(3*a+phase+f*5.1)+.018*sin(a*9+f*7.1);
            const seam=sin(6.*flex+phase+f*2.9)+.5*cos(13.*flex+f*7.4)+.27*sin(19.*flex-phase+f*5.5);
            const spine=sin(4*flex+f*3.5+phase)*cos(7*flex+phase)+.44*massif;
            const crease=sin(a*29+f*14.1)+.56*sin(a*39+f*31);
            const weather=rugged?pow(max(0,sin(r*PI)),.68):0;
            const edge=(slopeRock?.16:.082)*spine+(slopeRock?.091:.039)*seam+.022*crease;
            let radius=u*(1+jag*(bluff?.91:1))+(edge*.64+.015*cos(f*34+a*4))*weather;
            if(rugged&&top===0)radius+=u*.12*massif;
            if(bluff)radius+=u*.089*massif;
            const offset=slopeRock?weather*(bluff?.49:1):0;
            const X=x+w*(C*radius+east*offset);let Z=z+d*(S*radius+north*offset);
            let k=1-pow(r,slope);
            if(rugged){
                const strata=Math.round(k*6)/6-k;
                k+=weather*((slopeRock?.131:.083)*spine+.027*seam+.013*crease+(bluff?.36:.14)*strata);
            }else k+=.013*sin(6*a+phase+f*3)*sin(20*a+f*3)*sin(PI*r);
            const Y=h*k-.24;
            if(env.kind==='falls'&&slopeRock&&z<0&&!far){
                const waterline=-10.67+6.7*pow(max(0,1-Y/16.04),.315);
                const channel=1-smooth(abs(X+2.3),2.38,4.49);
                Z-=max(0,Z-waterline)*channel;
            }
            const ridge=smooth(spine+.64*seam,-1.5,1.5);
            if(rugged){
                const marks=.66+.4*ridge+.046*crease+.078*cos(f*29+a*2.21)+.08*f;
                ink.copy(base).multiplyScalar(marks);
                if(!white)ink.lerp(brown,.28*(1-ridge)*weather);
                if(green)ink.lerp(sand,.095*smooth(spine+sin(f*32),.41,1.5));
                if(white&&summit)ink.lerp(shadow,.29*(1-ridge));
                if(c===0x516376)ink.lerp(capTint,smooth(f+seam*.071+crease*.053+massif*.096,.48,.73));
                if(far)ink.lerp(haze,.013+.082*pow(1-f,1.8));
                else if(!dry)ink.lerp(haze,.095*pow(1-f,2.1));
            }else{
                ink.copy(base).multiplyScalar(.91+.043*seam+.054*sin(5*a+f*12));
                if(h>2)ink.lerp(shadow,.23*(1-f));
                if(onShore&&!white){
                    ink.lerp(sand,.64*(1-smooth(Y,-.1,.39)));
                    ink.multiplyScalar(.64+.36*smooth(Y,-.1,.24));
                }
            }
            row.push(art.vertex(X,Y,Z,ink));
            if(j&&i)art.quad(prev[j-1],prev[j],row[j],row[j-1]);
            if(green&&Y>.23&&r>.079&&r<.96&&ridge>.55&&rand()<(far?.21:.115)){
                const scale=far?.84:.69;
                const n=1+Math.floor(rand()*3);
                for(let t=0;t<n;t++)trees(X+scale*t*.45*S,Y-t*.036,Z-scale*t*.45*C,scale*(.93+.17*t));
            }
            else if(onShore&&!white&&Y>.01&&Y<.45&&rand()<.64)trees(X,Y,Z,.34+rand()*.84,true);
        }
        prev=row;
    }
    grove?.finish(onShore?'grass':'pine',onShore?'grass':'needles');
    const result=art.finish();
    // The distant snow coverage is now baked into the same surface as the
    // peak, sharing its creases instead of leaving a separate rigid cone.
    if(summit)result.visible=false;
    return result;
}

export function boulder(){
    const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const grain=1+.086*sin(4*x+2.9*z)*cos(6*y-2*x)+.036*cos(9*y+5*z)*sin(x*7-2*z);
        p.setXYZ(i,x*grain+.13*y,min(.8+.07*x-.082*z,y*grain),z*grain-.086*y);
    }
    g.computeVertexNormals();
    return g;
}
