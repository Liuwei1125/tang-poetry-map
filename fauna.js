// Tang atlas wildlife. Local +X is the direction of travel. Joints animate independent
// copies while all animals of a species share their static colours and geometry.
import * as T from 'three';

const {PI, sin, cos} = Math;
const clay = new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x17171b,shininess:31});
const veil = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.66});
const prototypes = new Map(), colors = new Map();
const ink=0x18212c, ivory=0xfff5dd, white=0xfffcee, coral=0xe44817, amber=0xffa025;
const sides = [-1,1];
function socket(parent,x=0,y=0,z=0){
    const joint=new T.Group();
    parent.add(joint);
    joint.position.set(x,y,z);
    return joint;
}
function geometry(build) {
    const pos=[], rgb=[], ids=[];
    function point(p,color){
        let c=colors.get(color);
        if(!c){c=new T.Color(color); colors.set(color,c)}
        pos.push(...p);rgb.push(c.r,c.g,c.b);
        return pos.length/3-1;
    }
    // Ring axes follow a sweep through the sagittal plane (or the wing plane).
    function sweep(color,path,n=9,wing=false){
        const up=new T.Vector3(0,wing?1:0,wing?0:1);
        const start=pos.length/3;
        for(let i=0;i<path.length;i++){
            const p=path[i], next=path[Math.min(path.length-1,i+1)],prev=path[Math.max(0,i-1)];
            const tangent=new T.Vector3(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
            const a=new T.Vector3().crossVectors(tangent,up);
            if(a.lengthSq()<1e-7)a.set(1,0,0);else a.normalize();
            const b=new T.Vector3().crossVectors(tangent,a);
            for(let j=0;j<n;j++){
                const r=j*2*PI/n, u=(p[3]||.0002)*cos(r),v=(p[4]??p[3]??.0002)*sin(r);
                point([p[0]+a.x*u+b.x*v,p[1]+a.y*u+b.y*v,p[2]+a.z*u+b.z*v],p[5]??color);
                const l=start+i*n+j,k=start+i*n+(j+1)%n;
                if(i>0)ids.push(l-n,k-n,k,l-n,k,l);
            }
        }
        const last=pos.length/3-n;
        for(let i=1;i<n-1;i++)ids.push(start,start+i+1,start+i,last,last+i,last+i+1);
    }
    function orb(c,x,y,z,rx,ry=rx,rz=rx,n=9){
        const path=[];
        for(let i=0,m=Math.max(4,Math.ceil(n*.63));i<=m;i++){
            const t=i/m*PI;
            path.push([x-rx*cos(t),y,z,ry*Math.max(.001,sin(t)),rz*Math.max(.001,sin(t))]);
        }
        sweep(c,path,n);
    }
    function fan(c,p,...rim){
        const k=point(p,c);
        rim.forEach((r,i)=>{point(r,c);if(i)ids.push(k,k+i,k+i+1)});
    }
    function eye(x,y,z,r,hue=0x753d1c){
        for(const s of sides){
            orb(hue,x,y,z*s,r*1.19,r*1.22,r*.56,12);
            orb(ink,x+r*.05,y,z*s+r*s*.36,r*.88,r*.96,r*.46,12);
            orb(white,x+r*.29,y+r*.36,z*s+r*s*.76,r*.28,r*.28,r*.15,6);
        }
    }
    build({sweep,orb,fan,eye});
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(ids);g.computeVertexNormals();
    return g;
}
function part(parent,key,build,glass=false){
    if(!prototypes.has(key))prototypes.set(key,geometry(build));
    const m=new T.Mesh(prototypes.get(key),glass?veil:clay);
    parent.add(m);return m;
}

// Hermite interpolation of the body centreline and its two radii. Clamp the
// end radii so the log profile at the bill and tail never turns inside out.
function finer(path){
    const out=[];
    for(let i=0;i<path.length-1;i++){
        const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(i+2,path.length-1)];
        out.push(b);
        const p=b.slice(0,5).map((x,k)=>{
            const q=(b[k]+c[k])*.5625-(a[k]+d[k])*.0625;
            return k>2?Math.max(q,.001):q;
        });
        p[5]=b[5]??c[5];out.push(p);
    }
    out.push(path[path.length-1]);return out;
}
function swimmers(root,type){
    const duck=type==='duck', hull=socket(root);
    part(hull,type+'-body',({sweep,orb})=>{
        sweep(duck?0xaeb8a5:0xfffcf0,finer([
            [-.45,.195,0,.003,.007],[-.372,.157,0,.044,.082],
            [-.261,.114,0,.118,.144],[-.126,.096,0,.17,.192],
            [.015,.093,0,.185,.21],[.133,.107,0,.179,.181,duck?0x87432a:white],
            [.21,.119,0,.146,.125,duck?0x94462d:white],[.255,.137,0,.088,.075,duck?0x94462d:white],
            [.269,.14,0,.005,.005,duck?0x984129:white]]),26);
        for(const s of sides){
            sweep(duck?0x6e6655:0xe5e1d8,finer([[-.395,.185,.045*s,.003,.004],[-.28,.163,.102*s,.05,.036],[-.224,.158,.129*s,.079,.051],[-.105,.153,.163*s,.107,.062],[-.026,.15,.171*s,.105,.059],[.072,.153,.159*s,.085,.056],[.118,.162,.146*s,.036,.03],[.127,.164,.143*s,.006,.006]]),17);
            // Three ranks of overlapping primaries, secondaries and coverts. Each
            // feather is deepest along its shaft, tapering to a fine trailing tip.
            for(let i=0;i<7;i++){
                const u=i/6,y=.218-u*.116;
                const color=duck?[0x4e443b,0x363433,0x203a60,0x284780,0xe8dfc9,0x675648,0x554939][i]:[0xf3f0ec,0xe8e5dd,0xedece8,0xe3e0da,0xeae7e1,0xdbd7cc,0xd9d5ca][i];
                const rootZ=.221-.043*(2*u-1)**2;
                sweep(color,[
                    [-.419+.127*u,y+.021,.079*s,.002,.002],[-.346+.095*u,y+.011,.126*s,.014,.012],
                    [-.248+.056*u,y+.009,.172*s,.019,.015],[-.166+.011*u,y,rootZ*s,.018,.014],[-.098,y-.012,rootZ*s,.008,.007]],8);
            }
            for(let row=0;row<3;row++)for(let j=0;j<7;j++){
                const u=j/6,dx=(row-1)*.061,y=.223-.14*u-.008*row;
                const za=.231-.041*(2*u-1)**2-.007*row;
                const x=-.136+dx+.017*sin(PI*u);
                const color=(duck?[0x8d806e,0x7b6959,0x766452,0x715f51]:[0xe7e3dd,0xf2efe8,0xf5f3ee,0xe4e2de])[(j+row)%4];
                sweep(color,[[x-.041,y+.007,(za-.02)*s,.002,.003],[x-.011,y+.004,za*s,.016,.011],
                    [x+.033,y, (za+.013)*s,.021,.012],[x+.073,y+.002,(za+.017)*s,.019,.009],
                    [x+.123,y+.003,(za+.006)*s,.004,.006]],8);
            }
            if(!duck){
                for(let i=0;i<4;i++){
                    const z=(.025+i*.018)*s;
                    sweep(i%2?0xeae7de:0xf2eee3,[[-.447+.013*i,.223-.006*i,z*.6,.003,.003],[-.329,.196,z,.016,.014],[-.194,.194,z*1.24,.033,.019]],7);
                }
                orb(0xf5f3ed,.067,.157,.168*s,.064,.071,.044,16);
            }
            if (duck) sweep(ink,[[-.298,.19,.06*s,.026],[-.401,.233,.058*s,.019],[-.43,.26,.042*s,.014],[-.397,.279,.053*s,.001]],6);
        }
        if(duck)orb(0x8f432f,.146,.159,0,.12,.124,.131,16);
    });
    const neck=socket(hull,.139,.185,0);
    part(neck,type+'-neck',({sweep})=>{
        const p=duck?[
            [-.011,0,0,.105,.114],[.014,.071,0,.097,.096],[.048,.131,0,.08,.079,0x884427],
            [.061,.149,0,.075,.076,ivory],[.066,.165,0,.077,.075,ivory],[.073,.181,0,.081,.077,0x075740],[.092,.234,0,.074,.083,0x136745]
        ]:[
            [-.008,.002,0,.105,.122],[.031,.068,0,.095,.096],[.046,.135,0,.078,.075],
            [.033,.198,0,.067,.068],[.021,.254,0,.059,.06],[.024,.319,0,.056,.058],
            [.042,.37,0,.057,.056],[.076,.415,0,.062,.059],[.115,.433,0,.06,.06]];
        sweep(duck?0x853d25:white,finer(p),21);
    });
    const head=socket(neck,duck?.113:.122,duck?.237:.441);
    part(head,type+'-head',({orb,sweep,eye})=>{
        orb(duck?0x0b6650:white,0,0,0,.117,.105,.096,26);
        sweep(duck?0xf8b733:0xf25b1c,finer([[.054,.001,0,.049,.067],[.098,-.004,0,.039,.061],[.166,-.014,0,.021,.052],[.211,-.022,0,.013,.04],[.223,-.025,0,.006,.022],[.226,-.026,0,.002,.005]]),16);
        for(const s of sides){
            sweep(duck?0xa8561c:0x9c351e,[[.099,-.037,.047*s,.0015],[.166,-.033,.039*s,.0026],[.209,-.032,.026*s,.0008]],6);
        }
        if(!duck)orb(0xf26b21,.088,.04,0,.037,.039,.036,15);
        for(const s of sides)orb(0x793712,.138,.004,.05*s,.013,.004,.004,8);
        eye(.025,.016,.093,.015,duck?amber:0x924b28);
    });
    const jaw=socket(head,.079,-.039,0);
    part(jaw,type+'-jaw',({sweep})=>{
        sweep(duck?0xf2901c:0xbd3314,[[0,0,0,.016,.052],[.071,-.001,0,.016,.049],[.127,.002,0,.007,.032],[.138,.004,0,.002,.013]],13);
    });
    const feet=sides.map(s=>{
        const foot=socket(hull,-.044,-.022,.115*s);
        part(foot,'paddle',({sweep,fan})=>{
            sweep(coral,[[0,.055,0,.018],[-.025,-.061,0,.017],[-.014,-.104,0,.022]],6);
            const a=[-.014,-.105,0],b=[.058,-.138,-.062],c=[.084,-.143,0],d=[.058,-.138,.062];
            fan(0xe34b15,a,b,[.067,-.137,-.032],c,[.067,-.137,.032],d);
            for(const pt of [b,c,d])sweep(coral,[[...a,.008],[...pt,.005]],5);
        });
        return foot;
    });
    root.userData.tick=t=>{
        hull.position.y=.011*sin(2.9*t);
        hull.rotation.z=.021*sin(2.7*t);hull.rotation.x=.035*cos(3.35*t);
        const call=.5+.5*cos(1.78*t),pulse=Math.max(0,sin(10.68*t))*call;
        neck.rotation.z=(duck?.03:-.16)+call*(duck?.19:.39)+pulse*.04;
        neck.rotation.y=.21*sin(t*1.56);
        head.rotation.z=duck?-.07+call*.16:.035+.68*call;
        jaw.rotation.z=-(.035+.4*pulse);
        feet.forEach((f,i)=>{f.rotation.z=-.25+1.22*sin(t*4.62+i*PI);f.rotation.y=.61*cos(t*4.62+i*PI);f.rotation.x=(i?-.33:.33)*cos(t*4.62)});
    };
}

