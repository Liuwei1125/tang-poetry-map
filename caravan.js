import * as T from 'three';
import {steed} from './steed.js';
import {createBoat} from './voyage.js';
import {person} from './cast.js';

const {sin,cos,PI}=Math;

// Pin the first row to the shoulders. Both costumes carry the same gilt-edged cloak.
function cloak(parent,y) {
    const n=24,m=16,geometry=new T.PlaneGeometry(1,1,n,m);
    const pos=geometry.attributes.position.setUsage(T.DynamicDrawUsage);
    const colors=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const border=Math.min(n-i,j,m-j);
        const c=new T.Color(border===0?0xffcd68:border===1?0x96221c:0xd9321b);
        colors.push(...c.multiplyScalar(.93+.17*cos(1.63*j+.17*i)).toArray());
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.boundingSphere=new T.Sphere(new T.Vector3(-.65,-.31,0),1.25);
    const cape=new T.Mesh(geometry,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true}));
    cape.name='绯色披风';cape.position.y=y;parent.add(cape);
    return (t,speed)=>{
        for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
            const f=i/n,q=2*j/m-1;
            const ripple=sin(9*f+q*2.1-t*5);
            const edge=q*q*(.134+.065*f);
            const fold=.035*sin(12*q+4*f+t*2.1);
            const x=.014-.117*Math.min(1,f*5)-f*(.83+.43*speed)+.072*q*q;
            const z=q*(.237+.104*f)+.105*f*f*sin(f*6-4*t);
            pos.setXYZ(i+j*(n+1),x,-edge+fold+f*(-.55+.357*speed+.129*ripple),z);
        }
        pos.needsUpdate=true;geometry.computeVertexNormals();
    };
}

// The same feathered mask works for contact shadows, the water under the hull and lantern light.
function softMask(){
    const n=64,data=new Uint8Array(n*n*4).fill(255);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const r=((i+.5)/32-1)**2+((j+.5)/32-1)**2;
        data[(j*n+i)*4+3]=Math.round(Math.max(0,1-r)**2*255);
    }
    const map=new T.DataTexture(data,n,n);
    map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return map;
}
function shadow(parent,map,w,d,color,opacity){
    const shade=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,color,opacity,transparent:true,depthWrite:false}));
    shade.rotation.x=-PI/2;shade.renderOrder=-1;parent.add(shade);
}

function horseRide(root,map){
    const mount=steed('poet');
    mount.scale.setScalar(1.62);root.add(mount);
    const flutter=cloak(mount.getObjectByName('马上诗人'),.656);
    shadow(root,map,6.1,2.3,0x392219,.7);

    // A short spray of ochre grains on each hind hoof strike, evaluated from the gait clock.
    const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
        new T.MeshBasicMaterial({color:0xffd695,transparent:true,depthWrite:false}),32);
    dust.instanceMatrix.setUsage(T.DynamicDrawUsage);
    dust.boundingSphere=new T.Sphere(new T.Vector3(-2,0,0),2.5);
    const matrix=new T.Matrix4();root.add(dust);
    return (t,speed,dark)=>{
        mount.userData.tick(t,speed>.04?'move':'idle');
        flutter(t,speed);
        dust.visible=speed>.04;
        dust.material.opacity=speed*(.54-.2*dark);
        if(!dust.visible)return;
        for(let i=0;i<dust.count;i++){
            const side=i%2?1:-1;
            const f=(t*8.833/(2*PI)+.5*(i%2)+i*.013)%1;
            const r=(.082+.049*cos(22*i))*(1-f);
            const x=-1.16-(1.98+.55*sin(i*3.2))*f;
            const y=.04+(.31+.255*sin(i*5))*sin(PI*f);
            const z=side*(.35+f*(.34+.29*cos(i*4)));
            dust.setMatrixAt(i,matrix.makeScale(r*1.6,r,r).setPosition(x,y,z));
        }
        dust.instanceMatrix.needsUpdate=true;
    };
}

