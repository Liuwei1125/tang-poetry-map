import * as T from 'three';

const ink=0x231e21, boot=0x302323, red=0xa52721, cinnabar=0xd94324, brass=0xc68a38, gold=0xf9cc73;
const buff=0xefd7a5, ivory=0xffefd4, skin=0xd69969, tan=0x74432b, lacquer=0x76211f;
const black=0x151922, indigo=0x213749, blue=0x3f6e78, steel=0x768585, rope=0xad7040;
const {sin,cos,PI,sqrt,atan2,hypot}=Math, TAU=2*PI;
const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x151517,shininess:29});
const rgb=new Map();
function point(x,y,z){return new T.Vector3(x,y,z)}
function group(parent,x=0,y=0,z=0){const g=new T.Group(); g.position.set(x,y,z); parent.add(g);return g}

// Geometry is batched by articulated part. Profiles are given in the animal's local units.
function part(){
    const pos=[],colors=[],idx=[];
    function vertex(v,color){
        if(!rgb.has(color))rgb.set(color,new T.Color(color).toArray());
        pos.push(...v);colors.push(...rgb.get(color));return pos.length/3-1;
    }
    function polygon(pts,c){
        const p=pts.map(v=>vertex(v,c));
        for(let i=1;i<p.length-1;i++)idx.push(p[0],p[i],p[i+1]);
    }
    function loft(rings,c,cap=true){
        let last;
        for(let j=0;j<rings.length;j++){
            const row=rings[j].map(v=>vertex(v,c));
            if(last) for(let i=0;i<row.length;i++){
                const k=(i+1)%row.length;
                idx.push(last[i],last[k],row[k],last[i],row[k],row[i]);
            }
            if(cap&&(j===0||j===rings.length-1)){
                for(let i=1;i<row.length-1;i++)if(!j)idx.push(row[0],row[i+1],row[i]);else idx.push(row[0],row[i],row[i+1]);
            }
            last=row;
        }
    }
    function profile(sections,c,n=16){
        loft(sections.map(([x,y,z,ry,rz])=>Array.from({length:n},(_,j)=>[x,y+ry*cos(j*TAU/n),z+rz*sin(j*TAU/n)])),c);
    }
    function oval(x,y,z,rx,ry,rz,c,n=12,k=8){
        profile(Array.from({length:k+1},(_,i)=>{
            const a=(i/k-.5)*(PI-.09);
            return [x+rx*sin(a),y,z,ry*cos(a),rz*cos(a)];
        }),c,n);
    }
    function beam(a,b,r,c,s=r,n=9){
        const axis=point(...b).sub(point(...a)).normalize();
        const u=point(0,0,1);if(Math.abs(axis.z)>.93)u.set(0,1,0);
        u.cross(axis).normalize();const v=axis.clone().cross(u);
        const ring=(p,d)=>Array.from({length:n},(_,i)=>point(...p).addScaledVector(u,d*cos(i*TAU/n)).addScaledVector(v,d*sin(i*TAU/n)).toArray());
        loft([ring(a,r),ring(b,s)],c);
    }
    function chain(path,r,c,n=6){
        for(let j=1;j<path.length;j++)beam(path[j-1].slice(0,3),path[j].slice(0,3),path[j-1][3]??r,c,path[j][3]??r,n);
    }
    function box(x,y,z,w,h,d,c){
        const ring=a=>[[a,y-h*.5,z-d*.5],[a,y+h*.5,z-d*.5],[a,y+h*.5,z+d*.5],[a,y-h*.5,z+d*.5]];
        loft([ring(x-w*.5),ring(x+w*.5)],c);
    }
    function to(root,x=0,y=0,z=0){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
        const m=new T.Mesh(geo,material);m.position.set(x,y,z);root.add(m);return m;
    }
    return {polygon,loft,profile,oval,beam,chain,box,to};
}
function animal(body,ox,fur,hair,tack,cart){
    const trunk=part();
    const h=ox?-.16:0;
    trunk.profile([[-1.07,1.31,0,.13,.13],[-.97,1.27,0,.31,.29],[-.8,1.26,0,.39,.345],[-.54,1.24,0,.39,.36],[-.22,1.203,0,.385,.38],[.12,1.205,0,.39,.365],[.39,1.25,0,.392,.346],[.64,1.271,0,.4,.33],[.814,1.265,0,.32,.27],[.927,1.34,0,.124,.16]],fur,24);
    for(const e of [-1,1]){
        trunk.oval(-.73,1.23,e*.197,.29,.358,.173,fur);
        trunk.oval(.615,1.252,e*.19,.245,.337,.153,fur);
        trunk.chain([[-.8,1.49,.269*e],[-.49,1.32,.358*e],[-.145,1.28,.383*e],[.14,1.28,.359*e]],.017,cart?tan:red);
        trunk.oval(-.519,1.346,e*.357,.037,.048,.019,brass,8,5);
        for(let j=0;j<4;j++){
            const t=j*.058;
            trunk.oval(-.793+t,1.502-t*.51,e*(.27+t*.34),.018,.018,.014,cart?boot:brass,7,4);
        }
        if(!ox){
            trunk.chain([[.434,1.47,.3*e],[.634,1.21,.39*e],[.795,1.16,.308*e],[.866,1.16,.211*e],[.921,1.16,0]],.031,tack);
            trunk.oval(.64,1.21,.403*e,.046,.044,.018,gold,9,6);
            trunk.oval(.64,1.21,.422*e,.028,.027,.01,red,8,5);
            for(let i=0;i<4;i++)trunk.oval(.603+i*.064,1.218-i*.017,e*(.37-i*.055),.029,.029,.024,gold,6,4);
        }
    }
    if(!ox){
        // Lacquered saddle, hanging brocade with a gilt border.
        trunk.oval(-.048,1.57,0,.48,.124,.344,ink);
        trunk.oval(-.043,1.614,0,.434,.091,.335,red);
        for(const e of [-1,1]){
            trunk.beam([.274*e,1.65,-.23],[.274*e,1.65,.23],.072,tan,.072,8);
            const coords=[[-.52,1.55,.256],[-.46,1.19,.405],[-.14,1.097,.4],[.24,1.185,.393],[.316,1.54,.252]].map(([x,y,z])=>[x,y,z*e]);
            trunk.polygon(coords,tack);
            trunk.chain([...coords,coords[0]],.017,brass);
            for(let i=-1;i<=1;i++){
                let x=i*.21-.136;
                trunk.polygon([[x,1.28,.397*e],[x+.046,1.341,.394*e],[x,1.407,.389*e],[x-.046,1.341,.394*e]],gold);
            }
        }
    }
    if(cart){
        trunk.beam([.50,1.67,-.59],[.50,1.67,.59],.05,tan,.05,9);
        for(const e of [-1,1]){
            trunk.beam([.5,1.67,e*.414],[.5,1.02,e*.412],.043,rope,.032);
            trunk.oval(.5,1.68,e*.52,.075,.069,.066,brass);
        }
    }
    trunk.to(body,0,h,0);
    // The poll and muzzle nod together around the base of the neck.
    const neck=group(body,.56,1.41+h,0), head=part();
    if(ox){
        head.profile([[-.20,.01,0,.21,.28],[.05,.025,0,.284,.31],[.27,.047,0,.222,.21],[.46,.065,0,.24,.243],[.59,.039,0,.21,.238],[.746,-.039,0,.183,.195],[.917,-.134,0,.107,.142]],fur);
        head.oval(.92,-.153,0,.106,.115,.155,0x493632);
        head.oval(.58,.208,0,.137,.073,.217,hair);
        for(const e of [-1,1]){
            head.oval(.662,.089,e*.205,.043,.033,.021,black,7,4);
            head.oval(.68,.1,e*.223,.01,.009,.008,ivory,5,3);
            head.oval(.984,-.13,e*.105,.028,.022,.017,ink,7,4);
            head.beam([.411,.092,e*.184],[.299,.091,e*.449],.087,fur,.023);
            head.chain([[.476,.18,.143*e,.093],[.389,.253,.378*e,.065],[.431,.365,.537*e,.042],[.527,.502,.582*e,.012]],.06,0xdfc697,8);
            head.beam([.525,.5,.58*e],[.552,.557,.574*e],.014,black,.002);
            head.chain([[.335,.19,e*.17],[.498,.012,e*.239],[.891,-.144,e*.163],[.871,-.22,0]],.016,tan);
        }
        head.beam([.777,-.036,-.193],[.777,-.036,.193],.021,tan);
        head.oval(.11,-.206,0,.106,.126,.107,brass);
    }else{
        head.profile([[-.37,.06,0,.153,.22],[-.18,.158,0,.248,.261],[.012,.264,0,.292,.232],[.19,.395,0,.312,.194],[.354,.526,0,.254,.166],[.46,.595,0,.158,.13]],fur,19);
        head.profile([[.242,.678,0,.113,.116],[.338,.681,0,.185,.154],[.47,.65,0,.207,.166],[.611,.594,0,.157,.139],[.778,.459,0,.119,.112],[.915,.395,0,.091,.103],[.98,.373,0,.054,.08]],fur);
        head.oval(.877,.376,0,.124,.091,.115,hair);
        for(const e of [-1,1]){
            head.beam([.333,.814,e*.081],[.28,.99,e*.137],.057,fur,.009);
            head.beam([.346,.839,e*.112],[.288,.98,e*.139],.027,hair,.005);
            head.oval(.559,.715,.145*e,.042,.034,.018,ink,7,5);
            head.oval(.573,.725,.16*e,.012,.012,.007,ivory,5,4);
            head.oval(.929,.417,e*.101,.032,.021,.018,ink,6,4);
            head.chain([[.271,.842,e*.108],[.387,.667,e*.172],[.657,.492,e*.154],[.799,.342,e*.127]],.017,tan);
            head.chain([[.718,.562,e*.103],[.782,.45,e*.14],[.817,.335,e*.11]],.021,tack);
            head.oval(.798,.347,e*.132,.045,.034,.021,gold,7,4);
            head.beam([.844,.334,e*.106],[.968,.334,e*.076],.011,black,.005);
        }
        head.chain([[.719,.565,-.108],[.74,.599,0],[.719,.565,.108]],.018,tack);
        head.beam([.528,.839,0],[.77,.558,0],.035,buff,.022);
        for(let j=0;j<11;j++){
            const q=j/10,x=.352-.65*q,y=.823-.535*q+.051*sin(PI*q);
            head.chain([[x,y,0,.087],[x-.125,y+.066,0,.063],[x-.258,y+.03-.045*cos(j*3.53),-.016,.006]],.05,hair);
        }
        head.oval(.449,.822,0,.132,.062,.12,hair);
        for(const e of [-1,1]){
            head.chain([[.551,.772,.129*e],[.599,.752,.121*e],[.630,.711,.096*e]],.011,hair,5);
            head.oval(.386,.665,.178*e,.034,.038,.019,brass,9,6);
            head.oval(.386,.665,.194*e,.016,.021,.014,red,7,5);
            for(let j=0;j<7;j++){
                const q=j/7,x=.334-.568*q,y=.826-.507*q+.052*sin(PI*q);
                head.chain([[x,y,.05*e,.034],[x-.108,y+.01,(.081+q*.08)*e,.026],[x-.238,y-.055-.044*cos(j*3.11),(.126+q*.078)*e,.002]],.04,j%3===0?boot:hair,5);
            }
        }
    }
    head.to(neck);
    const tail=part();
    if(ox)tail.chain([[0,0,0,.033],[-.104,-.329,0,.021],[-.18,-.687,0,.019],[-.196,-.846,0,.063],[-.249,-.954,0,.006]],.04,hair);
    else {
        for(let i=-1;i<=1;i++){
            const z=i*.053;
            tail.chain([[0,0,0,.059],[-.24,-.037,z,.092],[-.47,-.206,z,.089],[-.636,-.35,z,.064],[-.828+i*.074,-.4+i*.077,z,.005]],.06,hair);
        }
    }
    const tuft=tail.to(body,-1.006,1.448+h,0);
    return (t,a,running)=>{
        neck.rotation.z=(ox?-.064:.02)+.035*sin(1.76*t)+(running?.072*sin(a*2+.61):.066*sin(.77*t));
        tuft.rotation.z=(ox?0:.41)+.186*sin(t*2.5)+(!ox&&!running?.36:0);
        tuft.rotation.y=.245*sin(t*3.77);tuft.rotation.x=.164*cos(1.84*t);
    };
}

