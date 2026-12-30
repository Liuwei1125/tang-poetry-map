import * as T from 'three';
// Cross sections follow the contour in the painting. The front half of
// each section bulges forward, the sides round off into a closed back.
// Radius and centre-line depth can vary continuously along a section.
export function carve(parent,material,rows,{origin=[0,0,0],scale=1,depth=1.2,radius=0,axis=1,segments=22,sub=2,surface,back=true}={}){
    const coords=[],vertices=[],indices=[];
    let stride=segments+1;
    for(let row=0;row<=sub*(rows.length-1);row++){
        const a=Math.min(rows.length-2,Math.floor(row/sub)),f=row/sub-a;
        const [h,lo,hi,r=radius,z=depth]=rows[a].map((v,i)=>v*(1-f)+rows[a+1][i]*f);
        const s=(h-rows[0][0])/(rows.at(-1)[0]-rows[0][0]);
        for(let j=0;j<=segments;j++){
            const q=j/segments;
            const phi=back?(q*2-.5)*Math.PI:(q-.5)*Math.PI;
            const u=Math.sin(phi)*.5+.5,round=Math.cos(phi);
            const x=axis?lo+(hi-lo)*u:h,y=axis?h:lo+(hi-lo)*u;
            const dz=surface?surface(x,y,s,u,round):0;
            const d=z-r*round+dz;
            const unit=scale/941;
            vertices.push((x-836)*d*unit-origin[0],(470.5-y)*d*unit-origin[1],-d*scale-origin[2]);
            // Keep the returning edge inside the painted contour.
            coords.push(x/1672,1-y/941);
            if(j&&row){
                const m=row*stride+j;
                indices.push(m-stride-1,m-stride,m,m-stride-1,m,m-1);
            }
        }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));g.setIndex(indices);
    g.computeVertexNormals();
    const m=new T.Mesh(g,material);parent.add(m);return m;
}
export function glaze(kit,paint,amount=1){
    return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...kit.uniforms,ink:{value:paint},amount:{value:amount}},
        vertexShader:`
        varying vec2 vUv;
        varying vec3 vN;
        void main(){
            vN=normalize(normalMatrix*normal);vUv=uv;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader:`
        varying vec2 vUv;
        varying vec3 vN;
        uniform sampler2D ink;
        uniform vec3 climate;
        uniform float amount,time;
        void main(){
            vec3 src=texture2D(ink,vUv).rgb;
            vec3 n=vN*sign(vN.z);
            float rim=pow(1.-min(1.,abs(n.z)),3.);
            float top=.975+.046*dot(n,vec3(.45,.8,.12));
            vec3 reflected=vec3(.99,.72,.44)*(.012*rim+.006*sin(3.*time+vUv.y*6.));
            gl_FragColor=vec4((src*top+reflected)*climate*amount,1.);
            #include <colorspace_fragment>
        }`});
}
export function shadow(parent,at,w,h,color=0x1f1309,opacity=.55){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
        uniforms:{color:{value:new T.Color(color)},opacity:{value:opacity}},transparent:true,depthWrite:false,side:T.DoubleSide,
        vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 q; uniform vec3 color; uniform float opacity;
        void main(){gl_FragColor=vec4(color,opacity*pow(1.-smoothstep(.02,.52,length(q)),1.6));
        #include <colorspace_fragment>
        }`}));
    mesh.position.copy(at);parent.add(mesh);return mesh;
}
export function point(x,y,d){return new T.Vector3((x-836)*d/941,(470.5-y)*d/941,-d)}
