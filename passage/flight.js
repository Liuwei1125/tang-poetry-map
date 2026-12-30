import * as THREE from 'three';

const {sin, cos, exp, PI, min, max, abs} = Math;
const cycle = 2 * PI;
const clamp = (x, a, b) => max(a, min(x, b));
function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
}

// Longitudinal axis +X, dorsal +Y, starboard +Z. Dimensions in metres.
// A single coloured mesh per bird keeps even the individual quills in one draw.
function crowShape() {
    const xyz = [], tint = [], idx = [];
    const palette = [0x050912, 0x09101e, 0x0d1728, 0x162438, 0x23344a, 0x435368, 0x8995a5]
        .map(c => new THREE.Color(c));
    function point(x, y, z, light) {
        xyz.push(x, y, z);
        const a = palette[light];
        tint.push(a.r, a.g, a.b);
        return xyz.length / 3 - 1;
    }
    function shell(rings, n) {
        const first = xyz.length / 3;
        for (let i = 0; i < rings.length; i++) {
            const [x, y, h, w] = rings[i];
            for (let j = 0; j < n; j++) {
                const a = j * cycle / n;
                point(x, y + cos(a) * h, sin(a) * w,
                    j === 0 ? 4 : cos(a) > .57 ? 3 : cos(a) < -.46 ? 0 : 1);
                if (!i) continue;
                const p = first + n * i + j, q = first + n * i + (j + 1) % n;
                idx.push(p - n, q - n, p, q - n, q, p);
            }
        }
    }
    // The narrow neck, sloping crown and curved culmen distinguish the crow
    // from the rounded, short-billed songbird silhouette at this distance.
    shell([
        [-.156, .007, .002, .002], [-.115, .008, .028, .033],
        [-.058, .005, .045, .049], [.009, 0, .057, .053],
        [.073, .001, .05, .047], [.112, .01, .035, .036],
        [.138, .023, .037, .033], [.164, .026, .035, .031],
        [.181, .023, .025, .023], [.191, .02, .009, .013]
    ], 12);
    shell([[.17,.02,.015,.016],[.196,.023,.014,.014],[.226,.022,.009,.007],
           [.242,.016,.001,.001]], 7);

    function strip(sections) {
        let previous = -1;
        for (const [x, y, z, width, rise, shade] of sections) {
            const a = point(x, y, z, shade);
            point(x + width, y + rise, z, min(5, shade + 1));
            if (previous >= 0) idx.push(previous, a, a+1, previous, a+1, previous+1);
            previous = a;
        }
    }

    const tailStart = xyz.length / 3;
    for (let j = -5; j <= 5; j++) {
        const t = j / 5, offset = .077 * t;
        const base = xyz.length / 3;
        for (let k = 0; k <= 3; k++) {
            const s = k / 3;
            const x = -.083 - s * (.184 - .014 * t * t);
            const y = .008 - .009 * s + .013 * t * t * s;
            const z = offset * (.21 + .79 * s), w = k === 3 ? .005 : .012;
            const a = point(x, y, z - w, 1);
            point(x, y + .001, z + w, 2);
            if (a > base) idx.push(a-2, a, a+1, a-2, a+1, a-1);
        }
    }

    const wingStart = xyz.length / 3;
    for (const side of [-1, 1]) {
        // Cambered mantle with a forward knuckle at the wrist.
        const span = [
            [.024,-.103,.08,.021], [.097,-.135,.063,.021],
            [.158,-.147,.065,.018], [.224,-.137,.097,.013],
            [.293,-.119,.123,.011], [.355,-.086,.10,.009],
            [.402,-.064,.066,.006], [.461,-.051,.012,.005]
        ];
        const first = xyz.length/3;
        for (let k=0; k<span.length; k++) {
            const [z, back, lead, y] = span[k];
            for (let j=0; j<5; j++) {
                const t = j * .25;
                const a=point(back+(lead-back)*t, y+.017*sin(PI*t), side*z, [0,1,2,3,4][j]);
                if (k && j) idx.push(a-6,a-5,a,a-6,a,a-1);
            }
        }
        for (let j=0; j<12; j++) {
            const u=j/11, z=.052+.024*j, back=-.17-.023*sin(PI*u)+.027*u;
            strip([
                [back,.002,side*(z-.022),.015,-.002,0],
                [back+.02,.003,side*(z+.003),.067,.007,1],
                [back+.073,.013,side*(z+.021),.088,.008,1]
            ]);
        }
        // The outer five primaries open like fingers. Shorter inner primaries
        // overlap the secondaries until the forearm folds for the return.
        const tips = [[.081,.482],[.063,.542],[.028,.581],[-.012,.603],
                      [-.061,.598],[-.101,.572],[-.133,.531],[-.153,.474],
                      [-.164,.423],[-.163,.366]];
        for (let j=0; j<tips.length; j++) {
            const [tipX, tipZ] = tips[j], x=.085-.021*j;
            const sections=[];
            for (const t of [0,.40,.72,.93,1]) {
                const w = t===1 ? .002 : t>.9 ? .008 : t>.7 ? .016 : .022;
                sections.push([x+(tipX-x)*t+.015*sin(PI*t)-w,
                    .011-.013*t*t,side*(.304+(tipZ-.304)*t),2*w,.004, j%3===0 ? 2 : 1]);
            }
            strip(sections);
        }
    }
    return {rest:new Float32Array(xyz), colors:new THREE.Float32BufferAttribute(tint,3),
            indices:new THREE.Uint16BufferAttribute(idx,1), tailStart, wingStart};
}