// Solve the legs from planted hooves. Fore knees and rear hocks fold in opposite directions.
function legs(root,ox,coat){
    const leg=[];
    for(const side of [-1,1])for(const front of [false,true]){
        const z=(front?.219:.237)*side,base=front?.617:-.733;
        const upper=part(),lower=part(),foot=part(),fur=coat;
        const outline=front?[[0,.151,.128],[-.146,.143,.124],[-.294,.117,.098],[-.411,.092,.081],[-.551,.071,.068],[-.68,.072,.064]]:[[0,.182,.166],[-.128,.206,.157],[-.246,.193,.154],[-.387,.137,.124],[-.504,.093,.081],[-.616,.073,.069],[-.68,.072,.061]];
        upper.loft(outline.map(([y,w,d])=>Array.from({length:14},(_,j)=>[w*cos(j*TAU/14),y,d*sin(j*TAU/14)])),fur);
        upper.oval(0,-.661,0,.082,.092,.073,fur);
        if(!front)upper.oval(.035,-.16,0,.184,.25,.159,fur,14,9);
        lower.beam([0,0,0],[0,-.167,0],.069,fur,.055,11);
        lower.beam([0,-.165,0],[0,-.44,0],.055,ink,.047,11);
        lower.beam([0,-.363,0],[0,-.522,0],.046,ox?ink:buff,.062);
        lower.oval(0,-.493,0,.065,.056,.062,ink);
        foot.beam([0,.121,0],[.04,.037,0],.058,ink,.088,13);
        foot.beam([.041,.037,0],[.053,0,0],.088,boot,.09,13);
        leg.push({front,base,z,phase:(front?0:PI)+(side>0?PI:0),upper:upper.to(root),lower:lower.to(root),foot:foot.to(root)});
    }
    return (a,bob,run)=>{
        const hy=(ox?1.05:1.20)+bob;
        for(const p of leg){
            const phase=a+p.phase,swing=Math.max(0,sin(phase)),stride=ox?.278:.443;
            const x=p.base+(run?-stride*cos(phase):p.z*(p.front?.28:-.24));
            const y=run?swing*swing*(ox?.162:.285):0;
            const hx=p.base+(p.front?-.037:.041),dx=x-hx,dy=y+.106-hy;
            const d=hypot(dx,dy),l1=(ox?.606:.676),l2=(ox?.44:.517);
            const l=Math.min(d*.998,(l1*l1-l2*l2+d*d)/(2*d));
            const h=sqrt(Math.max(0,l1*l1-l*l))*(p.front?1:-1);
            const kx=hx+(dx*l-dy*h)/d,ky=hy+(dy*l+dx*h)/d;
            p.upper.position.set(hx,hy,p.z);
            p.upper.rotation.z=atan2(kx-hx,hy-ky);
            p.upper.scale.y=hypot(kx-hx,hy-ky)/.66;
            p.lower.position.set(kx,ky,p.z);
            p.lower.rotation.z=atan2(x-kx,ky-y-.106);
            p.lower.scale.y=hypot(x-kx,ky-y-.106)/.49;
            p.foot.position.set(x,y,p.z);
            p.foot.rotation.z=run?-.31*swing:0;
        }
    };
}

