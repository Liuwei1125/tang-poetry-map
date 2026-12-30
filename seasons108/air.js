import * as T from 'three'
const kinds=['mote','pollen','dust','firefly','star','snow','rain','peach','maple','mist','foam','willow','ash','spray']
const tally=[73,125,200,45,142,675,1130,78,43,46,430,102,190,510]
const sizes=[.0028,.0026,.0038,.0065,.0024,.0034,.001,.0083,.0095,.046,.0023,.004,.0037,.0037]
const tones=['ffe6b3','ffdd83','ffda92','f4ff60','cce6ff','f6fdff','c4e1ee','ffabc2','bf4a16','e1ebf4','e7f6ff','bcdb7a','ecc893','ddf4ff']
const vertex=`
attribute vec4 rnd;
attribute vec3 birth;
uniform float clockT,speed,aspect,gust,life,pulse,split,diameter,symbol,weatherSnow,flurry;
uniform vec3 impact;
uniform vec2 focus;
varying vec2 q;
varying float alpha,kind,seed;
void main(){
 kind=symbol;
 float t=clockT;
 seed=birth.x;
 vec2 point=rnd.xy;
 float z=rnd.z,w=rnd.w;
 float a=birth.x*6.283,b=sin(t*.72+a);
 if(weatherSnow>.0&&birth.y<weatherSnow)kind=5.;
 float scale=diameter*(.42+1.5*w*w);
 float h=1.,angle=0.;
 float opacity=.5+.23*b;
 float wind=speed*.004*(.46+z);
 float fall=fract(rnd.y+life*(.67+.71*w));
 if(kind==4.){
   point.y*=.44;scale*=1.3;opacity=.25+.56*pow(.5+.5*sin(a+1.36*t),4.);
 }else if(kind==3.){
   point.x+=.029*sin(.81*t+a);
   point.y=.73+rnd.y*.23+.073*cos(t*.62+a);
   opacity=.05+.87*pow(.5+.5*sin(a+t*1.61),3.);
 }else if(kind==5.||kind==6.||kind==7.||kind==8.||kind==11.||kind==12.){
   point.x=fract(point.x+wind*t+.024*b+.013*sin(a+t*2.1));
   point.y=fall*1.2-.1;
   angle=t*(.65+z*2.)+a;
   if(kind==6.){
     point.x=fract(rnd.x+speed*t*.044);
     angle=speed*.036;h=11.+9.*w;scale*=.56;opacity=(.115+.17*z)*flurry;
   }else if(kind==5.){
     scale=.0012+.0034*w*w;opacity=.4+.42*z;
   }else{
     point.x+=.027*sin(fall*11.+a);
     point.y+=.018*cos(2.*a+t*2.);
     opacity=.5+.41*z;
     h=.21+abs(sin(t*2.7+a))*.84;
     if(kind==11.)h*=.45;
     if(kind==12.)opacity*=.63;
   }
 }else if(kind==9.){
    point.y=.23+point.y*.4+.035*b;h=.32;
    point.x=fract(point.x+wind*t*.52);opacity=.055+.023*b;
    scale*=2.;
 }else if(kind==13.){
    point.x=.13+.58*rnd.x-.114*fall;
    point.y=.49-.18*rnd.x-.04*cos(rnd.x*5.)-(.14+.19*pulse)*fall*(1.-fall)*w+.212*fall*fall;
    opacity=sin(fall*3.14159)*(.41+.32*pulse);h=1.7;angle=-.42;
 }else if(kind==10.){
    point.x=.534+.02*fall+.061*fall*fall+.03*(point.x-.5)*(1.+fall);
    point.y=.2+.81*fall*fall;
    h=2.+fall*3.;angle=.17;opacity=.31*sin(fall*3.142);
 }else{
    point.x=fract(rnd.x+wind*t*.46+.019*sin(t+a));
    point.y=fract(point.y-.007*t+.023*b);
    if(kind==2.)point.y=.59+.45*point.y;
    opacity*=.72;
 }
 // A gust at the featured line; the particles settle independently of the camera.
 if(kind!=4.&&kind!=6.&&kind!=10.&&kind!=13.)point+=vec2(speed*.008*b,-.044*w)*pulse;
 float e=t-impact.z;
 if(birth.z<.16&&e<3.25){
    point=impact.xy+vec2(cos(a)*.088,sin(a)*.15)*sqrt(max(0.,e))*(.36+w)+vec2(wind*e,-.18*e+.081*e*e);
    scale=clamp(scale*1.55,.0023,.011);opacity=1.-smoothstep(.4,3.25,e);
    if(kind==6.||kind==9.||kind==10.){h=1.;kind=5.;scale=.0025;}
    z=.99;
 }
 float d=mix(6.76,1.72+6.45*(1.-z),split);
 vec2 contact=(point-.5)*vec2(aspect,-1.);
 vec2 pix=position.xy*scale*vec2(1.,h)*(.65+.78*z);
 pix=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*pix;
 alpha=opacity*smoothstep(0.,.05,min(point.x,1.-point.x))*smoothstep(0.,.036,min(point.y,1.-point.y));
 q=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4((contact+pix)*d,-d,1.);
}
`
const fragment=`
varying vec2 q;
varying float alpha,kind,seed;
uniform vec3 tint;
void main(){
 float l=length(q);
 float fade=1.-smoothstep(.05,1.,l);
 vec3 c=tint;
 if(kind==3.||kind==4.){fade=.65*fade*fade+.48*(1.-smoothstep(.05,.34,l));c+=.34*fade;}
 if(kind==5.){c=vec3(.94,.971,1.);fade=1.-smoothstep(.23,.95,l);}
 if(kind==7.||kind==8.||kind==11.){
    vec2 a=q;
    float theta=atan(a.y,a.x);
    float m=l;
    if(kind==7.)m+=.12*cos(theta)+.25*exp(-76.*theta*theta)+.2*abs(a.y);
    if(kind==8.)m+=.23*abs(sin(3.5*theta))+.14*sin(15.*theta);
    if(kind==11.)m+=.39*abs(a.y);
    fade=1.-smoothstep(.72,.9,m);
    c=mix(c,vec3(1.,.969,.898),(.21+.55*seed+.13*a.y)*(kind==8.?.44:1.));
    c*=.93+.1*a.y+.05*sin(7.*a.y);
 }
 if(kind==9.)fade*=fade;
 gl_FragColor=vec4(c,alpha*fade);
}
`
export function air(scene,d,rand,uniforms){
 const index=kinds.indexOf(d.kind)
 if(index<0)throw Error('未知粒子 '+d.kind)
 const speed=[.026,.04,.038,.04,.001,.124,.72,.091,.109,.03,.49,.071,.065,.58][index]
 const count=Math.max(tally[index],460)
 const plane=new T.PlaneGeometry(2,2)
 const geo=new T.InstancedBufferGeometry()
 geo.index=plane.index;geo.setAttribute('position',plane.attributes.position)
 for(const [name,n] of [['rnd',4],['birth',3]])geo.setAttribute(name,new T.InstancedBufferAttribute(Float32Array.from({length:count*n},rand),n))
 const tint=new T.Color('#'+tones[index]).convertLinearToSRGB()
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{...uniforms,diameter:{value:sizes[index]},symbol:{value:index},speed:{value:d.wind},focus:{value:new T.Vector2(d.x,d.y)},tint:{value:tint},weatherSnow:{value:0}}})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3
 scene.add(mesh);plane.dispose()
 return (clock,flow,winter)=>{
    uniforms.life.value=flow*speed
    geo.instanceCount=Math.round(tally[index]+(count-tally[index])*winter)
    mat.uniforms.weatherSnow.value=winter
 }
}