function bird(shape, scale, group) {
    const geom = new THREE.BufferGeometry();
    const {rest, colors, indices, tailStart, wingStart} = shape;
    const position = new THREE.BufferAttribute(rest.slice(),3).setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('position',position);
    geom.setIndex(indices);
    geom.setAttribute('color',colors);
    geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(),.72);
    const mat = new THREE.MeshBasicMaterial({
        vertexColors:true, side:THREE.DoubleSide, transparent:true,
        forceSinglePass:true, fog:false
    });
    const model = new THREE.Mesh(geom,mat);
    model.scale.setScalar(scale);
    group.add(model);

    function wings(phase, drive, bank, spread) {
        const p=position.array;
        for (let i=tailStart*3; i<wingStart*3; i+=3) {
            p[i+1] = rest[i+1] + (rest[i]+.083) * (.18*spread+.051*sin(phase-.61));
            p[i+2] = rest[i+2] * (.78 + .45*spread + .32*abs(bank));
        }
        // Solve each wing once, then curve its three sections along the span.
        for (const side of [-1,1]) {
            const theta=phase+.24*bank*side;
            const recovery=.5+.5*cos(theta);
            const fold=drive*recovery*recovery;
            const a=.15+drive*(.84*sin(theta)+.11)+side*bank*.24;
            const b=.09+drive*(.92*sin(theta-.32)-.04)+side*bank*.14;
            const c=-.065+drive*(1.06*sin(theta-.81)-.1)-.39*fold;
            const ya=sin(a),za=cos(a),yb=sin(b),zb=cos(b),yc=sin(c),zc=cos(c);
            const twist=.38*drive*cos(theta-.31);
            for (let i=wingStart*3; i<rest.length; i+=3) {
                const z=rest[i+2]*side;
                if (z<0) continue;
                const root=min(.135,z-.024), fore=clamp(z-.159,0,.146), hand=max(0,z-.305);
                const flex=hand*hand*(.074+.116*drive*sin(theta-.93));
                const chord=rest[i]-.012;
                p[i]=rest[i]+fold*(fore*.22-root*.35-hand*.51)
                    +.048*drive*sin(theta-.21)*z;
                p[i+1]=rest[i+1]+ya*root+yb*fore+yc*hand+flex+twist*chord*z;
                p[i+2]=side*(.024+(za*root+zb*fore+zc*hand)*(1.-.185*fold));
            }
        }
        position.needsUpdate=true;
    }
    return {model,wings};
}

// launch delay, screen-plane spacing, rise, depth, size, cadence and phase.
// The birds form a loose, uneven chain rather than a rigid migratory chevron.
const formation = [
    [0,    2.8,  .35, -.6, 1.05, 3.75, .31],
    [.12,   .4, 1.42, 1.8, .97,  3.46, 2.36],
    [.28,  1.2,-1.39,-2.9, .91,  3.97, 4.27],
    [.43, -1.8,  .09,  .6, 1.02, 3.53, 5.87],
    [.59, -2.7, 1.96,-1.4, .94,  3.85, 1.79],
    [.76, -4.8, -.74, 2.5, 1.03, 3.64, 3.78]
];