function bird(root,type){
    const crow=type==='crow',oriole=type==='oriole',long=type==='wildgoose',swallow=type==='swallow';
    const light=crow?0x273047:oriole?0xffbd0a:long?0x968772:0xe7dfcc;
    const dark=oriole?0x222123:long?0x625448:0x17293f;
    const trunk=socket(root);
    part(trunk,type+'-body',({orb,sweep})=>{
        const b=long?.215:.193;
        sweep(light,[[-.31,.013,0,.01],[-.211,.006,0,.065,.056],[-.117,-.011,0,.099,.082],[.012,-.01,0,.119,.105],[.12,.002,0,.105,.086],[b,.016,0,.044,.046]],12);
        if(!oriole)orb(dark,-.037,.047,0,.232,.066,.092,10);
        if(long){
            sweep(0x856c51,[[.087,.016,0,.093],[.182,.032,0,.067],[.269,.041,0,.047],[.365,.062,0,.041],[.426,.083,0,.052]],10);
            for(const s of sides)sweep(0xefe5d1,[[-.23,.01,.051*s,.009],[-.13,-.011,.066*s,.045,.026],[-.026,-.018,.082*s,.03,.024]],7);
        }
        if(swallow)orb(0xa43c23,.173,-.029,0,.066,.047,.062);
        if(!oriole)for(const s of sides)sweep(0x553424,[[-.086,-.058,.048*s,.014],[-.177,-.069,.049*s,.009],[-.261,-.036,.047*s,.005]],5);
    });
    const head=socket(trunk,long?.429:.198,long?.089:.043,0);
    part(head,type+'-head',({orb,sweep,eye})=>{
        const r=long?.061:oriole?.105:.084;
        orb(oriole?light:long?0x796245:dark,0,0,0,r*1.11,r,r,12);
        if(oriole)for(const s of sides)sweep(ink,[[-.103,.043,.012*s,.018],[-.061,.024,.075*s,.021],[.017,.018,.099*s,.023,.011],[.085,.001,.06*s,.008]],8);
        if(swallow)orb(0xbe512f,.065,.034,0,.022,.021,.038);
        const l=swallow?.138:long?.162:.22;
        sweep(oriole?0xdb632c:long?0xe8932d:ink,[[r*.72,-.007,0,.032,.039],[l*.69,-.009,0,.021,.023],[l,-.019,0,.003]],7);
        eye(r*.29,r*.11,r*.96,r*.153,oriole?0xd48739:amber);
    });
    const tail=socket(trunk,-.19,.009,0);
    part(tail,type+'-tail',({sweep})=>{
        for(let i=-2;i<=2;i++){
            const len=swallow?.169+.114*Math.abs(i):long?.226:.332;
            const z=i*(swallow?.077:.04);
            sweep(oriole&&Math.abs(i)===2?light:dark,[[0,0,0,.029,.021],[-len*.62,.008,z*.48,.035,.013],[-len,.028,z,swallow?.001:.009,.005]],6,true);
        }
    });
    const wings=sides.map(s=>{
        const arm=socket(trunk,.004,.029,s*.07);
        const length=long?.93:swallow?.64:.572;
        part(arm,type+'-wing'+s,({sweep,fan})=>{
            const back=swallow?-.375:-.16;
            fan(dark,[.141,0,0],[-.2,0,0],[-.2,.023,s*length*.42],[back,.02,s*length],[.077,.029,s*length*.57]);
            for(let i=0;i<8;i++){
                const u=i/7, z=(1-u*.61)*length*s, x=back-u*(swallow?-.111:.161)+.071*sin(u*PI);
                const col=(oriole&&i===4)?0xebae15:(i%2===0?dark:long?0x443e37:0x29313b);
                sweep(col,[[.088-.222*u,.018,0,.04,.012],[.065-.245*u,.042,s*length*.32,.068,.022],[(x+.071)*.82,.032,z*.83,.052,.012],[x,.015,z,.004,.003]],6,true);
            }
            sweep(oriole?0xffc623:long?0xac9a81:0x1e394c,[[0,0,0,.08,.032],[.022,.045,s*length*.24,.115,.038],[.041,.043,s*length*.47,.074,.023],[-.009,.029,s*length*.65,.003,.003]],8,true);
        });
        return arm;
    });
    let folded;
    if(oriole||crow){
        folded=socket(trunk);
        part(folded,type+'-perched',({sweep})=>{
            for(const s of sides){
                sweep(dark,[[.094,.037,s*.067,.014],[.004,.033,s*.088,.059,.031],[-.105,.018,s*.075,.05,.039],[-.281,0,s*.041,.002]],10);
                sweep(crow?0x394458:0xf1a802,[[-.065,.065,.093*s,.007],[-.144,.027,.104*s,.009],[-.157,-.007,.084*s,.003]],6);
                sweep(0x684027,[[.028,-.083,.04*s,.012],[-.011,-.146,.048*s,.009],[.017,-.213,.052*s,.008],[.068,-.225,.056*s,.005]],6);
            }
        });
    }
    const rate=long?4.21:oriole?10:13;
    root.userData.tick=t=>{
        const rest=(oriole||crow)&&!!root.userData.perched;
        const flap=sin(t*rate)*(.83+.17*cos(t*1.18));
        head.rotation.y=.23*sin(1.8*t);head.rotation.z=rest?.15+.29*sin(3.21*t):.044*sin(t*2);
        tail.rotation.y=sin(2*t)*.09;tail.rotation.z=rest?.26+.087*cos(t*5):.063*cos(rate*t+.4);
        trunk.rotation.z=rest?.125+.035*sin(4.22*t):.032*flap;
        trunk.position.y=rest?.219:-.019*flap;
        if(folded)folded.visible=rest;
        wings.forEach((joint,i)=>{
            joint.visible=!rest;
            joint.rotation.x=-sides[i]*(.13+(long?.64:.94)*flap);
            joint.rotation.y=sides[i]*(.045+.089*cos(rate*t));
        });
    };
}

