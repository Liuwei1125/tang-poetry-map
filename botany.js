// Shared mesh builders for curved plants. Each branch and cluster is laid out in
// object space. A mesh is batched per material, so detailed crowns also reflect.
import * as T from 'three';
import {windTime} from './architecture.js';
const {sin,cos}=Math,tau=2*Math.PI;
const pt=(...v)=>new T.Vector3(...v);
function perennial(asset){asset.userData.botanicAsset=true;return asset}

export function seeded(v){
    let seed=(Math.floor(v*100000)^0x83ab0937)>>>0;
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
const color=new T.Color();
export function layers(parent) {
    const p=[],c=[],uv=[],ids=[];
    function vert(x,y,z,dye,shadow=1,u=0,v=0){
        const id=p.length/3;
        p.push(x,y,z);color.set(dye).multiplyScalar(shadow);
        c.push(color.r,color.g,color.b);uv.push(u,v);
        return id;
    }
    function quad(a,b,c,d){ids.push(a,b,c,a,c,d)}
    // Rings are shared by neighbouring faces to preserve the rounded silhouette.
    function limb(points,ink,count=6) {
        let left;
        for(let j=0;j<points.length;j++){
            const [x,y,z,r]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
            const axis=pt(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
            if(!left)left=Math.abs(axis.z)>.95?pt(1,0,0):pt(0,0,1);
            left.addScaledVector(axis,-axis.dot(left)).normalize();
            const side=pt().crossVectors(axis,left);
            const at=p.length/3;
            for(let k=0;k<count;k++){
                const angle=k*tau/count,v=cos(angle),w=sin(angle);
                vert(x+r*(left.x*v+side.x*w),y+r*(left.y*v+side.y*w),z+r*(left.z*v+side.z*w),ink,.62+.12*sin(k*2.7)+.24*(j/points.length));
                if(j){const i=at+k,n=at+(k+1)%count;quad(i-count,n-count,n,i)}
            }
        }
    }
    // A leaf is a narrow curved ribbon with a tapered point.
    function blade(x,y,z,dx,dy,dz,width,lift,ink,s=1){
        const inv=width/Math.max(1e-5,Math.hypot(dx,dz)),wx=dz*inv,wz=-dx*inv;
        const i=vert(x,y,z,ink,.62*s);
        vert(x+dx*.46+wx,y+dy*.46+lift,z+dz*.46+wz,ink,s);
        vert(x+dx,y+dy,z+dz,ink,s*1.18);
        vert(x+dx*.46-wx,y+dy*.46+lift*.85,z+dz*.46-wz,ink,.84*s);
        quad(i,i+1,i+2,i+3);
    }
    // Orient the leaf clusters in several directions along each growing tip.
    function spray(x,y,z,a,tilt,width,height,ink,lum) {
        const rx=cos(a)*width,rz=sin(a)*width;
        const hx=-sin(a)*sin(tilt)*height,hz=cos(a)*sin(tilt)*height,hy=cos(tilt)*height;
        const l=vert(x-rx-hx,y-hy,z-rz-hz,ink,lum*.56,0,0);
        vert(x+rx-hx,y-hy,z+rz-hz,ink,lum*.65,1,0);
        vert(x+rx+hx,y+hy,z+rz+hz,ink,lum*1.31,1,1);
        vert(x-rx+hx,y+hy,z-rz+hz,ink,lum*1.15,0,1);
        quad(l,l+1,l+2,l+3);
    }
    function finish(type='',key='wood'){
        if(!ids.length)return;
        const geo=new T.BufferGeometry();
        for(const [name,data,dim] of [['position',p,3],['color',c,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,dim));
        geo.setIndex(ids);
        geo.computeVertexNormals();
        const art=new T.Mesh(geo,plantMaterial(key));parent.add(art);
        if(type)Object.assign(art.userData,{foliage:true,species:type});
        return art;
    }
    return {vert,quad,limb,blade,spray,finish,tri:(a,b,c)=>ids.push(a,b,c)};
}
const materials=new Map();
function plantMaterial(key) {
    if(materials.has(key))return materials.get(key);
    const mask=['needles','flowers','broad'].includes(key);
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    if(mask){
        mat.map=perennial(wreath(key));
        mat.alphaTest=.43;mat.alphaToCoverage=true;
    }
    if(key==='wood'){
        mat.onBeforeCompile=s=>{
            s.vertexShader='varying vec3 trunk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n trunk=position;');
            s.fragmentShader='varying vec3 trunk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
                #include <color_fragment>
                float grain=sin(trunk.x*569.+trunk.z*398.+2.*sin(21.*trunk.y+trunk.z*102.));
                diffuseColor.rgb*=.97+.07*grain+.13*cos(trunk.x*224.+trunk.z*300.+sin(42.*trunk.y));
            `);
        };
    }else if(key!=='petal'){
        mat.onBeforeCompile=s=>{
            s.uniforms.botanicTime=windTime;
            s.vertexShader='uniform float botanicTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
                #include <begin_vertex>
                vec3 w=(modelMatrix*vec4(position,1.)).xyz;
                float rustle=sin(w.x*.88+w.z*.59+botanicTime*1.73)*.72+sin(w.y*2.71+w.x*.73+botanicTime*2.45)*.28;
                transformed.x+=rustle*${key==='grass'?'max(0.,position.y)*.118':key==='tress'?'.017':'.006'}; 
                transformed.z+=rustle*${key==='grass'?'max(0.,position.y)*.036':'.002'};
            `);
            if(mask)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
                #include <normal_fragment_begin>
                normal=normalize((viewMatrix*vec4(.0,1.,.0,0.)).xyz+normal*.27);
            `);
        };
    }
    mat.customProgramCacheKey=()=> 'botany-'+key;
    materials.set(key,perennial(mat));
    return mat;
}
// Draw a small sprig alpha mask once. Real geometry defines the position, size
// and lighting of every spray, including during camera turns and water reflection.
function wreath(key){
    const pine=key==='needles',bloom=key==='flowers';
    const rand=seeded(1.532),c=document.createElement('canvas');
    c.width=c.height=256;
    const g=c.getContext('2d');g.translate(128,138);
    for(let n=0;n<27;n++){
        const a=n*2.399+rand()*.37,r=16+Math.sqrt(rand())*85;
        const x=cos(a)*r,y=sin(a)*r*.86-11;
        g.lineWidth=1.1;g.strokeStyle='#8a8983';g.beginPath();g.moveTo(0,22);g.quadraticCurveTo(x*.41,y*.42+19,x,y);g.stroke();
        for(let j=0;j<(pine?48:bloom?13:16);j++){
            let f=.27+.81*rand(),b=a+(rand()-.5)*3.05;
            const length=(pine?23:bloom?8:18)*(.56+rand()*.72),w=(pine?1.9:bloom?6.6:5.5)*(.62+rand()*.62);
            const px=x*f,py=y*f+16*(1-f);
            const lum=Math.floor(152+rand()*90+f*10);
            g.fillStyle='rgb('+lum+','+lum+','+lum+')';
            g.save();g.translate(px,py);g.rotate(b);
            g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.56*length,-w*1.55,length,0);g.quadraticCurveTo(.55*length,1.54*w,0,0);g.fill();
            if(bloom&&j%2){
                g.beginPath();g.arc(length,.32*w,.76*w,0,tau);g.arc(length+.6*w,-.5*w,.85*w,0,tau);g.fill();
            }
            g.restore();
        }
    }
    return new T.CanvasTexture(c);
}
