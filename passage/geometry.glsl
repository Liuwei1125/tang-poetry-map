varying vec2 coord;
varying vec3 point;
uniform float t,impact;
uniform int kind;
void main(){
 coord=uv;
 vec3 p=position;
 if(kind==6||kind==7){
    float breeze=.72*sin(t*1.85+uv.x+uv.y*.63)+.16*sin(t*3.87+uv.x*7.);
    float w=kind==6?uv.x*uv.x:uv.y;
    p.x+=w*breeze*(kind==6?.014:.038);
    p.y+=w*breeze*(kind==6?.034:.008);
    p.z+=w*breeze*.09;
  }else if(kind==1||kind==10){
    // Round canopy, recessed passenger, curved waterline.
    float roof=1.-smoothstep(.40,.555,uv.x);
    p.z+=roof*(.865-1.7*pow(abs(uv.y-.42),2.))-.24;
    p.z+=.49*(1.-smoothstep(.271,.385,uv.y))-1.1*pow(abs(uv.x-.48),2.);
   if(kind==10){
       float angle=.078*sin(t*2.76)+.026*sin(t*1.27+.4)+.038;
       vec2 base=vec2(.061,.292);
       vec2 r=(p.xy-base)*vec2(2.6,1.);
       float c=cos(angle),s=sin(angle);
       p.xy=base+mat2(c,s,-s,c)*r/vec2(2.6,1.);
       float d=length((uv-vec2(.562,.666))*vec2(33.,15.));
       p.z+=.036*sqrt(max(.0,1.-d*d))-.075*sin(t*2.)*r.y;
    }else{
       // The free tails of the headcloth trail the wind; the knot stays anchored.
       float k=(1.-smoothstep(.611,.679,uv.x))*smoothstep(.589,.619,uv.x)
          *smoothstep(.575,.639,uv.y)*(1.-smoothstep(.738,.803,uv.y));
       p.y+=k*(.046*sin(t*3.1+uv.x*67.)+.024*cos(t*1.78));
       p.z+=k*(.23*sin(t*2.57+uv.x*34.));
       float breath=smoothstep(.541,.732,uv.x)*(1.-smoothstep(.763,.84,uv.x))*smoothstep(.29,.72,uv.y);
       p.y+=breath*.0048*sin(t*1.65);
    }
 }else if(kind==3||kind==4||kind==5){
    p.z+=sin(uv.x*13.)*.34+.75*pow(abs(uv.x-.5),2.);
    if(kind==3&&impact>.0){
      float k=(1.-smoothstep(.009,.019,abs(uv.x-.582)))*smoothstep(.603,.621,uv.y)*(1.-smoothstep(.66,.692,uv.y));
      p.x+=k*.003*sin(impact*7.34)*exp(-impact*1.86);
    }
  }else if(kind==9){
    p.z+=.063*cos(p.x*5.)+.04*sin(p.y*5.);
 }
 point=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