export function flock(scene) {
    const group=new THREE.Group();
    group.name='枫桥 · 惊乌';
    const shape=crowShape();
    const birds=formation.map(row=>bird(shape,row[4],group));
    scene.add(group);
    group.visible=false;
    let start=Infinity;
    const from=new THREE.Vector3(), delta=new THREE.Vector3(), lateral=new THREE.Vector3();
    const up=new THREE.Vector3(0,1,0), direction=new THREE.Vector3(), directionFrame=new THREE.Vector3();
    const before=new THREE.Vector3(),after=new THREE.Vector3(),right=new THREE.Vector3(),dorsal=new THREE.Vector3();
    const bend=new THREE.Vector3(),frame=new THREE.Matrix4();

    function launch(clock,origin,goal) {
        from.copy(origin);
        delta.subVectors(goal,origin);
        lateral.set(-delta.z,0,delta.x).normalize();
        if (lateral.lengthSq()<1e-6) lateral.set(0,0,1);
        direction.crossVectors(up,lateral);
        start=clock;
        update(clock);
    }

    function locate(p,t,delay,x,y,z,phase) {
        const h=max(0,t), u=h/(6.-delay);
        const along=u<1 ? u+.375*u*(1-u)+.05*sin(PI*u)**2-.132*h*exp(-h/.29) : 1+.625*(u-1)+.049*(u-1)*(u-1);
        const spread=smooth(0,1.93,h), flap=exp(-h*.43);
        const rise=1.23*(1-exp(-h*2.2))*(1.-smooth(1.9,5.65,h));
        p.copy(from).addScaledVector(delta,along);
        p.addScaledVector(direction,x*(.26+.74*spread)+.25*spread*sin(h*1.72+phase));
        p.addScaledVector(lateral,z*(.38+.62*spread)+spread*(1.32*sin(h*1.34+phase)+.69*sin(h*1.48)));
        p.y+=y*(.27+.73*spread)+rise+.36*spread*cos(h*1.81+phase)+.21*flap*sin(h*4.2+phase);
    }

    function update(clock) {
        const elapsed=clock-start;
        group.visible=elapsed>=0 && elapsed<9.2;
        if (!group.visible) return;
        for (let i=0;i<birds.length;i++) {
            const [delay,x,y,z,,hz,phase]=formation[i];
            const {model,wings}=birds[i];
            const t=elapsed-delay;
            const visibility=smooth(0,.114,t)*(1.-smooth(6.16,8.27,t));
            model.visible=visibility>.005;
            if (!model.visible) continue;
            model.material.opacity=visibility;
            model.material.depthWrite=visibility>.965;
            const p=model.position,dt=.045;
            locate(p,t,delay,x,y,z,phase);
            locate(before,t-dt,delay,x,y,z,phase);
            locate(after,t+dt,delay,x,y,z,phase);
            directionFrame.subVectors(after,before).normalize();
            right.crossVectors(directionFrame,up).normalize();
            dorsal.crossVectors(right,directionFrame);
            frame.makeBasis(directionFrame,dorsal,right);
            model.quaternion.setFromRotationMatrix(frame);
            bend.addVectors(after,before).addScaledVector(p,-2).multiplyScalar(1/(dt*dt));
            const bank=clamp(Math.atan2(bend.dot(right),9.81),-.46,.46);
            model.rotateX(bank);

            // Alternate short flapping runs with a banked glide. Integrating
            // the frequency analytically keeps scrubbing deterministic.
            const glide=smooth(.23,.89,sin(t*2.24+phase))*smooth(.92,2.09,t);
            const drive=(1.-.91*glide)*(1.-.23*smooth(3.84,6.33,t));
            const beat=phase+cycle*(hz*t+.31*(1.-exp(-2.6*t))+.057*sin(1.87*t+phase));
            p.y+=.025*drive*sin(beat-.14);
            wings(beat,drive,bank,1.-smooth(.19,1.64,t));
        }
    }
    return {launch,update};
}
