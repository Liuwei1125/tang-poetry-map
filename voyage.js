import * as THREE from 'three';
import {dusk,windTime} from './architecture.js';

// All lengths in map units. +X points forward and the waterline runs through y = 0.
const TAU = Math.PI * 2;
const ink = 0x17272b, ebony = 0x372525, wood = 0x82452b, bamboo = 0xc3904b;
const gilt = 0xeac076, vermilion = 0xce4020, silk = 0xfff1cf, lacquer = 0x932e1d;
const lerp = (a, b, t) => a + (b - a) * t;
const between = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const palette = new Map();
const finish = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const timber=finish.clone();
timber.onBeforeCompile=shader=>{
    shader.uniforms.windPhase=windTime;
    shader.uniforms.evening=dusk;
    shader.vertexShader='uniform float windPhase; attribute float part; varying float skin; varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        skin=part;
        localPoint=position;
        if(part>.5){
            float reach=smoothstep(0.,21.,abs(position.x-5.5));
            float gust=sin(windPhase*2.42+position.y*.079+position.x*.148);
            transformed.z+=reach*(.56+.92*gust);
            transformed.y+=reach*(.18*gust);
        }
    `);
    shader.fragmentShader='uniform float evening; varying float skin; varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(skin>.5){
            vec2 uv=localPoint.xy;
            float warp=fract(uv.x*.397+.024*uv.y);
            float seam=1.-smoothstep(.008,.055,min(1.-warp,warp));
            float silk=.04*sin(dot(uv,vec2(3.,15.)));
            diffuseColor.rgb*=.979+silk-.174*seam;
        }else if(skin>-.5){
            float grain=sin(26.*(localPoint.y+localPoint.z)+sin(1.67*localPoint.x)+.81*sin(localPoint.y*5.2));
            diffuseColor.rgb*=vec3(.97,.937,.93)+.089*grain;
        }
    `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=max(-skin,0.)*evening*vec3(1.52,.55,.087);
    `);
};
function colour(hex) {
    if (!palette.has(hex)) palette.set(hex, new THREE.Color(hex).toArray());
    return palette.get(hex);
}

// Accumulate solid shapes into one vertex-coloured mesh per moving part.
function batch() {
    const positions = [], colors = [],parts=[];
    let code=0;
    function tri(a, b, c, hex) {
        const rgb = colour(hex);
        parts.push(code,code,code);
        positions.push(...a, ...b, ...c);
        colors.push(...rgb, ...rgb, ...rgb);
    }
    function quad(a, b, c, d, hex) {
        tri(a, b, c, hex);
        tri(c, d, a, hex);
    }
    function strip(a, b, hex, closed = false) {
        for (let j = 0; j < a.length - (closed ? 0 : 1); j++) {
            const k = (j + 1) % a.length;
            quad(a[j], a[k], b[k], b[j], hex);
        }
    }
    function rod(a, b, r, hex, endR = r, sides = 5) {
        const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
        const axis = to.clone().sub(from).normalize();
        const u = new THREE.Vector3(0, 1, 0);
        if (Math.abs(axis.y) > .91) u.set(0, 0, 1);
        u.cross(axis).normalize();
        const v = axis.clone().cross(u);
        const ring = (p, radius) => Array.from({ length: sides }, (_, j) => {
            const angle = j * TAU / sides;
            return p.clone().addScaledVector(u, radius * Math.cos(angle))
                .addScaledVector(v, radius * Math.sin(angle)).toArray();
        });
        const base = ring(from, r), top = ring(to, endR);
        strip(base, top, hex, true);
        if (r > .22 || endR > .22) {
            for (let j = 2; j < sides; j++) {
                tri(base[0], base[j], base[j - 1], hex);
                tri(top[0], top[j - 1], top[j], hex);
            }
        }
    }
    function oval(x, y, z, rx, ry, rz, hex, sides = 8, rows = 5) {
        let prev;
        for (let i = 0; i <= rows; i++) {
            const theta = Math.PI * (i / rows - .5);
            const curr = Array.from({ length: sides }, (_, j) => {
                const phi = j * TAU / sides;
                return [x + rx * Math.cos(theta) * Math.cos(phi),
                    y + ry * Math.sin(theta), z + rz * Math.cos(theta) * Math.sin(phi)];
            });
            if (prev) strip(curr, prev, hex, true);
            prev = curr;
        }
    }
    function mesh(name) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        const boat=name==='船身';
        if(boat)g.setAttribute('part',new THREE.Float32BufferAttribute(parts,1));
        const m = new THREE.Mesh(g, boat?timber:finish);
        m.name = name;
        return m;
    }
    return { tri, quad, strip, rod, oval, mesh, surface(x){code=x},count: () => positions.length / 3 };
}

function hull(g, sailing) {
    // Loft the planks between stations. The sheer rises at the stern and prow.
    const stations = [[-25, .26, 4.8], [-22, .62, 3.8], [-17, .86, 3.12],
        [-9, .96, 2.84], [0, 1, 2.72], [10, .95, 2.84], [17, .77, 3.12],
        [22, .4, 4.1], [25, .05, 5.9]];
    const sections=[];
    for(let i=0;i<stations.length-1;i++){
        const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(stations.length-1,i+2)];
        for(const t of [0,1/3,2/3]){
            sections.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*v-a[k]-3*c[k]+d[k])))));
        }
    }
    sections.push(stations.at(-1));
    const w = sailing ? 6.1 : 5.25;
    const rise = sailing ? 1 : .74;
    const bands = [[.58, -.84], [.84, .03], [.97, .54], [1, .59], [.98, .87],
        [1.03, .89], [1.03, 1], [.91, 1], [.91, .82], [0, .82]];
    const shades = [ink, sailing ? lacquer : 0x4e352e, bamboo, sailing ? 0x5e2e22 : ebony,
        gilt, ink, sailing ? vermilion : 0x995329, ebony, 0xb07846];
    for (const side of [-1, 1]) {
        let prev;
        for (const [x, width, h] of sections) {
            const row = bands.map(([a, b]) => [x, b * h * rise, a * side * w * width]);
            if (prev) {
                for (let j = 0; j < row.length - 1; j++) {
                    g.quad(prev[j], row[j], row[j + 1], prev[j + 1], shades[j]);
                }
                g.rod(prev[6], row[6], .098, gilt, .098, 4);
                const seam=(a,b,u)=>between(a,b,u);
                const lift=p=>[p[0],p[1],p[2]+side*.018];
                for(const u of [.426,.89]){
                    let m=lift(seam(prev[1],prev[2],u)),n=lift(seam(row[1],row[2],u));
                    let M=lift(seam(prev[1],prev[2],u+.05)),N=lift(seam(row[1],row[2],u+.05));
                    g.quad(m,n,N,M,0x3a221b);
                }
            }
            if (Math.abs(x) === 25) {
                for (let j = 0; j < row.length - 1; j++) {
                    g.quad(row[j], row[j + 1], [x, row[j + 1][1], 0], [x, row[j][1], 0], ebony);
                }
            }
            prev = row;
        }
        for (let j=1; j<sections.length; ++j) {
            const seam=([x,w0,h],u)=>[x,h*.82*rise+.016,w*w0*u*side];
            const A=sections[j-1],B=sections[j];
            for(let i=0;i<4;i++){
                const lo=i*.227,hi=lo+.219;
                g.quad(seam(A,lo),seam(A,hi),seam(B,hi),seam(B,lo),[0x9b623f,0xb9794e,0x824927,0xa3653a][i]);
            }
            if(j%2===0&&j<sections.length-1){
                const [x,width,h]=B;
                const y=rise*h*.72,z=w*width*side;
                g.rod([x,y,z*.982],[x,y,z+side*.073],.092,gilt,.086,5);
            }
        }
        if(sailing){
            let previous;
            for(const i of [13,15,17,19,21]){
                const [x,width,h]=sections[i];
                const base=[x,rise*h*.93,.92*w*width*side],top=[x,base[1]+1.58,base[2]];
                g.rod(base,top,.092,ebony);
                g.oval(...top,.153,.154,.153,gilt,5,3);
                if(previous){
                    g.rod(previous,top,.091,lacquer);
                    const d=p=>[p[0],p[1]-.69,p[2]];
                    g.rod(d(previous),d(top),.053,bamboo,.053,4);
                }
                previous=top;
            }
        }
    }
    // A pair of mooring bitts with coiled hemp lines at the stern.
    for(let j=0;j<2;j++){
        const x=j?18.6:-21.1;
        const base=(j?2.9:3.36)*rise;
        g.rod([x,base-.43,0],[x,base+1.19,0],.34,ebony,.33,8);
        g.rod([x,base+.86,-.74],[x,base+.86,.74],.19,bamboo);
        for(let k=0;k<3;k++)g.rod([x,base+.145*k,0],[x,base+.145*k+.106,0],.412,0xdeac6c,.418,9);
    }
    g.rod([24.8, -.8, 0], [25.4, 6.2 * rise, 0], .43, ebony, .25);
    for (const x of [-20, -17, 14, 17, 20]) {
        const z = (Math.abs(x) === 20 ? .46 : .66) * w;
        const y = (Math.abs(x) === 20 ? 3.03 : 2.68) * rise;
        g.rod([x, y, -z], [x, y, z], .14, 0x73452b);
    }
}

function lantern(g, x, y, z) {
    g.rod([x, y + 1.6, z], [x, y - 1.6, z], .19, gilt);
    g.surface(-1);
    g.oval(x,y,z,.87,1.15,.87,0xf1461f,12,7);
    g.surface(0);
    for(let i=-2;i<=2;i++){
        const r=.89*Math.sqrt(1-(i*.376/1.15)**2);
        g.rod([x,y+i*.376-.032,z],[x,y+i*.376+.032,z],r,0xa83112,r,12);
    }
    for (const dy of [-1, 1]) g.rod([x, y + dy - .12, z], [x, y + dy + .12, z], .49, gilt);
    g.rod([x, y - 1.1, z], [x, y - 2, z], .11, vermilion, .2);
}

function junk(g, seed) {
    const red = seed % 2 !== 0;
    // Lacquered deckhouse under a curved, tiled canopy.
    for (const side of [-1, 1]) {
        const z = side * 3.65;
        g.surface(-.42);
        g.quad([-17, 2.6, z], [-6, 2.4, z], [-6, 6.94, z], [-17, 6.94, z], 0xe9b974);
        g.surface(0);
        for (let x = -17; x <= -6; x += 1.1) g.rod([x, 2.53, z], [x, 7.2, z], .18, ebony);
        for (const y of [3.6, 5.8, 6.8]) g.rod([-17, y, z], [-6, y, z], .24, lacquer);
        for (let j = 0; j < 3; j++) {
            const roof = k => [-18 + k * 13, 8.12 - j * .43, side * j * 1.55];
            const eave = k => [-18 + k * 13, 8.12 - (j + 1) * .43, side * (j + 1) * 1.55];
            g.quad(roof(0), roof(1), eave(1), eave(0), j % 2 ? 0x2f4746 : 0x243637);
            for (let k = 0; k <= 10; k++) g.rod(roof(k / 10), eave(k / 10), .08, 0x536863, .08, 4);
        }
        g.rod([-18, 6.76, side * 4.65], [-5, 6.76, side * 4.65], .22, 0x3b2721);
        lantern(g, -18, 5.42, side * 4.1);
        // Running rigging.
        g.rod([5.5, 34.3, 0], [22, 4.16, side * 2.3], .086, ebony, .086, 4);
        g.rod([5.5, 30.3, 0], [-20, 3.56, side * 3.9], .068, wood, .068, 4);
        g.rod([5.5, 27, 0], [1, 2.68, side * 5.7], .082, ebony, .082, 4);
        g.oval(21.58, 2.68, side * 2.72, 1.05, .82, .52, silk);
        g.oval(21.84, 2.71, side * 3.04, .52, .51, .32, ink);
    }
    for (const x of [-17, -6]) g.quad([x, 2.4, -3.66], [x, 2.4, 3.66], [x, 7, 3.66], [x, 7, -3.66], 0x723222);
    g.rod([5.5, 2.2, 0], [5.5, 40, 0], .52, wood, .24, 8);
    g.rod([5.5, 38, 0], [5.5, 40.05, 0], .29, gilt);
    g.oval(5.5, 40.3, 0, .56, .56, .56, gilt);
    // Battened sail. Each bowed cloth panel meets the adjacent bamboo spar.
    const ribs = [[-10, 9.5, 11, 7.8], [-12.4, 13.3, 11.5, 11.3], [-14.4, 17.9, 11.6, 14.9],
        [-15, 22.8, 11.5, 18.45], [-14.5, 27.65, 11.12, 22], [-13, 32.4, 10.55, 25.45],
        [-10.4, 36.3, 9.5, 28.8], [-6.3, 39.1, 8.22, 32]];
    const fabric = red ? [0xbb3a1b, 0xd54921, 0xe85e29, 0xf47737, 0xf7884d] :
        [0xcc8f49, 0xe9b36d, 0xf4cc89, 0xffdfa5, 0xffedbf];
    const point = (r, u) => {
        const [ax, ay, bx, by] = ribs[r];
        return [lerp(ax, bx, u), lerp(ay, by, u), .32 + 2.8 * Math.sin(Math.PI * u) - 1.5 * (u - .5)];
    };
    g.surface(1);
    for (let r = 0; r < ribs.length; r++) {
        for (let i = 0; i < 6; i++) {
            const a = point(r, i / 6), b = point(r, (i + 1) / 6);
            const edge = r === 0 || r === ribs.length - 1;
            g.rod(a, b, edge ? .24 : .115, edge ? ebony : red ? 0x772b18 : 0xa36332, edge ? .24 : .115, 4);
            if (r === 0) continue;
            const c = point(r - 1, i / 6), d = point(r - 1, (i + 1) / 6);
            const f = between(a, c, .58), h = between(b, d, .58);
            f[2] += .41;
            h[2] += .41;
            const shade = (i === 0 ? 0 : i === 5 ? 1 : 2) + (r > 3 ? 1 : 0);
            g.quad(a, b, h, f, fabric[shade]);
            g.quad(f, h, d, c, fabric[shade + 1]);
            if (!i) g.rod(a, c, .15, wood);
            if (i === 5) g.rod(b, d, .15, wood);
        }
    }
    g.surface(0);
    const ribbon = batch();
    const path = [[5.5, 39.67], [3.45, 39.7], [.6, 40.6], [-2.25, 40.2], [-5.8, 39.7], [-9, 40.55]];
    for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1], [u, v] = path[i];
        ribbon.quad([x, y, 0], [u, v, 0], [u, v - (5 - i) * .34, 0], [x, y - (6 - i) * .34, 0],
            i % 2 ? vermilion : 0xf45a26);
    }
    const flag = ribbon.mesh('风幡');
    const pos = flag.geometry.attributes.position;
    pos.setUsage(THREE.DynamicDrawUsage);
    const rest = pos.array.slice();
    return { part: flag, tick(t) {
        for (let j = 0; j < rest.length; j += 3) {
            const u = (5.5 - rest[j]) / 14.5;
            const a = u * 8.7 - t * 6 - seed;
            pos.array[j + 1] = rest[j + 1] + .57 * u * Math.cos(a);
            pos.array[j + 2] = 1.47 * u * Math.sin(a);
        }
        pos.needsUpdate = true;
        flag.geometry.computeVertexNormals();
    } };
}

function sampan(g, seed) {
    // Three nested woven hoods, open at each end.
    const arch = (x, r) => Array.from({ length: 17 }, (_, k) => {
        const a = Math.PI * k / 16;
        return [x, 2.18 + 6.14 * r * Math.sin(a), 4.65 * r * Math.cos(a)];
    });
    for (let j = 0; j < 3; j++) {
        const x = -10 + j * 6.64, r = 1 - .035 * j;
        const a = arch(x, r), b = arch(x + 6.64, r);
        g.strip(a, b, [0x1b302f, 0x2e4244, 0x21363b][j]);
        for (let i = 0; i < 16; i++) {
            g.rod(a[i], a[i + 1], .18, 0xb4824b, .18, 4);
            g.rod(b[i], b[i + 1], .14, 0xa6753e, .14, 4);
            g.rod(a[i], b[i], .067, 0x627572, .067, 4);
        }
    }
    for (const side of [-1, 1]) {
        const z = 4.55 * side;
        g.rod([-11.8, 2.86, z], [12.3, 2.86, z], .27, bamboo);
        g.rod([-11.8, 2.39, z], [12.3, 2.39, z], .21, ebony);
    }
    lantern(g, 10.42, 5.15, 2.36);
    g.rod([9.93, 6.99, 2.36], [11.3, 6.99, 2.36], .14, wood);
    // A stern sculler in straw cape and conical bamboo hat.
    const robe = seed % 2 ? 0x235463 : 0x505653;
    for (const side of [-1, 1]) {
        const x = -15.33 + side * .62;
        g.rod([x, 1.84, side * .68], [-15.1, 5.48, side * .49], .44, ink, .52);
    }
    g.rod([-15.18, 3.62, 0], [-15.77, 8.29, -.32], 1.54, robe, .91, 9);
    g.rod([-15.42, 5.65, .21], [-15.8, 8.94, -.43], 1.85, 0x9e6e38, .82, 10);
    for (let j = 0; j < 17; j++) {
        const a = j * TAU / 17, u = Math.sin(a), v = Math.cos(a);
        g.rod([-15.77 + .81 * u, 8.78, -.4 + .81 * v],
            [-15.27 + 1.91 * u, 5.25 + .31 * Math.sin(j * 2.4), .18 + 1.91 * v], .067, bamboo, .135, 4);
    }
    g.oval(-16.15, 9.46, -.47, .86, 1.14, .82, 0xc88357);
    g.rod([-16.16, 9.99, -.48], [-16.19, 11.56, -.49], 2.44, 0xd19b4f, .21, 14);
    g.rod([-16.16, 9.87, -.48], [-16.16, 10.02, -.48], 2.44, 0x6f3c20, 2.44, 14);
    g.rod([-19, 2, -3], [-19, 5.62, -3], .29, ebony);
    const moving = batch();
    // The blade sweeps around the stern pin. Sleeve shoulders stay fixed.
    moving.rod([-27.55, -.3, -6.25], [-14.24, 8.56, -1.2], .26, bamboo, .22);
    moving.rod([-30, -1.92, -7.22], [-25.3, 1.2, -5.42], .66, 0x7a4122, .36);
    const oarCount = moving.count();
    for (const side of [-1, 1]) {
        const hand = side === 1 ? [-14.85, 8.12, -1.44] : [-17.23, 6.6, -2.32];
        moving.rod([-15.88, 8.09, -.46 + side * .84], hand, .56, robe, .38);
        moving.oval(...hand, .42, .42, .42, 0xd49158, 6, 4);
    }
    const sculler = moving.mesh('摇橹');
    const p = sculler.geometry.attributes.position;
    p.setUsage(THREE.DynamicDrawUsage);
    const rest = p.array.slice();
    const pivot = new THREE.Vector3(-19, 5.4, -3);
    const movement = new THREE.Euler(0, 0, 0, 'YXZ');
    const rotation = new THREE.Quaternion(), point = new THREE.Vector3();
    const active = [];
    for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
        const d = Math.min((x + 14.85) ** 2 + (y - 8.12) ** 2 + (z + 1.44) ** 2,
            (x + 17.23) ** 2 + (y - 6.6) ** 2 + (z + 2.32) ** 2);
        if (j < oarCount || d < .48) active.push(j);
    }
    sculler.geometry.boundingSphere = new THREE.Sphere(pivot, 16);
    return { part: sculler, tick(t) {
        const phase = 2.55 * t + seed;
        const yaw = .32 * Math.sin(phase), lift = .064 * Math.sin(2 * phase);
        rotation.setFromEuler(movement.set(0, yaw, lift));
        for (const j of active) {
            point.fromArray(rest, j * 3).sub(pivot).applyQuaternion(rotation).add(pivot);
            p.setXYZ(j, point.x, point.y, point.z);
        }
        p.needsUpdate = true;
        sculler.geometry.computeVertexNormals();
    } };
}

export function createBoat(type = 'sail', seed = 1) {
    const root = new THREE.Group(), deck = new THREE.Group();
    const g = batch();
    const sailing = type === 'sail';
    hull(g, sailing);
    const motion = type==='open'?{part:new THREE.Group(),tick(){}}:sailing ? junk(g, seed) : sampan(g, seed);
    root.name = sailing ? '江上孤帆' : '乌篷渔舟';
    deck.add(g.mesh('船身'), motion.part);
    root.add(deck);
    root.userData.tick = t => {
        const phase = 1.66 * t + 2.37 * seed;
        deck.position.y = .19 * Math.sin(phase);
        deck.rotation.x = .037 * Math.sin(phase * .71);
        deck.rotation.z = .014 * Math.cos(phase);
        motion.tick(t);
    };
    root.userData.tick(0);
    return root;
}

// A crane has white primaries and black trailing secondaries. The black throat
// continues into its outstretched neck. Its legs extend well beyond the tail.
function craneBody(g) {
    const ivory = 0xfff8e4, shadow = 0xd7d9d1;
    g.oval(0, .04, 0, 5.15, 1.72, 1.78, ivory, 10, 7);
    for (let j = -2; j <= 2; j++) {
        g.rod([-2, .18, j * .41], [-6.9 + .31 * Math.abs(j), .23, j * .77],
            .8, j % 2 ? ivory : shadow, .12);
    }
    for (const side of [-1, 1]) {
        const z = side * .56;
        g.rod([-3, -.57, z], [-9.1, -.98, z], .27, ink, .18);
        g.rod([-9.1, -.98, z], [-14.72, -.96, z * 1.23], .18, 0x192322, .133);
        g.oval(-9.1, -.98, z, .38, .25, .26, ink, 6, 4);
        for (const toe of [-1, 1]) {
            g.rod([-14.53, -.96, z * 1.23], [-15.76, -.82, z * 1.23 + .31 * toe], .16, ink, .06);
        }
    }
    g.rod([2.26, .05, 0], [5.9, .57, 0], 1.37, ivory, .69, 9);
    g.rod([5.36, .48, 0], [9.8, 1.47, 0], .68, ink, .52, 9);
    g.rod([9.74, 1.47, 0], [11.91, 1.5, 0], .51, ink, .62, 8);
    g.rod([5.42, .97, 0], [10.21, 1.88, 0], .32, ivory, .23);
    g.oval(12, 1.5, 0, 1.27, .97, .92, ivory, 9, 6);
    g.oval(12.23, 1.22, 0, 1.13, .72, .93, ink);
    g.oval(11.99, 2.24, 0, .99, .42, .84, 0xdd311e);
    for (const side of [-1, 1]) {
        g.oval(12.57, 1.5, .814 * side, .15, .15, .14, 0xf7b948, 6, 4);
    }
    g.rod([12.82, 1.38, 0], [17.3, 1.08, 0], .46, 0xa68b54, .02, 7);
    g.rod([12.95, 1.13, 0], [17.2, 1.08, 0], .21, ink, .035);
}

function craneWings(g) {
    const ivory = 0xfffcee, pearl = 0xe4e8dc;
    const sections = [
        // span, leading edge, trailing edge
        [.72, 3.45, -4.4], [3.9, 3.02, -3.96], [7.3, 3.59, -3.38],
        [10.45, 4.5, -2.48], [12.5, 4.32, -1.73], [14.6, 3.82, -.6]
    ];
    for (const side of [-1, 1]) {
        const point = (x, y, z) => [x, y, side * z];
        let previous;
        for (const [z, head, tail] of sections) {
            const thickness = .68 - .038 * z;
            const row = [
                point(head, .08, z), point(lerp(head, tail, .35), thickness, z),
                point(tail, -.15, z), point(lerp(head, tail, .35), -.51 * thickness, z)
            ];
            if (previous) {
                g.quad(previous[0], previous[1], row[1], row[0], ivory);
                g.quad(previous[1], previous[2], row[2], row[1], 0xf4f4e9);
                g.quad(previous[2], previous[3], row[3], row[2], pearl);
                g.quad(previous[3], previous[0], row[0], row[3], ivory);
            }
            previous = row;
        }
        // Broad dark scallops at the trailing edge of the arm.
        for (let j = 0; j < 10; j++) {
            const z = 1.32 + j * 1.02;
            const x = -4.44 + .19 * z;
            const length = 2.53 + 1.14 * Math.sin(.48 + j * .29);
            const a = point(x + .91, -.11, z - .75), b = point(x + 1.47, -.15, z + .77);
            const c = point(x - length + .44, -.29, z + 1.39), d = point(x - length, -.38, z + .65);
            const e = point(x - length + .28, -.29, z + .08), mid = point(x - 1.44, -.01, z + .52);
            const shade = j % 2 ? ink : 0x293638;
            g.quad(a, b, c, mid, shade);
            g.tri(mid, c, d, 0x203435);
            g.quad(mid, d, e, a, shade);
        }
        // Fingered white primaries leave slots in the silhouette towards the tip.
        for (let j = 0; j < 8; j++) {
            const u = j / 7, x = 4.7 - 7.2 * u, z = 12.61 - 3.39 * u;
            const tipX = 3.97 - 8.8 * u;
            const tipZ = 19.14 - 6.7 * u * u;
            const a = point(x, .04, z), b = point(x - 1.69, -.05, z - .25);
            const c = point(tipX - .96, -.21, tipZ - .86);
            const d = point(tipX - .39, -.17, tipZ);
            const e = point(tipX + .3, -.07, tipZ - 1.3);
            g.quad(a, b, c, e, j % 2 ? ivory : pearl);
            g.tri(c, d, e, ivory);
        }
    }
}

export function createCrane(seed = 1) {
    const root = new THREE.Group(), body = batch(), feathers = batch();
    root.name = '丹顶鹤';
    craneBody(body);
    craneWings(feathers);
    const wings = feathers.mesh('飞羽');
    const pos = wings.geometry.attributes.position;
    pos.setUsage(THREE.DynamicDrawUsage);
    const rest = pos.array.slice();
    wings.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 24);
    root.add(body.mesh('鹤身'), wings);
    // Rotate each section in its parent's frame so that the arm and wingtip
    // stay connected. The wrist leads the tips and recovers before the elbow.
    const phase = (seed * 1.393) % TAU;
    root.userData.tick = t => {
        const a = (4.17 + .12 * Math.cos(phase)) * t + phase;
        const glide = .5 + .5 * Math.sin(.88 * t + phase);
        const amplitude = .1 + .9 * Math.min(1, 1.54 * glide);
        const arm = .1 + .65 * amplitude * Math.sin(a);
        const wrist = .18 + .79 * amplitude * Math.sin(a - .55);
        const tip = -.08 + .9 * amplitude * Math.sin(a - 1.04);
        const s0 = Math.sin(arm), s1 = Math.sin(wrist), s2 = Math.sin(tip);
        const c0 = Math.cos(arm), c1 = Math.cos(wrist), c2 = Math.cos(tip);
        for (let i = 0; i < rest.length; i += 3) {
            const y = rest[i + 1], z = Math.abs(rest[i + 2]), sign = Math.sign(rest[i + 2]);
            const l0 = Math.min(z, 7.3), l1 = Math.max(0, Math.min(z, 12.5) - 7.3), l2 = Math.max(0, z - 12.5);
            const sin = z < 7.3 ? s0 : z < 12.5 ? s1 : s2;
            const cos = z < 7.3 ? c0 : z < 12.5 ? c1 : c2;
            pos.array[i + 1] = y * cos + l0 * s0 + l1 * s1 + l2 * s2;
            pos.array[i + 2] = sign * (l0 * c0 + l1 * c1 + l2 * c2 - y * sin);
        }
        pos.needsUpdate = true;
        wings.geometry.computeVertexNormals();
    };
    root.userData.tick(0);
    return root;
}
