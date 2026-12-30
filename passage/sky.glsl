varying vec3 ray;
uniform sampler2D tex,wind;
uniform float t;
uniform vec3 moon;
vec2 noise(vec2 p){return texture2D(wind,p/256.).rg;}
float sq(float a){return a*a;}
void main(){
  vec3 s=normalize(ray);
  vec2 st=vec2(atan(s.x,-s.z),asin(s.y));
  vec2 uv=vec2(.50+st.x*.51-.00039*t,.052+st.y*1.41);
  uv.x=1.-abs(mod(uv.x,2.)-1.);
  vec3 sky=texture2D(tex,uv).rgb;
  float mist=exp2(-max(.0,st.y)*9.);
  sky=mix(sky*vec3(.62,.706,.813),vec3(.332,.503,.61),.58*mist);
  sky=mix(sky,vec3(.014,.045,.092),smoothstep(.55,.93,st.y));
  vec2 local=(st-moon.xy)/moon.z;
  float d=length(local);
  float glow=exp(-d*.46);
  float lum=smoothstep(-.045,.09,moon.y);
  sky+=vec3(.247,.228,.166)*glow*lum;
  sky+=vec3(.052,.092,.114)*exp(-length((st-moon.xy)*vec2(5.,3.)));
  if(d<1.9){
    vec2 sep=local+vec2(.15,-.24);
    vec2 cr=noise(sep*4.);
    float maria=dot(cr,vec2(.53,.24))+.21*noise(local*12.).y+.16*noise(local*32.).x;
    float dark=smoothstep(.47,.83,maria);
    vec3 disc=vec3(1.155,1.081,.90)-vec3(.15,.154,.185)*dark-.087*d*d;
    float edge=1.-smoothstep(.976,1.012,d);
    sky=mix(sky,disc,edge*lum);
    sky+=vec3(.21,.175,.12)*exp(-9.*abs(d-1.))*lum;
  }
  // The cloud bank is independent of the descending moon and of the horizon.
  vec2 drift=st*vec2(17.,114.)-vec2(.31*t,.04*t);
  vec2 w=noise(drift);
  float m=w.x*.58+w.y*.25+noise(drift*2.78+w.y).y*.22;
  float veil=smoothstep(.43,.83,m)*.54*exp(-sq((st.y-.137)*6.));
  sky=mix(sky,vec3(.304,.389,.47)+vec3(.41,.38,.33)*glow,veil);
  gl_FragColor=vec4(sky*(.84+.16*lum),1.);
}