function traveler(root,type){
    const warrior=type==='soldier',child=type==='ox',poet=type==='poet';
    const tunic=warrior?indigo:child?0x3b8f89:ivory;
    const g=part(),edge=warrior?brass:child?buff:blue;
    // Sleeves and hands, folded lapels, knotted belt and a traveler's broad bamboo hat.
    g.oval(-.026,.149,0,.239,.151,.274,tunic);
    g.beam([-.028,.134,0],[.073,.653,0],.18,tunic,.193,10);
    g.beam([.013,.309,0],[.027,.397,0],.187,warrior?lacquer:indigo,.192,12);
    g.box(.215,.346,0,.022,.053,.116,brass);
    for(const s of [-1,1]){
        const z=s*.22;
        g.chain([[.05,.65,.136*s],[.199,.552,.074*s],[.224,.427,-.091*s]],.021,edge);
        g.beam([-.016,.14,.148*s],[.218,-.124,.403*s],.147,tunic,.106);
        g.beam([.216,-.113,.403*s],[.133,-.489,.413*s],.09,indigo,.066);
        g.beam([.179,-.33,.41*s],[.125,-.514,.415*s],.085,boot,.069);
        g.oval(.185,-.507,.409*s,.147,.066,.086,boot);
        if(!child){
            g.chain([[.153,.013,s*.374],[.188,-.378,s*.463],[.212,-.566,s*.448],[.211,-.561,s*.339]],.016,brass);
        }
        const gesture=child&&s===1;
        const elbow=gesture?[.401,.532,z]:[.237,.389,z];
        const palm=gesture?[.751,.596,z]:[.461,.428,s*.128];
        g.beam([.069,.587,s*.137],elbow,.122,tunic,.108);
        g.beam(elbow,palm,.128,tunic,.072);
        g.oval(...palm,.067,.044,.044,skin);
        const wrist=elbow.map((v,i)=>v*.22+palm[i]*.78);
        g.beam(wrist,wrist.map((v,i)=>v*.69+palm[i]*.31),.084,edge,.082,10);
        for(let j=-1;j<=1;j++)g.oval(palm[0]+.034,palm[1]-.019,palm[2]+.022*j,.038,.018,.014,skin,8,5);
        g.beam([.133,-.454,.418*s],[.135,-.476,.418*s],.077,tan,.075,10);
        if(gesture)g.beam(palm,[.881,.614,z],.024,skin,.016);
        if(warrior){
            g.oval(.065,.578,z,.146,.12,.091,steel);
            g.beam([.13,.508,z],[.146,.468,z],.136,brass,.134);
            for(let j=0;j<4;j++){
                g.box(.046,.401+.052*j,.175*s,.133,.041,.034,steel);
                g.oval(.043,.407+.052*j,.194*s,.011,.011,.011,gold,5,3);
            }
        }
    }
    g.beam([.063,.64,0],[.064,.732,0],.079,skin);
    g.oval(.086,.821,0,.139,.168,.124,skin,10,7);
    g.oval(.037,.87,0,.138,.156,.136,ink);
    g.oval(.205,.807,0,.039,.035,.029,skin);
    for(const s of [-1,1]){
        g.oval(.195,.842,s*.072,.014,.009,.01,black,8,5);
        g.beam([.218,.868,s*.026],[.175,.883,s*.096],.007,ink,.003,6);
        g.beam([.208,.766,s*.026],[.211,.764,0],.004,boot,.004);
        g.beam([.153,.903,.102*s],[.122,.821,.121*s],.02,ink,.004);
        g.oval(.057,.806,s*.12,.029,.034,.018,skin);
    }
    if(warrior){
        g.oval(.063,.951,0,.181,.138,.174,indigo);
        g.beam([.063,.91,0],[.063,.94,0],.196,brass,.197,14);
        g.beam([.063,1.05,0],[.063,1.191,0],.051,gold,.019);
        g.chain([[.063,1.157,0,.021],[-.074,1.224,0,.047],[-.26,1.193,0,.061],[-.437,1.113,0,.008]],.041,cinnabar);
        g.beam([.168,-.89,-.149],[.645,1.724,-.128],.022,tan,.017);
        g.beam([.645,1.724,-.128],[.708,2.07,-.132],.062,steel,.005,5);
        g.beam([.63,1.652,-.13],[.55,1.421,-.127],.034,cinnabar,.083);
        g.beam([.613,1.566,-.133],[.634,1.685,-.132],.029,gold,.038);
    }else if(poet){
        // Black gauze cap with two soft tails, matching the scholar at the prow.
        g.beam([.064,.892,0],[.048,.957,0],.167,black,.166,18);
        g.beam([.048,.957,0],[-.022,1.106,0],.166,indigo,.102,18);
        g.oval(-.022,1.105,0,.102,.044,.104,black);
        g.oval(.23,.928,0,.015,.022,.021,gold);
        for(const s of [-1,1]){
            g.chain([[-.076,.939,.074*s],[-.276,.913,.118*s],[-.4,.849,.14*s,.005]],.018,black);
            g.chain([[.218,.782,0],[.192,.762,.055*s],[.162,.733,.074*s,.002]],.011,boot);
        }
        g.beam([.161,.722,0],[.218,.595,0],.069,boot,.008);
    }else if(child){
        for(const s of [-1,1])g.oval(.039,.999,s*.111,.079,.089,.081,ink);
        g.beam([-.15,.218,-.296],[.454,.42,-.163],.021,brass);
    }else{
        g.beam([.056,.951,0],[.056,1.143,0],.379,0xb77b38,.048,30);
        for(let j=0;j<24;j++){
            const t=j*TAU/24;
            g.beam([.056+.372*cos(t),.958,.372*sin(t)],[.056+.083*cos(t),1.126,.083*sin(t)],.004,j%3===0?buff:rope,.002,4);
        }
        g.beam([.056,.928,0],[.056,.953,0],.387,0xe4b96b,.382,30);
        g.beam([.056,1.095,0],[.056,1.137,0],.135,boot,.067,18);
        for(const s of [-1,1])g.beam([.06,.949,.18*s],[.115,.664,.042*s],.009,boot);
        g.beam([-.217,.065,.052],[-.152,.626,.052],.119,tan,.118,9);
        g.beam([-.152,.616,.052],[-.144,.681,.052],.137,brass,.136,9);
    }
    const figure=g.to(root,child?-.119:-.065,child?1.39:1.598,0);
    if(child)figure.scale.setScalar(.715);
    const ride=(t,phase,moving)=>{
        figure.rotation.z=(moving?-.07:-.018)+sin(phase*2+.71)*(moving?.042:.007);
    };
    if(poet){figure.name='马上诗人';return ride}
    const mantle=part();
    const drape=(u,q)=>[-.074-.692*u-.076*u*q*q,.624-u*.388+.035*sin(8*u+q*5)-.103*q*q-.067*q*u,q*(.166+.121*u)];
    for(let j=0;j<9;j++){
        const u=j/9,U=(j+1)/9;
        for(let k=-5;k<5;k++){
            const q=k/5,Q=(k+1)/5;
            mantle.polygon([drape(u,q),drape(u,Q),drape(U,Q),drape(U,q)],warrior?red:blue);
        }
        for(const e of [-1,1])mantle.beam(drape(u,e),drape(U,e),.009,warrior?gold:indigo,.009,4);
    }
    const cape=mantle.to(root,child?-.129:-.067,child?1.398:1.599,0);
    if(child)cape.scale.setScalar(.64);
    return (t,phase,moving)=>{
        ride(t,phase,moving);
        cape.rotation.z=figure.rotation.z+(moving?-.158:.117)+.107*sin(3.51*t);
    };
}