function carp(root){
    part(root,'carp',({sweep,eye,orb})=>{
        sweep(0xf25621,[[-.167,0,0,.066,.054],[-.07,0,0,.105,.082],[.085,.014,0,.141,.116],[.199,.017,0,.125,.108],[.291,.009,0,.086,.085],[.345,-.014,0,.028,.039]],12);
        orb(0xf9b132,.104,-.053,0,.182,.078,.097,10);
        sweep(0xc43415,[[-.122,.06,0,.01],[-.023,.107,0,.046,.01],[.054,.166,0,.038,.014],[.103,.145,0,.01]],7);
        for(const s of sides){
            sweep(0xf2912b,[[.13,.104,.071*s,.018],[.077,.122,.074*s,.019],[-.08,.069,.065*s,.009]],6);
            sweep(0xd24122,[[.03,-.048,.07*s,.024],[-.079,-.083,.151*s,.039,.014],[-.173,-.094,.21*s,.006]],7,true);
        }
        eye(.256,.042,.091,.027,0xffcf51);
    });
    const tail=socket(root,-.14,0);
    part(tail,'carp-tail',({sweep})=>{
        sweep(0xf16c21,[[.024,0,0,.084,.061],[-.071,0,0,.059,.048],[-.178,0,0,.036,.035]],10);
        for(const s of sides)sweep(0xe54018,[[-.152,0,0,.029,.021],[-.254,s*.045,0,.06,.019],[-.357,s*.096,0,.04,.011],[-.436,s*.169,0,.002]],7);
    });
    root.userData.tick=t=>{tail.rotation.y=.68*sin(t*6.7);tail.rotation.z=.1*cos(t*3.35)};
}

