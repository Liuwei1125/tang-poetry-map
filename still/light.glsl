varying vec3 point;
varying vec2 coord;
uniform float t,impact,focus;
uniform int kind;
uniform sampler2D tex,wind;
uniform vec3 grade;
float sq(float s){return s*s;}
float halo(vec2 p,float radius){
 float d=length(p)/radius;
 return .31*exp2(-d*d)+.124*exp2(-.08*d*d)+.065*exp2(-.012*d*d);
}
float f(vec2 p){return texture2D(wind,p/256.).r;}
void main(){
 if(point.y<-.016)discard;
 vec2 uv=coord;
 vec4 sample0=texture2D(tex,uv);
 vec3 src=sample0.rgb;
 float dist=length(point-cameraPosition);
 float warm=clamp(2.25*(src.r-src.b)-.13,0.,1.);
 float ember=smoothstep(10.7,12.75,focus)*(1.-smoothstep(14.3,17.,focus));
 float chime=smoothstep(15.5,19.5,focus)*(1.-smoothstep(22.,28.,focus));
 float light=.92+.038*sin(t*5.6+point.x*.25)+.021*sin(t*8.43)+.035*sin(t*2.1-point.y);
 float vapor=exp2(-sq(point.y*.91));
 vec3 gold=vec3(1.,.47,.094);
 // Distant layers lose contrast through the rising vapour.
 float depth=smoothstep(3.,105.,dist);
 float fog=1.-exp(-max(dist-9.,.0)*.008);
 if(kind==3)fog*=.74;
 vec3 col=src*mix(grade,vec3(.996,.96,.86)*light,warm);
 float emission=0.;
 if(kind==1 || kind==10){
    vec2 wick=vec2(.562,.669);
    vec2 orb=(uv-wick)*vec2(33.,14.);
    bool lamp=dot(orb,orb)<1.02||(abs(uv.x-.561)<.013&&uv.y>.504&&uv.y<.79);
    if(kind==10){
       if(!lamp||sample0.a<.045)discard;
       gl_FragColor=vec4(src*vec3(1.1,1.046,.968)*(.26+.86*light)*sample0.a,sample0.a);
       return;
    }
    if(lamp)sample0.a=0.;
    vec2 l=(uv-vec2(.562,.668))*vec2(2.6,1.);
    emission=halo(l,.108)*light*1.13;
    col=src*mix(grade,vec3(1.,.90,.86)*light,smoothstep(.13,.38,src.r-src.b));
    col+=gold*max(.0,light-.78)*exp2(-dot(l,l)*4.)*.33;
    col*=.79+.21*smoothstep(.0,.26,point.y);
 }else if(kind==2){
    float heat=.75+.21*sin(point.x*6.+t*7.)+.17*cos(point.y*19.-t*15.);
    emission=halo((uv-vec2(.168,.45))*vec2(3.,1.),.167)*heat*(1.+ember*.67);
    col+=gold*warm*heat*.18;
 }else if(kind==3){
    float flash=impact<.0?.0:exp(-impact*1.22);
    vec2 tower=(uv-vec2(.583,.648))*vec2(2.75,1.);
    emission=halo(tower,.024)*(.34+chime*.67+flash*1.58);
    emission+=halo((uv-vec2(.476,.312))*vec2(2.75,1.),.065)*.34;
    emission+=halo((uv-vec2(.119,.326))*vec2(2.75,1.),.026)*.45;
 }else if(kind==4){
    emission=halo((uv-vec2(.127,.46))*vec2(3.,1.),.034)*light;
    sample0.a*=smoothstep(.0,.11,min(uv.x,1.-uv.x));
 }else if(kind==5){
    sample0.a*=smoothstep(.0,.084,min(uv.x,1.-uv.x));
 }else if(kind==6){
    col=src*grade;
    col.g+=src.r*.066;
    col+=.046*max(.0,src.r-.21)*vec3(.92,.62,.49);
 }else if(kind==7){
    col=src*grade;
 }else if(kind==8){
    vec2 q=point.xy*vec2(.149,.686)-vec2(t*.26,t*.035);
    float l=f(q)*.56+.27*f(q*2.35+t*.067)+.17*f(q*5.72);
    float cover=smoothstep(.21,.79,l)*sin(uv.y*3.141593)*smoothstep(.0,.24,min(uv.x,1.-uv.x));
    gl_FragColor=vec4(grade*cover*.38,cover*.38);return;
 }else if(kind==9){
    col=src*grade;
    col+=vec3(.095,.075,.052)*pow(sample0.r,3.);
 }
 if(kind<6){
    float smoke=f(point.xy*vec2(.28,1.)-.15*t);
    fog+=vapor*smoothstep(6.,45.,dist)*(.138+.21*smoke);
    vec3 haze=mix(vec3(.138,.246,.348),vec3(.235,.355,.456),depth);
    col=mix(col,haze,clamp(fog*(1.-.53*warm),.0,.94));
    col+=gold*warm*light*.11;
 }
 vec2 edge=min(uv,1.-uv);
 emission*=smoothstep(.0,.14,min(edge.y,edge.x*1.7));
 float a=sample0.a;
 if(a<.04 && emission<.001)discard;
 // Premultiplied radiance lets the lamps bloom into the surrounding air.
 gl_FragColor=vec4(col*a+gold*emission*(1.-.42*depth),a);
}
