varying vec2 st;
varying float nearField;
uniform sampler2D negative,clouds;
uniform vec4 lake;
uniform vec3 source;
uniform vec3 impact;
uniform vec4 plume,brook;
uniform float twilight,flurry,fish;
uniform vec4 weather;
uniform float clockT,life,pulse,gust,wind,night,dawn,aspect,fire,storm;
float sat(float f){return clamp(f,0.,1.);}
float lum(vec3 a){return dot(a,vec3(.226,.694,.08));}
float haze(vec2 uv){
 vec4 a=texture2D(clouds,uv*.00390625);
 vec4 b=texture2D(clouds,(uv*2.3+25.)*.00390625);
 return a.x*.43+b.y*.28+a.z*.18+b.x*.11;
}
void main(){
 vec2 p=vec2(st.x,1.-st.y);
 vec3 col=texture2D(negative,st).rgb;
 float y=lum(col);
 vec2 q=p*vec2(aspect,1.);
 vec2 point=(p-source.xy)*vec2(aspect,1.);
 float l=length(point)/source.z;
 float glow=exp(-l*l*1.32);
 vec2 drift=vec2(clockT*wind*.033,clockT*.048);
 float mist=haze(q*vec2(7.,17.)-drift);
 float broad=haze(q*vec2(13.,29.)-drift*1.53+17.);
 float dist=(1.-smoothstep(.03,.46,nearField));
 float glade=sin(point.x*27.+point.y*9.+mist*4.+.16*clockT);
 float flash=sin(13.1*clockT)+.46*sin(23.*clockT+.27)+.65*sin(6.31*clockT);
 float skylit=sat(1.-length(point)*1.2);
 float shimmer=(mist-.5)*.16+(broad-.5)*.11;
 // Moving volumes of scattered light follow the far contours. The plate is sampled once.
 vec3 sky=mix(vec3(1.,.952,.868),vec3(.43,.61,.78),night);
 float veil=smoothstep(.38,.9,mist*.69+broad*.31)*dist;
 col=mix(col,sky,(1.-y*.74)*veil*(.105+.09*storm));
 col+=col*(.74+nearField)*shimmer*(.82+gust*.85);
 col+=sky*(.017+.019*glade)*skylit*dist*(1.-night*.52);
 col+=sky*glow*(.032+.086*pulse+.028*sin(.58*clockT));
 // Shading follows a foliage mask; never shift the human silhouette.
 float green=smoothstep(-.012,.072,col.g-col.r*.8-col.b*.18)*nearField;
 float shade=haze(q*vec2(77.,49.)-drift*4.);
 col*=1.+green*((.16+.35*gust)*(shade-.52));
 col=mix(col,vec3(.94,.69,.63)*(.45+y*.6),green*weather.x*.24);
 col=mix(col,vec3(.28,.64,.31)*(.22+y),green*weather.y*.54);
 col=mix(col,vec3(.94,.41,.089)*(.13+y),green*weather.z*.84);
 col=mix(col,vec3(.82,.896,.96)*(.72+.3*y),weather.w*(.78*green+.12*nearField));
 // Lanterns are local warm light sources. Cool moonlight stays steady.
 float warmth=smoothstep(.095,.32,col.r-col.b)*smoothstep(.32,.77,y);
 col+=vec3(1.,.58,.23)*fire*((.035*flash+.036*pulse)*warmth+glow*(.032*flash+.075*pulse));
 // A shallow wave field is lit by the projected sky and sun. Three decaying capillary crests follow a tap.
 vec2 f=(p-lake.xy)/max(lake.zw,vec2(.001));
 float wet=(1.-smoothstep(.66,1.02,dot(f,f)))*smoothstep(.03,.14,lake.w);
 float since=max(.0,clockT-impact.z);
 vec2 dv=(p-impact.xy)*vec2(aspect,2.12);
 float r=length(dv);
 float band=r-.116*since;
 float rings=cos(245.*band+sin(22.*r)*1.05)*exp(-850.*band*band-1.06*since)*smoothstep(.01,.14,since);
 if(wet>.0001){
    vec2 plane=q*vec2(81.,498.);
    float T=clockT*(1.+storm*.23);
    float phase=plane.y+2.*sin(plane.x*.5+T)+4.*sin(plane.x*.092-T*.9)+3.3*T;
    float slope=sin(phase)*.52+sin(phase*.69+plane.x*.31-5.*T)*.27+sin(plane.y*2.32-plane.x*.43+4.*T)*.21;
    float crest=smoothstep(.67,.98,slope);
    float reflected=exp(-pow(abs(q.x-source.x*aspect)+.002,2.)*17.);
    col+=wet*((.032+.071*y)*slope*col+sky*crest*(.085+.29*reflected+.038*gust)+rings*vec3(.32,.32,.27));
    col+=wet*vec3(1.,.68,.36)*(reflected*.18*fire)*max(0.,slope);
    // Successive rain impacts are stretched towards the eye by the water plane.
    if(flurry>0. || fish>0.){
       vec2 cell=q*vec2(22.,76.);
       vec3 rnd=texture2D(clouds,(floor(cell)+.5)/256.).xyz;
       vec2 v=fract(cell)-.5+(rnd.yz-.5)*.22;
       float age=fract(clockT*(.67+.57*rnd.z)+rnd.x);
       float ring=length(v)-.39*age;
       float sheen=(1.-smoothstep(.015,.051,abs(ring)))*(1.-age);
       float spray=fish*exp(-length((p-vec2(.63,.779))*vec2(11.,15.)));
       col+=wet*sky*sheen*(.18*flurry+.76*spray)*smoothstep(.24,.41,rnd.z);
    }
 }
 if(plume.w>0.){
    float altitude=(plume.y-p.y)/plume.z;
    if(altitude>0.&&altitude<1.){
       vec2 f=vec2((p.x-plume.x)*aspect,altitude);
       float roll=haze(vec2(f.x*199.,f.y*7.-clockT*.92));
       float width=(.0038+.023*altitude)*plume.z*4.;
       float sway=(.24*sin(5.*altitude-clockT*.48)+.85*(roll-.5))*altitude;
       float across=(f.x-(plume.w>.5?0.:altitude*.025))/width+sway;
       float alpha=(1.-smoothstep(.08,1.27,abs(across)))*smoothstep(0.,.13,altitude)*(1.-smoothstep(.12,1.,altitude));
       col=mix(col,plume.w>.5?vec3(.19,.13,.095):vec3(.81,.85,.88),alpha*(.06+.31*roll));
    }
 }
 if(brook.z>0.){
    float level=(p.y-brook.y)/brook.w;
    float offset=abs(p.x-(brook.x+.056*level*level))/brook.z;
    float spray=haze(q*vec2(88.,39.)-vec2(0.,clockT*10.6));
    col+=vec3(.77,.87,.97)*(.33+.41*pulse)*(spray-.21)*smoothstep(.0,.12,level)*(1.-smoothstep(.86,1.,level))*(1.-smoothstep(.16,1.,offset));
 }
 col=mix(col,col*vec3(.42,.55,.77)+vec3(.008,.009,.026),twilight*(1.-.68*warmth));
 col+=sky*exp(-17.*r-1.39*since)*.22;
 col=mix(col,vec3(.93,.71,.52)*(.36+y),dawn*(.14+.66*dist)*.54);
 col+=sky*dawn*(.05+.06*dist);
 gl_FragColor=vec4(col,1.);
}