function vehicle(root,ox){
    const frame=part(),axleX=-2.62,r=.552;
    frame.beam([axleX,r,-.901],[axleX,r,.901],.068,ink,.068,9);
    for(let i=0;i<8;i++)frame.box(axleX,.704,(i-3.5)*.15,2.039,.103,.148,i%2?tan:rope);
    for(const e of [-1,1]){
        frame.beam([axleX-1.07,.614,e*.505],[.509,ox?1.177:1.36,e*.495],.061,tan,.036);
        frame.beam([.503,ox?1.177:1.36,e*.496],[.507,ox?1.512:1.69,e*.49],.028,brass);
        frame.box(axleX,.779,e*.6,2.15,.123,.081,ox?tan:lacquer);
    }
    if(ox){
        for(const e of [-1,1]){
            for(const k of [-.963,-.49,0,.49,.963])frame.box(axleX+k,.972,e*.569,.056,.544,.056,rope);
            frame.box(axleX,1.192,e*.568,2.127,.059,.054,tan);
            for(const h of [.895,1.04])frame.box(axleX,h,e*.575,2.092,.036,.028,tan);
        }
        for(let k=0;k<3;k++)for(let i=0;i<5-k;i++)for(let j=0;j<3;j++){
            const x=axleX+.38*(i-(4-k)*.5),y=.888+k*.213+.057*sin(i+j*2.66),z=(j-1)*.321;
            frame.oval(x,y,z,.241,.183,.189,[0x242123,0x3d3835,0x292c2e][(i+2*j+k)%3],6,4);
        }
        // Thin silk paid for an entire cartload of charcoal.
        frame.chain([[.468,1.547,.313],[.295,1.433,.48],[.131,1.245,.495],[-.169,1.286,.547]],.043,cinnabar,5);
        frame.chain([[.471,1.547,.313],[.37,1.26,.397],[.208,1.102,.5]],.035,buff,5);
    }else{
        frame.box(-2.823,.957,0,1.601,.39,1.097,red);
        for(const e of [-1,1]){
            frame.box(-2.823,1.152,e*.556,1.61,.064,.055,gold);
            for(const x of [-3.59,-2.88,-2.046])frame.box(x,1.438,e*.551,.09,1.408,.094,lacquer);
            frame.box(-2.764,1.529,e*.523,1.52,.635,.025,buff);
            frame.box(-2.751,1.595,e*.557,.978,.41,.033,indigo);
            for(let i=0;i<=8;i++)frame.box(-3.229+.117*i,1.582,e*.579,.021,.416,.035,brass);
            frame.box(-2.752,1.564,e*.583,1.057,.03,.033,brass);
            frame.box(-2.786,1.88,e*.574,1.657,.127,.058,lacquer);
            frame.chain([[-3.86,1.864,e*.806],[-3.501,1.839,e*.763],[-2.819,1.805,e*.76],[-1.934,1.829,e*.763],[-1.68,1.891,e*.806]],.04,gold);
            frame.beam([-1.738,1.901,.71*e],[-1.738,1.535,.71*e],.017,tan);
            frame.oval(-1.738,1.59,.709*e,.091,.13,.091,cinnabar);
            frame.oval(-1.738,1.485,.709*e,.067,.024,.067,brass);
        }
        frame.box(-3.582,1.534,0,.045,.951,1.118,lacquer);
        frame.box(-2.073,1.504,0,.04,.817,1.104,0x563032);
        for(let j=0;j<16;j++){
            const x=-3.819+j*.139;
            const a=.069*Math.pow((j-7.5)/7.5,4);
            const row=[];
            for(let i=0;i<=12;i++){
                const angle=(i-6)*PI/12;
                row.push([x,1.822+.406*cos(angle)+a,.768*sin(angle)]);
            }
            if(j<15)for(let i=1;i<row.length;i++){
                const A=row[i-1],B=row[i];
                frame.polygon([A,B,[B[0]+.142,B[1],B[2]],[A[0]+.142,A[1],A[2]]],j%2?indigo:0x2d5056);
            }
            if(j%3===0)frame.chain(row,.018,j===0||j===15?brass:blue,5);
            if(j===15||j===0)frame.polygon(row,0x76231b);
        }
    }
    const platform=frame.to(root);
    const wheels=[];
    for(const e of [-1,1]){
        const w=part(),pt=(a,d)=>[d*cos(a),d*sin(a),0];
        for(let j=0;j<24;j++){
            const a=j*TAU/24,b=(j+1)*TAU/24;
            w.beam(pt(a,.48),pt(b,.48),.069,boot,.069,7);
            w.beam(pt(a,.477),pt(b,.477),.054,tan,.054,7);
            if(j%2===0)w.beam([0,0,0],pt(a,.469),.034,rope,.024,5);
        }
        w.beam([0,0,-.115],[0,0,.115],.124,ox?tan:lacquer,.124,12);
        w.beam([0,0,e*.108],[0,0,e*.145],.081,brass,.076,10);
        wheels.push(w.to(root,axleX,r,.739*e));
    }
    return (t,phase,running)=>{
        for(const wheel of wheels)wheel.rotation.z=running?-phase*(ox?.335:.495):0;
        platform.position.y=running?.008*sin(phase*3):0;
    };
}

