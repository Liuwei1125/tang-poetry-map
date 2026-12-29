// Tang travellers. In model space +X is forward, +Y is up and the sole is at Y=0.
import * as T from 'three';
const {sin,cos,PI}=Math;
const TAU=2*PI, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const at=(x,y,z,obj)=>{obj.position.set(x,y,z);return obj};
const ink=0x172331,hair=0x21212c,ash=0x514648,rose=0xc85a48,skin=0xf6bd96,shade=0xcb805b,
    gold=0xe5b05b,ivory=0xfff3d4,red=0xbc4025,reed=0xc09254,wood=0x663a28,iron=0x486072,
    dark=0x273b42,silver=0xabb9b4,blue=0x28757f,jade=0x499887,ochre=0xce782d;
const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x18181b,shininess:28});
const palette=new Map();
function rgb(hex){if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray());return palette.get(hex)}
const ring=(x,y,z,w,d,n=12,fold=0)=>Array.from({length:n},(_,i)=>{
    const a=TAU*i/n,s=1+fold*(i%2?-.78:1);
    return [x+w*s*cos(a),y,z+d*s*sin(a)];
});
const edge=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
// Share the samples within each continuous sweep, keeping a sharp seam at material borders.
// The optional fourth component of a sample carries ambient occlusion in a fold.
function batch(){
    const pos=[],col=[],idx=[];
    function vertex(p,color,brightness=1){
        const c=rgb(color),b=brightness*(p[3]??1);
        pos.push(p[0],p[1],p[2]);col.push(c[0]*b,c[1]*b,c[2]*b);
        return pos.length/3-1;
    }
    function tri(a,b,c,color,bri=1){
        idx.push(vertex(a,color,bri),vertex(b,color,bri),vertex(c,color,bri));
    }
    function quad(a,b,c,d,color,bri=1){
        const k=vertex(a,color,bri);
        vertex(b,color,bri);vertex(c,color,bri);vertex(d,color,bri);idx.push(k,k+1,k+2,k+2,k+3,k);
    }
    function surface(rows,color){
        const n=rows[0].length;
        let last;
        for(const row of rows){
            const start=pos.length/3;
            for(let i=0;i<n;i++){
                vertex(row[i],color);
                if(last===undefined)continue;
                const j=(i+1)%n;
                idx.push(last+i,start+i,start+j,last+i,start+j,last+j);
            }
            last=start;
        }
    }
    const band=(lo,hi,c)=>surface([lo,hi],c);
    function tube(a,b,r,c,r2=r,n=8){
        const A=v(...a),B=v(...b),axis=B.clone().sub(A).normalize();
        const u=v(0,Math.abs(axis.y)<.87?1:0,Math.abs(axis.y)<.87?0:1).cross(axis).normalize(),w=u.clone().cross(axis);
        function around(p,size){return Array.from({length:n},(_,i)=>{
            const cs=size*cos(i*TAU/n),sn=size*sin(i*TAU/n);
            return [p.x+u.x*cs+w.x*sn,p.y+u.y*cs+w.y*sn,p.z+u.z*cs+w.z*sn];
        })}
        const p=around(A,r),q=around(B,r2);band(p,q,c);
        if(r>.02)for(let i=1;i<n-1;i++){
            tri(p[0],p[i],p[i+1],c);tri(q[0],q[i+1],q[i],c);
        }
    }
    function orb(x,y,z,w,h,d,c,n=11,m=8){
        const rows=[];
        for(let j=0;j<=m;j++){
            const a=(PI-.006)*(j/m-.5),s=cos(a);
            rows.push(ring(x,y+h*sin(a),z,w*s,d*s,n));
        }
        surface(rows,c);
    }
    function box(x,y,z,w,h,d,c){
        let lo=[[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z+d/2],[x-w/2,y-h/2,z+d/2]];
        const hi=lo.map(a=>[a[0],a[1]+h,a[2]]);
        for(let i=0;i<4;i++)quad(lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4],c);
        quad(...lo,c);quad(...hi.reverse(),c);
    }
    function cord(path,r,c,n=5){for(let i=1;i<path.length;i++)tube(path[i-1],path[i],r,c,r,n)}
    function profile(levels,n=20,fold=0){
        let rows=[],color;
        levels.forEach(([x,y,w,d,c,z=0],i)=>{
            const hi=ring(x,y,z,w,d,n,fold);
            if(i>1&&c!==color){surface(rows,color);rows=[rows[rows.length-1]]}
            rows.push(hi);color=c;
        });
        surface(rows,color);
    }
    function mesh(parent,name){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('color',new T.Float32BufferAttribute(col,3));
        g.setIndex(idx);g.computeVertexNormals();
        const out=new T.Mesh(g,paint);out.name=name;parent.add(out);return out;
    }
    return {tri,quad,band,tube,orb,box,cord,profile,surface,mesh};
}