function insect(root,type){
    const bee=type==='bee',cicada=type==='cicada', butterfly=type==='butterfly';
    const body=bee?0x48311f:0x292425;
    part(root,type+'-shell',({sweep,orb,eye})=>{
        if(bee){
            sweep(0xffba1a,[[-.5,0,0,.004],[-.445,0,0,.081],[-.382,0,0,.115,.11,body],[-.332,0,0,.13,.125,body],[-.299,0,0,.14],[-.209,0,0,.147],[-.184,0,0,.144,.146,body],[-.138,0,0,.141,.132,body],[-.089,0,0,.111],[.034,0,0,.055]],12);
        }else sweep(body,[[-.46,0,0,.009],[-.256,0,0,cicada?.12:.05],[.032,0,0,cicada?.155:.052]],10);
        orb(cicada?0x574135:body,.118,.024,0,.18,butterfly?.072:.15,butterfly?.07:.16,11);
        orb(body,.319,.036,0,.128,butterfly?.075:.121,butterfly?.075:.125);
        eye(.354,.051,butterfly?.06:.101,butterfly?.041:.074,cicada?0xcf601e:0x735738);
        for(const s of sides){
            sweep(body,[[.35,.098,.036*s,.012],[.449,.162,.103*s,.01],[.532,.206,.183*s,.004]],6);
            if(butterfly)orb(body,.525,.202,.18*s,.019);
            for(let i=0;i<3;i++){
                const x=.078+.064*i;
                sweep(body,[[x,-.034,.037*s,.014],[x-.12,-.161,.093*s,.018],[x-.101,-.262,.137*s,.004]],5);
            }
        }
    });
    const wings=sides.map(s=>{
        const wing=socket(root,.129,.078,s*.036);
        part(wing,type+'-film'+s,({sweep,orb})=>{
            if(butterfly){
                for(const i of [-1,1]){
                    const x=i>0?.298:-.445,z=i>0?.704:.571;
                    sweep(0x312827,[[-.047,0,0,.051,.01],[x*.34,.017,z*.39*s,.214,.022],[x*.85,.026,z*.85*s,.177,.017],[x,.029,z*s,.011,.006]],9,true);
                    sweep(0xff8a25,[[-.027,.004,.041*s,.04,.016],[x*.29,.021,z*.36*s,.176,.026],[x*.72,.023,z*.739*s,.123,.026],[x*.92,.032,z*.907*s,.008,.008]],9,true);
                    for(let j=0;j<3;j++)orb(0xffebb6,x*.88+(j-1)*.061,.049,z*(.926-.04*j)*s,.026,.011,.023,6);
                }
            }else{
                for(const i of [0,1]){
                    const x=cicada?-.76+i*.13:-.307-i*.13,z=cicada?.24-.12*i:.54-.16*i;
                    sweep(cicada?0xb0ba9b:0xc8ebe4,[[0,0,0,.023,.008],[x*.48,.038,z*.43*s,.105,.014],[x*.88,.021,z*.89*s,.083,.01],[x,.023,z*s,.009,.006]],8,true);
                    sweep(0x715f42,[[0,.011,0,.009],[x*.88,.046,z*.89*s,.004]],5);
                }
            }
        },!butterfly);
        return wing;
    });
    root.userData.tick=t=>{
        const a=cicada?.23+.061*sin(53*t):bee?.42+.77*sin(55*t):.64+.78*sin(8*t);
        for(const [i,s] of sides.entries())wings[i].rotation.x=-s*a;
    };
}

export function animal(type){
    const root=new T.Group();
    root.name=type;
    if(type==='goose'||type==='duck')swimmers(root,type);
    else if(type==='fish')carp(root);
    else if(['oriole','swallow','wildgoose','crow'].includes(type))bird(root,type);
    else if(['bee','cicada','butterfly'].includes(type))insect(root,type);
    else throw Error('Unknown animal: '+type);
    root.userData.tick(0);
    return root;
}