export function steed(type='horse'){
    const ox=type==='ox'||type==='oxcart',cart=type==='coach'||type==='oxcart';
    const rider=type==='rider'||type==='soldier'||type==='ox'||type==='poet';
    const fur=({horse:0xb96637,rider:0xe3cba6,soldier:0x72382a,ox:0x815238,oxcart:0x625140,coach:0x9e5129})[type]||0xa1542b;
    const root=new T.Group(),body=group(root);
    const active=[animal(body,ox,fur,type==='rider'?0x644637:ink,type==='soldier'?red:indigo,cart)];
    if(rider)active.push(traveler(body,type));
    if(cart)active.push(vehicle(root,ox));
    const moveLegs=legs(root,ox,fur);
    const reins=part();
    if(rider||cart){
        for(const s of [-1,1]){
            const end=cart?[-1.75,.934,s*.534]:ox?[.151,1.697,s*.161]:[.421,2.008,s*.13];
            const start=ox?[1.413,1.107,s*.177]:[1.37,1.768,s*.136];
            const middle=cart?[.351,.918,s*.461]:ox?[.751,1.199,s*.285]:[.837,1.74,s*.241];
            reins.chain([start,middle,end],.012,boot,5);
        }
        reins.to(body);
    }
    root.name=({horse:'空鞍马',rider:'行旅',poet:'诗人策马',soldier:'骑士',coach:'驷车',oxcart:'炭车',ox:'牧童'})[type]||'马';
    root.userData.tick=(t,action='move')=>{
        const running=action!=='idle';
        const phase=t*(ox?5.941:cart?7.41:8.833);
        body.position.y=running?.053*Math.abs(sin(phase))-.032:.008*sin(t*2.7);
        body.rotation.z=running?.016*sin(phase*2):0;
        moveLegs(phase,body.position.y,running);
        for(const fn of active)fn(t,phase,running);
    };
    root.userData.tick(0);return root;
}
