varying vec2 ink,source;
varying vec3 world;
uniform vec4 stream,contact;
uniform float sec,focus;
uniform sampler2D ridge,field;
float f(vec2 p){return texture2D(field,p).g;}
float g(vec2 p){return texture2D(field,p).b;}
void main(){
  vec3 base=texture2D(ridge,ink).rgb;
  float y=source.y;
  float edge=min(source.x,1.-source.x);
  float seed=stream.w;
  float down=(sqrt(.028+y)-.16733)*stream.y;
  // Equal release times at the lip become widely spaced at the foot.
  float birth=down-sec;
  float lane=source.x*stream.x*.0039+seed;
  float bank=(g(vec2(lane*1.3,seed+y*.16))-.5);
  float curl=(f(vec2(lane*.91,birth*.064))-.5);
  lane+=.024*curl*(.4+1.75*y)+.018*bank;
  float threading=f(vec2(lane*3.13,birth*.054));
  float travel=birth+.16*bank;
  float folds=f(vec2(lane*.88,travel*.115+seed));
  float jets=f(vec2(lane*2.47,travel*.214));
  float filaments=texture2D(field,vec2(lane*1.172,travel*.032)).r;
  float turbulent=f(vec2(lane*1.72,travel*.425));
  float mist=g(vec2(lane,travel*.19));
  float detail=(threading-.5)*.92+(folds-.5)*.75+(jets-.5)*.48+(filaments-.5)*.25+(turbulent-.5)*(.32+.39*y);
  float pulse=exp(-pow(length(world.xy-contact.xy)*.33,2.)-pow(abs(sec-contact.w-.21)*2.18,2.));
  float light=dot(base,vec3(.32,.53,.15));
  float wet=smoothstep(.58,.87,light);
  float trim=smoothstep(.0,.16,edge)*smoothstep(0.,.038,y)*(1.-smoothstep(.77,1.,y));
  float energy=.43+detail*.82+.51*(light-.74)+.12*bank+pulse*.17;
  float white=smoothstep(.12,.94,energy);
  vec3 color=mix(vec3(.518,.62,.769),vec3(1.,.985,.968),white);
  color+=vec3(.024,.029,.066)*(1.-white)+.076*mist;
  color=mix(color,vec3(.843,.885,.964),.17*y);
  float opacity=stream.z*(.25+.72*wet)*trim*(.74+.15*focus+.14*pulse);
  gl_FragColor=vec4(color,opacity);
}