function turned(profile){
    const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16);
    const colors=[];
    for(let i=0;i<shape.attributes.position.count;i++){
        const c=new T.Color(profile[i%profile.length][2]);
        colors.push(...c.multiplyScalar(.91+.09*cos(2*PI*Math.floor(i/profile.length)/16)).toArray());
    }
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true}));
}
function lantern(deck,map){
    const support=new T.CatmullRomCurve3([[0,0,0],[0,16,0],[-.6,17,0],[-5,17,0]].map(p=>new T.Vector3(...p)));
    const mast=new T.Mesh(new T.TubeGeometry(support,24,.2,6),new T.MeshPhongMaterial({color:0x8c4b26}));
    mast.position.set(-7,2,2);deck.add(mast);
    const light=new T.Group();light.position.set(-4.4,17,0);mast.add(light);
    const wood=0x872c15,gold=0xffcb64,red=0xff4419;
    light.add(turned([[0,-6.7,wood],[.25,-6.6,red],[.12,-5,wood],[.61,-4.88,gold],[.61,-4.53,gold],
        [1.22,-4.21,red],[1.38,-3.85,wood],[1.46,-3.72,red],[1.5,-3,0xff8d28],[1.46,-2.28,red],
        [1.38,-2.15,wood],[1.22,-1.79,red],[.61,-1.47,gold],[.61,-1.12,gold],[.1,-1,wood],[.1,0,wood],[0,0,wood]]));
    const glow=new T.Sprite(new T.SpriteMaterial({map,color:0xffab41,blending:T.AdditiveBlending,depthWrite:false}));
    glow.position.y=-3;glow.scale.setScalar(10);light.add(glow);
    return (t,dark)=>{
        light.rotation.z=-.13+.071*sin(t*3.21);
        glow.material.opacity=.08+dark*(.77+.05*sin(7*t));
    };
}

// Tapered white wakes from the prow split into travelling foam crests on both sides.
function wake(root){
    const n=40,geometry=new T.BufferGeometry(),index=[],colors=[];
    for(let k=0;k<4;k++)for(let i=0;i<=n;i++){
        const a=.86*sin(PI*i/n)**.5;
        colors.push(.57,.88,.81,a,1,.98,.83,a);
        const p=(k*(n+1)+i)*2;
        if(i<n)index.push(p,p+1,p+2,p+1,p+2,p+3);
    }
    const pos=new T.BufferAttribute(new Float32Array(24*(n+1)),3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',pos);geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geometry.setIndex(index);geometry.boundingSphere=new T.Sphere(new T.Vector3(),6);
    const foam=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false}));
    root.add(foam);
    return (t,speed)=>{
        foam.material.opacity=.3+.7*speed;
        for(let k=0;k<4;k++)for(let i=0;i<=n;i++){
            const f=i/n,p=(k*(n+1)+i)*2,s=k%2?1:-1;
            const crest=.56+.44*cos(37*f-7*t+k);
            const x=3.83-f*(6.8+2.4*speed);
            const z=s*(.09+Math.sqrt(f)*(1.61+.42*speed)+(k>1?.35:0)+.059*crest);
            const w=(k>1?.084:.194)*crest;
            pos.setXYZ(p,x,.025,z);pos.setXYZ(p+1,x,.025,z+s*w);
        }
        pos.needsUpdate=true;
    };
}
function riverRide(root,map){
    const boat=createBoat('skiff',1),deck=boat.children[0];
    boat.scale.set(.149,.19,.188);root.add(boat);
    // Foreground is rendered after a depth clear. Mask the keel and the submerged paddle.
    const surface=new T.Mesh(new T.PlaneGeometry(12,6),new T.MeshBasicMaterial({colorWrite:false}));
    surface.rotation.x=-PI/2;surface.position.y=-.035;surface.renderOrder=-2;root.add(surface);
    const poet=person('scholar');
    poet.position.set(14.8,1.87,0);poet.scale.set(9.7,7.61,7.7);deck.add(poet);
    const paper=0xffdda0,wood=0x582815,gold=0xcc8537;
    const scroll=turned([[0,-.233,wood],[.019,-.233,wood],[.019,-.19,gold],[.044,-.19,gold],
        [.044,-.17,paper],[.044,.17,paper],[.044,.19,gold],[.019,.19,gold],[.019,.233,wood],[0,.233,wood]]);
    scroll.position.set(.367,1.24,.02);scroll.rotation.z=-.32;poet.add(scroll);
    const flutter=cloak(poet,1.49),shine=lantern(deck,map),waves=wake(root);
    shadow(root,map,11.2,4.8,0x106869,.85);
    return (t,speed,dark)=>{
        boat.userData.tick(t);poet.userData.tick(t);scroll.position.y=1.24+.019*sin(t*1.87);
        flutter(t,speed);shine(t,dark);waves(t,speed);
    };
}

// +X is forward. The parent supplies the map transform and the pausable clock in seconds.
export function createCaravan(){
    const root=new T.Group(),horse=new T.Group(),boat=new T.Group(),map=softMask();
    root.name='诗人行旅';horse.name='策马';boat.name='泛舟';root.add(horse,boat);
    const ride=horseRide(horse,map),sail=riverRide(boat,map);
    root.userData.tick=(mode,t,speed=1,dark=0)=>{
        boat.visible=mode==='boat';horse.visible=!boat.visible;
        (boat.visible?sail:ride)(t,speed,dark);
    };
    root.userData.tick('horse',0,0);
    return root;
}