function headModel(type,parent){
    const a=batch(),female=type==='lady'||type==='sew',child=type==='child',old=['scholar','wine','fisher','qin','farmer'].includes(type);
    const complexion=female?0xffd5b6:child?0xfcc29f:type==='farmer'||type==='fisher'?0xd29970:skin;
    // Cheekbones, rounded jaw and temple. Eye sockets merge into the nose bridge.
    const skull=[
        [.084,-.002,.014,.017,.70],[.071,.011,.038,.042,.83],[.021,.032,.098,.083,.87],
        [-.003,.061,.132,.101,.98],[-.004,.092,.136,.113,.98],[-.005,.116,.143,.124,1],
        [-.006,.138,.143,.129,1],[-.006,.155,.141,.129,.94],[-.006,.183,.151,.132,1],
        [-.006,.209,.148,.133,.96],[-.013,.249,.142,.129,.91],[-.016,.29,.111,.106,.8],
        [-.019,.318,.059,.056,.76],[-.019,.325,.003,.003,.7]
    ];
    a.surface(skull.map(([cx,y,w,d,b])=>Array.from({length:32},(_,i)=>{
        const t=TAU*i/32,x=cos(t),z=sin(t);
        const cheek=Math.exp(-((y-.122)**2)/.00038)*Math.max(0,x)*z*z;
        return [cx+w*(x>0?x**.77:x)+.014*cheek,y,z*d,b*(1-.11*cheek)];
    })),complexion);
    a.profile([[.139,.105,.003,.004],[.141,.11,.013,.017,complexion],[.143,.117,.016,.019,complexion],
        [.149,.126,.016,.016,complexion],[.14,.151,.011,.012,complexion],[.137,.184,.006,.011,complexion]],14);
    const lip=female?0xb5443c:0xa05b46;
    a.orb(.132,.078,0,.005,.006,.025,lip,12,5);
    a.orb(.132,.072,0,.005,.0035,.017,female?0xd4766a:0xc17a5e,10,4);
    const locks=(k,f,r=1)=>{
        const front=Math.max(0,cos(k)),z=sin(k),widow=.023*Math.exp(-z*z/.068)*front;
        const base=.051+.094*(1+cos(k))+.049*front-widow;
        const angle=Math.asin(Math.max(-.97,(base-.188)/.185));
        const u=angle+(PI*.5-.002-angle)*f;
        const phi=k+.15*sin(PI*f)*sin(k),radius=cos(u)*r*(1+.019*cos(16*k+f*3));
        return [-.029+.184*cos(phi)*radius,.188+.185*sin(u),.154*sin(phi)*radius,.80+.21*cos(13*k+f*3)];
    };
    a.surface(Array.from({length:12},(_,i)=>Array.from({length:40},(_,j)=>locks(TAU*j/40,i/11))),hair);
    for(let i=0;i<19;i++){
        const k=(i+.25)*TAU/19;
        a.cord(Array.from({length:7},(_,j)=>locks(k,.08+j*.136,1.007).slice(0,3)),.0019,i%3===1?0x38323a:0x292535,4);
    }
    for(const s of [-1,1]){
        a.orb(-.003,.126,s*.126,.029,.04,.019,complexion);
        a.orb(.001,.129,s*.14,.015,.024,.007,shade,9,6);
        a.orb(.006,.114,s*.144,.009,.012,.005,complexion,8,5);
        const upper=[],lower=[];
        for(let i=0;i<=8;i++){
            const u=i/8,z=.028+.053*u,h=.151+.006*u;
            const x=.133-.030*u*u-.006*u;
            upper.push([x+.004,h+.009*sin(u*PI),z*s]);lower.push([x+.004,h-.006*sin(u*PI),z*s]);
            if(i)a.quad(lower[i-1],upper[i-1],upper[i],lower[i],child?hair:0x58352b);
        }
        a.cord(upper,.0027,hair,5);
        a.orb(.126,.154,.053*s,.006,.009,.009,ink,9,5);
        a.orb(.132,.156,.051*s,.0018,.0023,.0024,ivory,5,4);
        a.cord([[.145,.181,.024*s],[.138,.186,.045*s],[.125,.19,.067*s],[.11,.19,.084*s]],female?.0039:.0055,hair);
        a.tube([.11,.19,.084*s],[.096,.181,.10*s],.005,hair,.0009);
        a.tube([.063,.25,.113*s],[.035,.185,.124*s],.021,hair,.011);
        a.tube([.035,.185,.124*s],[.028,.146,.124*s],.011,hair,.002);
        if(female){
            a.tube([-.008,.102,.141*s],[-.01,.057,.141*s],.0035,gold);
            a.orb(-.008,.099,.142*s,.008,.009,.008,gold,8,5);
            a.orb(-.01,.043,.141*s,.012,.019,.012,jade);
            a.orb(-.01,.025,.141*s,.005,.006,.005,gold,7,4);
        }
        if(old){
            a.tube([.141,.093,.002*s],[.126,.081,.052*s],.008,ash,.009);
            a.tube([.126,.081,.052*s],[.111,.058,.081*s],.009,ash,.0014);
        }
    }
    if(old){
        const end=type==='fisher'?-.179:-.103;
        a.profile([[.147,end,.003,.003],[.128,end*.63,.022,.023,ash],[.099,end*.32,.047,.049,ash],
            [.089,.012,.056,.063,ash],[.079,.041,.057,.079,ash],[.094,.059,.034,.059,ash]],20);
        for(let i=-4;i<=4;i++){
            const z=i*.014,x=.136-i*i*.0016;
            const c=i%2?0x665657:0x433a3d;
            a.tube([x,.042,z],[x+.01,.001,z*.83],.007,c,.006,5);
            a.tube([x+.01,.001,z*.83],[.148-i*.002,end+.0022*i*i,z*.21],.006,c,.0007,5);
        }
    }
    if(type==='guard'){
        a.profile([[-.022,.199,.19,.168],[-.02,.216,.193,.17,gold],[-.023,.261,.19,.165,iron],[-.03,.334,.158,.137,iron],[-.032,.383,.096,.084,iron],[-.031,.4,.055,.053,gold],[0,.437,.04,.04,red],[0,.45,.001,.001,red]],26);
        for(let j=0;j<12;j++){
            const q=j*TAU/12;
            a.orb(-.022+.192*cos(q),.243,.17*sin(q),.009,.009,.009,gold,7,5);
        }
        a.tube([0,.43,0],[-.112,.53,0],.034,red,.054);
        a.tube([-.112,.53,0],[-.39,.411,0],.054,rose,.005);
        for(let s of [-1,1]){
            a.box(-.072,.115,s*.15,.139,.185,.019,iron);
            for(let j=0;j<4;j++)a.box(-.072,.038+j*.049,s*.161,.141,.009,.008,j===0?gold:dark);
        }
    }else if(type==='fisher'||type==='farmer'){
        const tan=type==='farmer'?0xd5a860:0xaf773a;
        a.profile([[-.006,.217,.331,.329],[-.006,.234,.337,.335,wood],[-.006,.253,.315,.314,gold],[-.006,.39,.081,.08,tan],[-.006,.428,.054,.053,reed],[-.006,.439,0,0,wood]],44);
        for(let i=0;i<36;i++){
            const k=i*TAU/36;a.tube([-.006+.317*cos(k),.251,.317*sin(k)],[-.006+.065*cos(k),.399,.065*sin(k)],.0032,i%3===0?gold:reed,.001,4);
        }
        for(let j=1;j<=4;j++){
            const r=.319-.045*j,h=.249+.0266*j;
            a.profile([[-.006,h,r,r],[-.006,h+.003,r,r,0xbd894d]],36);
        }
        for(let s of [-1,1])a.tube([.006,.226,.157*s],[.074,.009,0],.005,wood);
    }else if(female){
        a.orb(-.095,.356,0,.138,.143,.117,hair,21,14);
        for(let i=-2;i<=2;i++){
            const d=.042*i,r=Math.sqrt(1-(d/.12)**2);
            a.cord(Array.from({length:13},(_,j)=>[-.095-.139*r*cos(PI*j/12),.351+.146*r*sin(PI*j/12),d]),.004,0x342e3c,4);
        }
        a.orb(-.191,.347,0,.096,.096,.095,hair);
        a.tube([-.119,.358,-.19],[-.092,.406,.187],.008,gold);
        for(let i=-2;i<=2;i++){
            const k=.34*i;
            a.cord([[.072,.267,.11],[.073+.022*k,.234,.116],[.051+.018*k,.177,.126]],.0024,hair,4);
        }
        for(let s of [-1,1]){
            const pin=[-.092,.398,s*.135];
            for(let j=0;j<5;j++)a.orb(pin[0]+.031*cos(j*TAU/5),pin[1]+.032*sin(j*TAU/5),pin[2],.022,.022,.015,type==='lady'?rose:ivory,6,4);
            a.orb(pin[0],pin[1],pin[2]+s*.011,.016,.018,.02,gold);
        }
    }else if(child){
        for(let s of [-1,1]){
            a.orb(-.077,.323,s*.108,.056,.057,.057,red);
            a.orb(-.091,.347,s*.126,.065,.069,.059,hair);
        }
    }else if(type==='scholar'||type==='wine'){
        a.profile([[-.021,.222,.181,.158],[-.023,.233,.181,.159,0x46515d],[-.026,.265,.18,.159,ink],
            [-.048,.322,.152,.146,hair],[-.071,.38,.126,.14,ink],[-.094,.431,.089,.115,ink],
            [-.107,.449,.076,.099,ink],[-.111,.452,0,0,ink]],24);
        a.orb(.157,.246,0,.008,.019,.019,gold,9,6);
        a.orb(.164,.246,0,.006,.014,.014,jade,8,5);
        for(let s of [-1,1]){
            a.tube([-.111,.272,s*.067],[-.34,.241,s*.115],.016,hair,.019);
            a.tube([-.34,.241,s*.115],[-.474,.174,s*.138],.02,ink,.006);
        }
    }else{
        a.orb(-.063,.362,0,.092,.081,.079,hair);
        a.tube([-.063,.35,-.145],[-.063,.359,.145],.009,wood);
        a.orb(-.062,.356,.144,.018,.018,.018,jade);
        a.tube([-.126,.255,0],[-.214,.103,.008],.045,hair,.021);
    }
    const mesh=a.mesh(parent,'眉目与冠饰');
    mesh.position.set(.008,1.556,0);
    if(child)mesh.scale.setScalar(1.19);
    return mesh;
}

