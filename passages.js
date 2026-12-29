import geo from './geo.json';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});

// terrain.py paints the channels with natural cubic splines parameterized by
// chord length. Match those curves before sampling, especially in the gorges.
function channel(coords){
    const nodes=coords.map(([x,z])=>({x,z}));
    const h=nodes.slice(1).map((p,i)=>distance(nodes[i],p));
    function curvature(axis){
        const values=nodes.map(p=>p[axis]),m=values.map(()=>0),u=m.slice();
        for(let i=1;i<values.length-1;i++){
            const a=h[i-1],b=h[i],d=2*(a+b)-a*u[i-1];
            const slopes=(values[i+1]-values[i])/b-(values[i]-values[i-1])/a;
            u[i]=b/d;
            m[i]=(6*slopes-a*m[i-1])/d;
        }
        for(let i=m.length-2;i>0;i--)m[i]-=u[i]*m[i+1];
        return m;
    }
    const mx=curvature('x'),mz=curvature('z'),points=[];
    for(let i=0;i<h.length;i++){
        const n=Math.ceil(h[i]/9);
        for(let j=0;j<n;j++){
            const t=j/n,s=1-t,k=h[i]*h[i]/6;
            const p=lerp(nodes[i],nodes[i+1],t);
            p.x+=k*((s*s*s-s)*mx[i]+(t*t*t-t)*mx[i+1]);
            p.z+=k*((s*s*s-s)*mz[i]+(t*t*t-t)*mz[i+1]);
            points.push(p);
        }
    }
    points.push(nodes[nodes.length-1]);
    return points;
}

const nearest=(path,p)=>path.reduce((i,q,j)=>distance(p,q)<distance(p,path[i])?j:i,0);
const rivers=Object.fromEntries(Object.entries(geo.rivers).map(([name,pts])=>[name,channel(pts)]));
const {yangtze,jialing,canal}=rivers;
const junction=nearest(canal,{x:1489,z:839});
const waterways=[
    ...Object.values(rivers),
    // Continuous reaches through the confluences at Chongqing and Jiangnan.
    jialing.slice(0,-1).concat(yangtze.slice(nearest(yangtze,jialing.at(-1)))),
    yangtze.slice(0,nearest(yangtze,canal[junction])).concat(canal.slice(junction))
];

function boatway(from,to,ground){
    const direct=distance(from,to);
    let best=null,score=direct;
    for(const river of waterways){
        const i=nearest(river,from),j=nearest(river,to);
        const a=distance(from,river[i]),b=distance(to,river[j]);
        // Use a single substantial reach with two short approaches. Don't
        // follow a river at right angles to the journey just to get afloat.
        if(Math.max(a,b)>Math.min(110,direct*.47))continue;
        const samples=river.slice(Math.min(i,j),Math.max(i,j)+1);
        let sail=0;
        for(let k=1;k<samples.length;k++)sail+=distance(samples[k-1],samples[k]);
        const cost=a+b+sail*.46;
        if(sail<Math.max(42,direct*.52)||sail+a+b>direct*1.78||cost>=score)continue;
        if(samples.some(p=>ground(p.x,p.z)>1.5))continue;
        best=i<j?samples:samples.reverse();
        score=cost;
    }
    return best;
}

// Compare gently curving alternatives on the actual relief. Penalize climbing,
// steep changes and riding along the water instead of taking a short ford.
function road(a,b,ground,settlements){
    const span=distance(a,b),climb=Math.abs(ground(a.x,a.z)-ground(b.x,b.z));
    const n=Math.ceil(Math.max(span,climb*1.6)/9);
    if(n<2)return [a,b];
    const avoid=(settlements||[]).filter(c=>distance(a,c)>c.r&&distance(b,c)>c.r&&distance(a,c)+distance(b,c)<span+215);
    const width=Math.min(75,span*.23),dx=(b.x-a.x)/span,dz=(b.z-a.z)/span;
    let best,score=Infinity;
    const steep=span>400||climb>45;
    const bows=steep?[0,.5,-.5,1,-1,1.8,-1.8]:[0,.5,-.5,1,-1];
    const bends=steep?[0,.42,-.42,.84,-.84]:[0,.42,-.42];
    for(const bow of bows)for(const bend of bends){
        const path=[a];
        let ford=0,cost=span*(.06*bow*bow+.18*bend*bend),last=ground(a.x,a.z);
        for(let i=1;i<=n;i++){
            const t=i/n,theta=Math.PI*t;
            const offset=width*(bow*Math.sin(theta)+bend*Math.sin(2*theta));
            const p=lerp(a,b,t);
            p.x-=dz*offset;p.z+=dx*offset;
            const y=ground(p.x,p.z),rise=Math.abs(y-last);
            ford=y<1.5?ford+1:0;
            cost+=rise+.035*rise*rise+ford*8;
            for(const c of avoid){
                const d=distance(p,c);
                if(d<c.r+3)cost+=160*(1-d/(c.r+3));
            }
            last=y;
            path.push(i===n?b:p);
        }
        if(cost<score){best=path;score=cost}
    }
    return best;
}

// Extend boat travel to the banks. A broad crossing elsewhere also merits a
// ferry, while a narrow ford should not switch the model for a single frame.
function crossingModes(points,start,end,ground){
    const modes=Array(points.length-1).fill('horse');
    const minFerry=Math.max(29,distance(points[0],points.at(-1))*.05);
    let first=0,len=0;
    for(let i=0;i<=modes.length;i++){
        if(i<modes.length){
            const a=points[i],b=points[i+1];
            if((i>=start&&i<end)||[0,.25,.5,.75,1].every(t=>{
                const p=lerp(a,b,t);
                return ground(p.x,p.z)<.4;
            })){
                len+=distance(a,b);
                continue;
            }
        }
        if(len>=minFerry)modes.fill('boat',first,i);
        first=i+1;len=0;
    }
    return modes;
}

export function passage(from,to,atlas){
    const a={x:from.x,z:from.z},b={x:to.x,z:to.z};
    const ground=atlas.ground,boat=boatway(a,b,ground);
    let points,start=-1,end=-1;
    if(boat){
        // Land slightly earlier at dry ports to avoid a one-frame horse ride.
        if(boat.length>8&&distance(a,boat[0])<18&&ground(a.x,a.z)>=.3)boat.splice(0,2);
        if(boat.length>8&&distance(b,boat.at(-1))<18&&ground(b.x,b.z)>=.3)boat.splice(-2);
        const first=boat[0],last=boat.at(-1);
        if(distance(a,first)<15&&ground(a.x,a.z)<.3)boat[0]=a;
        if(distance(b,last)<15&&ground(b.x,b.z)<.3)boat[boat.length-1]=b;
        const head=boat[0]===a?[]:road(a,first,ground,atlas.settlements).slice(0,-1);
        const tail=boat.at(-1)===b?[]:road(last,b,ground,atlas.settlements).slice(1);
        points=[...head,...boat,...tail];
        start=head.length;
        end=start+boat.length-1;
        // Soften the turn onto the river without cutting across its bank.
        for(let i of [start,end]){
            if(i===0||i===points.length-1)continue;
            const mid=lerp(points[i-1],points[i+1],.5);
            const p=lerp(points[i],mid,.76);
            if(ground(p.x,p.z)<.25)points[i]=p;
        }
    }else points=road(a,b,ground,atlas.settlements);
    const modes=crossingModes(points,start,end,ground);
    return {points,modes};
}
