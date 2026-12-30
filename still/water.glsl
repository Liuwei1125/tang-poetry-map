varying vec3 point;
uniform sampler2D wind,mirror;
uniform vec2 pixels;
uniform float t, aperture, impact, opening;
uniform vec4 waves[9];
uniform vec3 moon,torch,fire,farFire,temple,leaf;
vec2 waterNoise(vec2 p){return texture2D(wind,p/256.).rg-.5;}
float sq(float a){return a*a;}
float ribbon(vec3 a, vec3 view, vec2 n,float w){
   vec3 d=a-cameraPosition;
   vec2 u=normalize(d.xz);
   float dist=length(d.xz);
   float dx=dot(vec2(u.y,-u.x),normalize(view.xz));
   float edge=1.-smoothstep(.73,1.,length(view.xz)/dist);
   float halfwidth=(.095/(1.+dist*.06)+.006)*w;
   float spec=exp(-sq((dx+.062*n.x)/halfwidth));
   return edge*spec;
}
void main(){
 vec3 v=point-cameraPosition;
 vec2 p=point.xz;
 float z=length(v);
 vec2 q=mat2(.996,.085,-.085,.996)*p;
 float tide=t*.59;
 float calm=smoothstep(1.,7.,z);
 // Crossing capillary ripples in world metres. Attenuate high frequencies beyond a pixel.
 vec2 a=waterNoise(q*vec2(2.8,5.7)+vec2(-.4*tide,tide*1.3));
 vec2 b=waterNoise(q*vec2(6.,11.)+vec2(.56*tide,-1.94*tide)+a*.82);
 vec2 c=waterNoise(q*vec2(15.,34.)+vec2(tide*-.73,tide*2.87)+b*.72);
 vec2 fine=waterNoise(q*vec2(31.,74.)+vec2(-tide,3.5*tide)+b.xy*.6);
 vec2 n=a*.68+b*.53+c*.29+fine*.19;
 n+=.16*vec2(sin(q.x*4.+q.y*9.-1.9*tide+1.45*b.x),cos(q.y*14.+q.x*3.5+2.6*tide+b.x));
 n*=.46+.31*smoothstep(1.4,5.,z);
 float crest=0.;
 for(int i=0;i<9;i++){
   vec4 k=waves[i];
   float e=t-k.z;
   if(e>.0&&e<5.&&k.w>.0){
      vec2 delta=p-k.xy;
      float r=length(delta);
      float phase=(r-e*(i==0?.196:.51))*(i==0?98.:41.);
      float ring=k.w*exp(-sq((phase+2.)/(7.+e*2.)))*exp(-e*.69)*smoothstep(.0,.23,e);
      float slope=sin(phase)*ring;
      n+=slope*delta/(r+.01);
      crest+=slope;
   }
 }
 if(impact>=0.&&impact<5.){
   vec2 diff=p-temple.xz;
   float front=length(diff)-impact*18.5;
   float br=exp(-sq(front*.49))*exp(-impact*.73);
   n+=normalize(diff)*br*(.6+.58*sin(6.*front));
   crest+=br;
 }
 vec2 uv=gl_FragCoord.xy/pixels;
 uv.y=1.-uv.y;
 float angle=abs(v.y/z);
 float rcp=clamp(.75/aperture,.72,3.1);
 float scale=rcp*(.48+.67*smoothstep(.0,.19,angle))*(.71+.29*calm);
 vec2 duv=n*vec2(.019*pixels.y/pixels.x,.05)*scale;
 vec2 at=clamp(uv+duv,.0005,.9995);
 vec2 blur=vec2(.0001,.0027*scale);
 vec3 reflection=.55*texture2D(mirror,at).rgb+.225*texture2D(mirror,at+blur).rgb+.225*texture2D(mirror,at-blur).rgb;
 vec3 river=vec3(.016,.073,.116)+vec3(.01,.018,.026)*smoothstep(1.,13.,z);
 float fresnel=.32+.63*pow(1.-min(1.,angle),3.);
 vec3 col=mix(river,reflection*vec3(.92,.944,.98),fresnel);
 float flake=smoothstep(.055,.58,n.y+.36*c.x+.18*fine.y);
 float dotMoon=(atan(v.x,-v.z)-moon.x);
 float path=exp(-sq((dotMoon+.076*n.x)/(.023+.076*angle)));
 float moonlight=smoothstep(-.056,.072,moon.y);
 float glints=pow(flake,2.8);
 col+=vec3(.65,.82,.95)*path*(.063+.87*glints)*(.16+.84*moonlight);
 float shine=ribbon(torch,v,n,.85)*(.91+.065*sin(8.4*t)+.052*sin(3.26*t));
 shine+=ribbon(fire,v,n,.68)*.9+ribbon(farFire,v,n,.54)*.62;
 shine+=ribbon(temple,v,n,1.1)*.23;
 col+=vec3(1.,.524,.117)*shine*(.069+1.22*glints);
 col+=vec3(.052,.088,.113)*(.65*flake+n.y*.62+.21*c.y);
 col+=vec3(.26,.31,.351)*(crest*.5+.65*abs(crest))*(.54+flake);
 col*=1.-.82*exp(-sq(length((p-torch.xz-vec2(-.38,0.))*vec2(.49,2.17))));
 col*=1.-.55*exp(-sq(length((p-leaf.xz)*7.)))*exp(-leaf.y*9.);
 col=mix(col,vec3(.255,.37,.48),smoothstep(40.,126.,z)*.70);
 gl_FragColor=vec4(col,1.);
}