function cloth(type,parent,col,edgeCol,seated){
    const a=batch(),armour=type==='guard',simple=type==='farmer'||type==='child'||type==='walk',lady=type==='lady';
    const hem=seated?.59:simple?.407:.157;
    const width=seated?.38:simple?.28:lady?.436:.366;
    const lower=seated?.31:-.033;
    const hemColor=type==='sew'?0x477777:lady?0xb44439:armour?0x843028:col;
    // Pleats follow the waist twist, spreading into deeper scallops at the hem.
    const pleats=lady||type==='sew'?16:simple?10:12,steps=pleats*5;
    const fabric=(u,q,out=0)=>{
        const down=1-u,flow=sin(q*3+.5)*.06+cos(5*q)*.035;
        const phase=q*pleats+.54*cos(q*3)+u*1.21+u*u*.6;
        const fold=sin(phase)-.19*cos(phase*2);
        const amp=(simple?.024:.035)+.021*down;
        const bend=seated?Math.min(1,down*5.8):0;
        const w=.153+(width*.95-.153)*(down**1.33)+bend*.134*u;
        const d=.188+(width-.188)*(down**1.19)+bend*.088*u;
        const drape=.017*sin(3*q+.3)+.006*cos(phase);
        const bias=1+amp*fold+flow*down;
        const x=lower*(seated?bend*.84+.16*down:down)+(w*bias+out)*cos(q);
        const y=hem+(1.079-hem)*u+drape*down*down;
        const z=(d*bias+out)*sin(q);
        return [x,y,z,(.952+fold*.068-.095*u**5)*(1-.14*down**14)];
    };
    const row=(u,out=0)=>Array.from({length:steps},(_,i)=>fabric(u,i*TAU/steps,out));
    a.surface([row(0,-.042),row(0),row(.024)],edgeCol);
    a.surface([row(.024),row(.033)],gold);
    a.surface([row(.033),row(.047),row(.082),row(.119),row(.182),row(.28),row(.43),row(.59),row(.73),row(.86),row(.95),row(1)],hemColor);
    a.surface([row(.084,.002),row(.09,.002)],lady?gold:edgeCol);
    if(!simple&&type!=='fisher'){
        const stitch=lady?0xffbb63:armour?0xc0803c:col===0xf7efde?0x6b9891:gold;
        for(let j=0;j<pleats*2;j++){
            const angle=(j+.4)*PI/pleats,p=(u,q)=>fabric(u,angle+q,.004);
            a.quad(p(.055,-.061),p(.075,0),p(.055,.061),p(.04,0),stitch);
            if(lady||type==='sew'){
                a.tri(p(.091,0),p(.132,-.076),p(.113,-.011),stitch);
                a.tri(p(.091,0),p(.132,.076),p(.113,.011),stitch);
            }
        }
        for(const offset of [-.014,.014])a.cord(Array.from({length:13},(_,j)=>fabric(.09+j*.072,-.71+.35*j/12+offset,.004).slice(0,3)),.0031,stitch,4);
    }
    if(seated)a.orb(.19,.93,0,.347,.117,.259,hemColor,26,14);
    a.profile([[0,1.064,.166,.184],[.001,1.102,.163,.187,col],
        [.007,1.164,.17,.198,col],[.01,1.264,.184,.219,col],[.003,1.34,.194,.239,col],
        [-.006,1.399,.186,.246,col],[-.006,1.43,.169,.245,col],[0,1.466,.134,.219,col],
        [0,1.5,.102,.159,col],[0,1.518,.093,.125,ivory],[0,1.538,.087,.092,ivory]],26);
    a.tube([0,1.464,0],[.012,1.642,0],.083,skin,.079,16);
    a.tri([.096,1.525,-.081],[.096,1.525,.088],[.213,1.276,0],ivory);
    for(const s of [-1,1]){
        const q=[[.074,1.518,.111*s],[.137,1.462,.099*s],[.176,1.414,.073*s],[.197,1.35,.034*s],[.201,1.317,0],[.197,1.277,-.041*s],[.159,1.209,-.118*s],[.098,1.12,-.163*s]];
        const n=s>0?q:q.slice(0,5);
        const points=n.map(([x,y,z])=>[x+(s===1?.008:-.003),y,z]);
        a.cord(points,.0205,edgeCol,9);
        a.cord(points.map(([x,y,z])=>[x+.017,y,z+.012*s]),.004,gold);
        a.cord(points.map(([x,y,z])=>[x+.013,y,z-.015*s]),.0047,ivory);
    }
    a.profile([[0,1.019,.187,.211],[0,1.031,.185,.211,gold],[0,1.044,.185,.206,edgeCol],
        [0,1.091,.182,.204,edgeCol],[0,1.107,.185,.204,gold],[0,1.119,.183,.202,edgeCol]],32);
    a.box(.182,1.074,0,.032,.072,.11,gold);
    a.orb(.205,1.074,0,.014,.032,.031,jade);
    for(const s of [-1,1]){
        for(let j=0;j<6;j++){
            const u=.412+.436*j;
            a.orb(.181*cos(u),1.065,s*.205*sin(u),.011,.011,.011,gold,6,4);
        }
    }
    if(!simple&&!armour){
        const stone=lady?0x66b7a0:0x689c8d;
        a.cord([[.127,1.086,.164],[.157,.951,.187],[.159,.881,.2]],.005,edgeCol);
        a.orb(.158,.892,.205,.022,.013,.015,gold,8,5);
        a.orb(.157,.853,.206,.032,.041,.029,stone,13,8);
        a.orb(.157,.812,.211,.019,.013,.018,gold,8,6);
        for(let j=-3;j<=3;j++)a.tube([.162+j*.002,.809,.212],[.17+j*.008,.713+j*.004,.237],.0055,edgeCol,.0033,4);
    }
    if(armour){
        for(let j=0;j<6;j++){
            const h=1.127+j*.047,w=.191+j*.003,d=.202+j*.009;
            a.profile([[0,h,w,d],[0,h+.011,w,d,silver],[0,h+.049,w,d,iron]],14);
        }
        a.orb(.207,1.32,0,.042,.084,.08,gold);
        for(let s of [-1,1]){
            a.orb(0,1.429,.231*s,.164,.101,.121,iron);
            const lo=[[-.14,1.44,.14*s],[-.215,1.09,.174*s],[-.351,.791,.244*s],[-.462,.456,.321*s],[-.565,.281,.371*s]];
            for(let i=1;i<lo.length;i++){
                const mid=p=>[p[0]-.038,p[1]-.004,0];
                a.quad(lo[i-1],mid(lo[i-1]),mid(lo[i]),lo[i],red);
            }
            a.cord(lo,.012,gold);
            for(let j=0;j<3;j++)a.cord([[.102,1.465-.035*j,.299*s],[.012,1.478-.037*j,.345*s],[-.087,1.455-.037*j,.323*s]],.008,gold);
        }
    }
    if(type==='walk'){
        a.box(-.255,1.259,0,.206,.602,.39,wood);
        for(let j=0;j<9;j++)a.box(-.266,1.03+j*.058,0,.222,.038,.407,reed);
        for(let s of [-1,1])a.box(-.278,1.263,.185*s,.242,.625,.026,dark);
        a.tube([-.275,1.637,-.29],[-.275,1.637,.29],.094,ochre,.094,12);
        for(let s of [-1,1])a.tube([-.275,1.637,.154*s],[-.275,1.637,.181*s],.098,dark,.098,12);
    }
    if(type==='fisher'){
        // A rain cape is built from overlapping rushes rather than a rigid cone.
        const reedAt=(u,t,d=0)=>{
            const w=.117+u*.186,dz=.147+u*.239;
            return [(w+d)*cos(t),1.529-u*(.423-.21*Math.max(0,cos(t))**2), (dz+d)*sin(t)];
        };
        a.surface(Array.from({length:5},(_,j)=>Array.from({length:40},(_,i)=>reedAt(j*.225,i*TAU/40,-.006))),0x906138);
        const rushes=76;
        for(let k=0;k<rushes;k++){
            const t=k*TAU/rushes;
            let a0,a1;
            for(let i=0;i<5;i++){
                const u=i===4?1+.092*sin(2.3*k):i*.245;
                const offset=.009*sin(k*2.1)+.014*sin(i*.76);
                const b0=reedAt(u,t-.047,offset),b1=reedAt(u,t+.052,offset);
                if(i)a.quad(a0,b0,b1,a1,[0xa1703e,0xc39153,0xae824c,0xd4a868,0x976b3d][k%5]);
                a0=b0;a1=b1;
            }
        }
        for(const u of [.22,.49])a.cord(Array.from({length:31},(_,j)=>reedAt(u,j*TAU/30,.023)),.008,wood);
    }
    a.mesh(parent,'交领衣袍');
}
function table(type,root){
    const a=batch(),cushion=0x773b30;
    a.box(0,.37,0,.509,.078,.544,wood);
    a.box(0,.421,0,.473,.06,.494,cushion);
    for(const s of [-1,1])for(const d of [-1,1])a.box(s*.208,.179,d*.227,.048,.358,.049,wood);
    if(type==='qin'){
        a.box(.562,.624,0,.467,.072,1.788,wood);
        a.box(.562,.659,0,.472,.014,1.79,gold);
        for(const s of [-1,1])for(const d of [-1,1]){
            a.box(.565+s*.171,.298,d*.734,.049,.596,.057,wood);
            a.box(.565+s*.171,.16,d*.734,.056,.029,.065,gold);
        }
        a.box(.559,.712,0,.308,.091,1.57,0x3a211f);
        a.orb(.559,.753,0,.16,.036,.793,wood,14);
        for(let j=0;j<7;j++)a.tube([.458+.032*j,.793,-.73],[.458+.032*j,.793,.73],.003,ivory);
        for(let s of [-1,1])a.box(.559,.776,.739*s,.273,.054,.028,reed);
    }else{
        a.orb(.407,.613,.027,.233,.061,.298,0x518599,24,10);
        a.box(.411,.659,.105,.334,.073,.335,0xe8c49b);
        for(let j=0;j<8;j++)a.tube([.573,.694,-.043+j*.04],[.573,.694,-.027+j*.04],.003,red,.003,5);
        a.tube([.562,.668,-.069],[.562,.668,.264],.029,0xd69766,.029,12);
        a.tube([.44,.625,-.173],[.446,.719,.026],.073,0x5790a3,.074);
    }
    a.mesh(root,type==='qin'?'七弦琴与几榻':'针线与衣料');
}

function sleeves(parent,col,edgeCol,narrow,type){
    // Material stripes inherit their wrist tangent. The inner edge turns back toward
    // the wrist so an upturned sleeve shows a recessed lining instead of an open tube.
    const n=22,indices=[],colors=[];
    const layers=[
        [0,.086,col],[.074,.106,col],[.17,.126,col],[.31,.129,col],[.415,.117,col],[.53,.119,col],
        [.63,.107,col],[.74,.118,col],[.797,.113,col],[.825,.121,col],[.838,.122,gold],
        [.862,.121,edgeCol],[.908,.118,edgeCol],[.927,.119,gold],[.948,.111,ivory],
        [.973,.11,ivory],[.984,.098,edgeCol],[.912,.083,edgeCol],[.815,.079,0x543b32],[.754,.016,0x30272a]
    ];
    for(let j=0;j<layers.length;j++)for(let i=0;i<n;i++){
        const k=j*n+i,next=j*n+(i+1)%n;
        const brightness=.95+.075*cos(6*TAU*i/n-.11*j);
        for(const component of rgb(layers[j][2]))colors.push(component*brightness);
        if(j>0)indices.push(k-n,k,next,next,next-n,k-n);
    }
    const geo=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(colors.length),3);
    position.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',position);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
    const sleeve=new T.Mesh(geo,paint);
    sleeve.name='广袖';sleeve.frustumCulled=false;parent.add(sleeve);
    const hand=batch(),grip=['fisher','guard','walk','lady','farmer','wine','sew'].includes(type);
    hand.orb(-.011,0,0,.057,.031,.048,skin,13,8);
    hand.tube([-.096,0,0],[-.016,0,0],.029,skin,.034,10);
    hand.tube([-.09,0,0],[-.05,0,0],.041,ivory,.036,10);
    hand.tube([-.069,0,0],[-.064,0,0],.04,gold,.04,10);
    for(let f=0;f<4;f++){
        const z=.027-.018*f,h=f===3?.033:f===1?.051:.042;
        const a=[.013,.001,z],b=[.037+h*.38,grip?-.005:.008,z*1.18],c=[.035+h,grip?-.023:.003,z*1.26];
        if(grip){c[0]-=.039;c[1]-=.019;c[2]*=.89}
        hand.tube(a,b,.014,skin,.011,7);
        hand.orb(...b,.012,.0115,.0115,skin,7,4);
        hand.tube(b,c,.0105,skin,.008,7);
        hand.orb(...c,.0085,.0085,.0085,skin,6,4);
    }
    hand.tube([-.024,.006,.026],[.016,.029,.046],.019,skin,.014);
    hand.tube([.016,.029,.046],[.043,.034,.022],.014,skin,.011);
    hand.orb(.043,.034,.022,.012,.01,.011,skin,7,4);
    const palm=hand.mesh(parent,'手');
    const shoulder=v(),elbow=v(),target=v(),tangent=v(),side=v(),bottom=v(),pos=v(),bezier=v();
    return (s,x,y,z,t)=>{
        palm.position.set(x,y,z);shoulder.set(0,1.393,s*.188);
        palm.scale.z=-s;
        palm.rotation.z=type==='child'&&s>0?1.03:type==='sew'?.18:type==='flute'?.39:type==='qin'?-.26:type==='fisher'?.38:-.06;
        palm.rotation.y=type==='scholar'?s*.45:0;
        elbow.set(.354*x-.071,1.397+(y-1.397)*.47-.155,z*.55+.157*s);
        target.set(x-.038,y+.011,z);
        const cuff=narrow?.073:.135;
        const wiggle=sin(3*t+s)*.009;
        for(let j=0;j<layers.length;j++){
            const f=layers[j][0],w=layers[j][1]*(narrow?.782:1);
            pos.copy(shoulder).lerp(elbow,f).lerp(bezier.copy(elbow).lerp(target,f),f);
            const drape=cuff*f*(1.29+wiggle)*(j===layers.length-1?.08:1);
            tangent.copy(elbow).sub(shoulder).multiplyScalar(1-f).addScaledVector(bottom.copy(target).sub(elbow),f).normalize();
            side.set(-tangent.z,.02,tangent.x).normalize();
            bottom.crossVectors(side,tangent).normalize();
            for(let i=0;i<n;i++){
                const k=i*TAU/n,r=w*(1+.061*sin(k*6-1.81*f)+.031*cos(k*3+f)),l=cos(k)*r,m=sin(k)*r,h=.5-.5*sin(k);
                position.setXYZ(j*n+i,
                    pos.x+side.x*l+bottom.x*m+wiggle*h*f,
                    pos.y+side.y*l+bottom.y*m-drape*h,
                    pos.z+side.z*l+bottom.z*m+s*drape*.22*h);
            }
        }
        position.needsUpdate=true;geo.computeVertexNormals();
    };
}
function ribbon(parent,s,color){
    const p=batch();
    const rope=(i,z)=>[.121-.055*i,1.058-.165*i,z];
    for(let j=0;j<4;j++)p.quad(rope(j,.158*s),rope(j+1,.158*s),rope(j+1,.217*s),rope(j,.217*s),j===3?gold:color);
    const out=p.mesh(parent,'风带'),position=out.geometry.attributes.position;
    const base=position.array.slice();
    return t=>{
        for(let j=0;j<position.count;j++){
            const x=base[j*3],y=base[j*3+1],z=base[j*3+2],f=(1.058-y)/.66;
            position.setXYZ(j,x-f*f*(.238+.076*sin(t*2.7-f*4+s)),y+f*f*(.082+.047*sin(t*3-f*5)),z+s*f*(.139+.042*sin(t*2.4-f*4+s)));
        }
        position.needsUpdate=true;out.geometry.computeVertexNormals();
    };
}
function leg(parent,s,c,seated){
    const g=batch();
    if(seated){
        // The folded robe covers the knees and shins entirely.
        g.orb(.334,.57,s*.158,.134,.057,.081,ink);
        g.orb(.441,.596,s*.158,.046,.052,.075,ink);
    }else{
        g.tube([0,0,0],[.016,-.462,0],.082,c,.083,12);
        g.tube([.016,-.433,0],[0,-.814,0],.088,c,.058);
        g.tube([.014,-.66,0],[0,-.824,0],.078,dark,.069);
        g.orb(.044,-.827,0,.137,.054,.072,ink);
        g.orb(.151,-.807,0,.048,.047,.069,ink);
        g.orb(.046,-.867,0,.142,.016,.074,wood,14,6);
        g.orb(.044,-.854,0,.143,.011,.073,0xa98c62,14,6);
        for(let j=0;j<3;j++)g.tube([.012,-.781+j*.043,0],[.013,-.773+j*.043,0],.071,0x665347,.071,12);
    }
    const m=g.mesh(parent,'履');
    if(!seated)m.position.set(0,.881,s*.093);
    return m;
}
function string(parent,c){
    const g=new T.BufferGeometry().setFromPoints([v(),v()]);
    const line=new T.Line(g,new T.LineBasicMaterial({color:c,transparent:true,opacity:.81}));
    line.frustumCulled=false;parent.add(line);
    return (a,b)=>{let p=g.attributes.position;p.setXYZ(0,...a);p.setXYZ(1,...b);p.needsUpdate=true};
}
function object(type,parent){
    const a=batch();
    if(type==='fisher'){
        const draw=[[0,0,0],[.594,.363,0],[1.161,.666,0],[1.702,.791,0],[2.08,.817,0]];
        for(let j=1;j<draw.length;j++){
            a.tube(draw[j-1],draw[j],.022-.004*j,reed,.018-.004*j);
            a.tube(draw[j-1],edge(draw[j-1],draw[j],.05),.025-.004*j,wood);
        }
        a.tube([-.24,-.15,0],[.04,.023,0],.025,wood);
    }else if(type==='guard'){
        a.tube([0,-1.11,0],[0,1.089,0],.022,wood);
        a.tube([0,1.075,0],[0,1.151,0],.042,gold);
        a.tube([0,1.14,0],[0,1.208,0],.032,iron,.073,4);
        a.tube([0,1.208,0],[0,1.444,0],.073,silver,.002,4);
        for(let j=-2;j<=2;j++)a.tube([0,1.086,.017*j],[-.217+j*.043,.89-j*.035,.032*j],.027,red,.006);
    }else if(type==='flute'){
        a.tube([-.029,0,-.267],[.106,0,.692],.021,reed,.019,10);
        for(let i=0;i<8;i++)a.orb(.02+i*.009,.016,-.01+i*.066,.009,.011,.008,wood,6,4);
        for(let i of [.04,.167,.72,.918])a.tube([-.029+i*.135,0,-.267+i*.959],[-.027+i*.135,0,-.251+i*.959],.023,ink);
        a.tube([.095,0,.611],[.113,-.191,.608],.011,rose,.022);
        a.orb(.098,-.071,.61,.023,.021,.023,jade);
    }else if(type==='wine'){
        a.profile([[0,-.045,.074,.074],[0,-.028,.074,.074,gold],[0,-.021,.032,.032,dark],[0,.036,.025,.025,jade],[0,.058,.089,.089,jade],[0,.104,.114,.114,jade],[0,.117,.114,.114,gold],[0,.113,.101,.101,ivory],[0,.064,.026,.026,wood]],12);
    }else if(type==='lady'){
        a.tube([0,-.116,0],[0,.194,0],.011,wood);
        a.orb(0,.299,0,.014,.17,.171,ivory,24);
        for(let j=0;j<24;j++){
            const k=TAU*j/24,q=TAU*(j+1)/24;
            a.tube([0,.299+.17*sin(k),.17*cos(k)],[0,.299+.17*sin(q),.17*cos(q)],.007,gold);
        }
        for(let s of [-1,1]){
            a.tube([s*.015,.19,-.137],[s*.015,.354,.057],.005,wood);
            for(let j=0;j<6;j++)a.orb(s*.017,.27+.077*sin(j*1.21),.048*cos(j*.91),.009,.015,.016,rose,6,4);
        }
        a.tube([0,-.107,0],[0,-.272,0],.009,rose,.022);
    }else if(type==='farmer'){
        a.tube([-.276,.219,0],[.893,-.711,0],.023,reed);
        a.box(.882,-.719,0,.082,.061,.261,iron);
        a.quad([.881,-.751,-.133],[.881,-.751,.133],[.789,-.961,.158],[.789,-.961,-.158],dark);
        a.tube([.789,-.954,.157],[.789,-.954,-.157],.014,silver);
    }else if(type==='walk'){
        a.tube([.048,-1.087,0],[0,.412,0],.019,wood,.022);
        a.tube([0,.409,0],[.067,.483,0],.023,wood,.03);
        a.tube([.067,.483,0],[.081,.452,0],.03,wood,.022);
    }else if(type==='sew'){
        a.tube([-.054,-.027,-.027],[.088,.051,.051],.004,silver);
    }else return null;
    return a.mesh(parent,'随身物件');
}

export function person(type='scholar'){
    const root=new T.Group(),body=new T.Group();
    root.name='诗中人 · '+type;root.add(body);
    const seated=type==='qin'||type==='sew';
    const [col,cuff]=({
        scholar:[0xf7efde,0x36696e],walk:[0x608a94,0x433838],fisher:[0x858558,0x563927],
        child:[0xdb4223,0xf6c644],lady:[0xffebc5,0xbe4836],guard:[iron,red],qin:[0x8ac0ad,0x255969],
        flute:[0xf9ecd1,0xad512d],wine:[0xc45133,0xffdf91],farmer:[0xa29c69,0x724629],sew:[0xc96449,0xecc077]
    })[type]||[ivory,blue];
    cloth(type,body,col,cuff,seated);
    const head=headModel(type,body);
    if(type==='child')root.scale.setScalar(.648);
    if(seated)table(type,root);
    const L=leg(body,-1,blue,seated),R=leg(body,1,blue,seated);
    const narrow=['walk','child','guard','farmer','fisher','sew'].includes(type);
    const pl=sleeves(body,col,cuff,narrow,type),pr=sleeves(body,col,cuff,narrow,type);
    const left=(x,y,z)=>pl(-1,x,y,z,ct), right=(x,y,z)=>pr(1,x,y,z,ct);
    const streamers=['scholar','flute','wine','lady'].includes(type)?[ribbon(body,1,cuff),ribbon(body,-1,cuff)]:[];
    const prop=object(type,body);
    const thread=type==='fisher'||type==='sew'?string(body,type==='fisher'?0x625c43:ivory):null;
    let ct=0;
    root.userData.tick=(t)=>{
        ct=t;
        const breath=sin(t*1.87),wave=sin(t*2.55),lift=(1-cos(t*1.07))*.5;
        body.position.y=seated?-.511:0;
        head.rotation.z=.039*breath;head.rotation.y=.096*sin(t*.8);
        if(type==='walk'){
            let a=sin(t*4.56),b=cos(t*4.56);
            L.rotation.z=.39*a;R.rotation.z=-.39*a;
            body.position.y=-.058*a*a;body.rotation.y=.055*a;
            L.position.y=.881+Math.max(0,b)*.046;R.position.y=.881+Math.max(0,-b)*.046;
            left(.164-.184*a,1.03-.065*b,-.276);right(.387+.114*a,1.109,.267);
            at(.387+.114*a,1.109,.267,prop);prop.rotation.z=.17*a;
            head.rotation.z=-.118+.041*a;
        }else if(type==='child'){
            head.rotation.z=.229+.071*breath;
            left(.174,.958+.071*wave,-.31);
            right(.339,1.836+.038*wave,.299+.172*sin(t*5.56));
        }else if(type==='scholar'){
            head.rotation.z=-.189+.576*lift;
            left(.324,1.227+.016*breath,-.056);
            right(.353,1.249+.022*breath,.057);
        }else if(type==='guard'){
            head.rotation.y=.24*sin(.83*t);
            left(.129,1.085,-.292);
            right(.327,1.128,.31);at(.327,1.128,.31,prop);prop.rotation.z=.015*breath;
        }else if(type==='lady'){
            head.rotation.z=-.066+.098*wave;
            left(.297,1.149,-.111);
            const x=.341+.048*wave,y=1.125+.061*lift;
            right(x,y,.15);at(x,y,.15,prop);prop.rotation.z=.27*wave;prop.rotation.x=-.08+.163*breath;
        }else if(type==='flute'){
            head.rotation.y=0;head.rotation.z=.029*breath;
            const y=1.641+.008*breath;
            at(.156,y,0,prop);prop.rotation.x=.059*wave;
            left(.205,y-.044-.01*wave,.078);right(.262,y-.042-.023*wave,.355);
        }else if(type==='wine'){
            const raised=Math.min(1,lift*1.26),x=.408-.128*raised,y=1.123+.466*raised,z=.176-.147*raised;
            left(.211,1.043,-.183);right(x,y,z);at(x,y,z,prop);
            prop.rotation.z=.77*Math.max(0,raised*2-1);
            head.rotation.y=-.086;head.rotation.z=-.13+.348*raised;
        }else if(type==='fisher'){
            const h=.043*wave;
            left(.296,1.127+h*.5,-.027);right(.472,1.237+h,.027);
            at(.472,1.237+h,.027,prop);prop.rotation.z=.054*breath;
            const end=v(2.08,.817,0).applyQuaternion(prop.quaternion).add(prop.position);
            thread(end.toArray(),[end.x+.028*sin(.7*t),-.125,end.z+.014*wave]);
            head.rotation.z=-.17+.089*breath;
        }else if(type==='qin'){
            const a=.55+.038*wave,b=.57+.036*breath;
            left(a,1.352+.018*sin(t*6),-.274+.176*breath);
            right(b,1.36+.022*sin(t*8),.332+.049*wave);
            head.rotation.z=-.258+.065*wave;head.rotation.y=.13*breath;
        }else if(type==='sew'){
            const a=lift**.65;
            left(.428,1.235,-.084);
            right(.439-.054*a,1.241+.255*a,.03+.253*a);
            at(.439-.054*a,1.241+.255*a,.03+.253*a,prop);
            thread([.428,1.231,-.084],[.438-.054*a,1.242+.255*a,.031+.253*a]);
            head.rotation.z=-.409+.076*breath;
        }else if(type==='farmer'){
            const a=(1+sin(t*2.08))*.5;
            const tilt=.71*a;
            const x=.429+.066*a,y=.97+.261*a;
            at(x,y,.027,prop);prop.rotation.z=tilt;
            const hand=v(.353,-.281,0).applyQuaternion(prop.quaternion).add(prop.position);
            left(x,y,-.032);right(hand.x,hand.y,.065);
            head.position.x=.097-.067*a;
            head.rotation.z=-.544+.29*a;
        }else{left(.115,.878,-.229);right(.145,.91,.242)}
        for(let i=0;i<streamers.length;i++)streamers[i](t);
    };
    root.userData.tick(0);
    return root;
}
