import * as T from 'three'
import {carve} from '../../immersion/carving.js'

// Garment, arms, staff and the two separate ribbons follow the figure's
// contour in the reference frustum. Depth and pleats are in scene units.
export function nearby({scene,dawn,uniforms,grid}){
 const fore=new T.Group()
 fore.name='崖畔'
 scene.add(fore)
 const edge=[[0,558],[58,569],[111,576],[150,625],[178,668],[217,690],[264,711],[314,737],[359,749],[415,773],[451,779],[504,775],[530,773],[557,775],[584,778],[603,775],[623,777],[666,778],[697,776],[729,775],[766,775],[781,780],[808,788],[824,791],[830,842],[843,853],[852,853],[864,862],[866,866],[852,928],[851,941],[901,941]]
 function rim(x){
    let j=1
    while(j<edge.length-1&&edge[j][0]<x)j++
    let [x0,y0]=edge[j-1],[x1,y1]=edge[j]
    return y0+(y1-y0)*(x-x0)/(x1-x0)
 }
 const trees=grid(0,0,895,941,224,207,(x,y)=>{
   // The branch tips come closer to the observer than the scholar.
   if(y<470) return 10.8-.0028*x+.069*Math.sin(.017*x+.041*y)
   const weight=Math.min(1,Math.max(0,(y-559)/172))
   const shelf=13.24-.0052*Math.max(0,540-x)-.009*Math.max(0,y-792)
   return 10.63+weight*(shelf-10.63)
 })
 const pad=trees.attributes.uv
 const heights=Float32Array.from({length:pad.count},(_,j)=>rim(pad.getX(j)*1672))
 trees.setAttribute('crest',new T.BufferAttribute(heights,1))
 const pine=new T.Mesh(trees,new T.ShaderMaterial({
   uniforms:{...uniforms,plate:{value:dawn}},
   transparent:true,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
   varying vec2 p; varying float brim;
   attribute float crest;
   uniform float sec,gust;
   void main(){
     p=vec2(uv.x,1.-uv.y)*vec2(1672.,941.);
     brim=crest;
     vec3 v=position;
     float fine=(1.-smoothstep(380.,520.,p.y))*smoothstep(184.,652.,p.x);
     float tall=smoothstep(581.,760.,p.y)*smoothstep(-11.,48.,crest-p.y);
     float wind=.65*sin(1.48*sec+.009*p.x)+.28*sin(sec*3.1+.071*p.y)+.17*sin(sec*3.78+.09*p.x);
     v.y+=.024*fine*wind*(1.+1.7*gust);
     v.x-=(.012*fine+.031*tall)*wind*(1.+1.7*gust);
     v.z+=.021*fine*sin(sec*1.94+p.y*.04);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   }`,
   fragmentShader:`
   varying vec2 p; varying float brim;
   uniform sampler2D plate;
   void main(){
     float staff=smoothstep(720.,725.,p.x)*(1.-smoothstep(730.,735.,p.x));
     staff*=smoothstep(772.,776.,p.y)*(1.-smoothstep(790.,795.,p.y));
     vec2 st=vec2(p.x/1672.,1.-p.y/941.);
     vec3 c=texture2D(plate,st).rgb;
     if(staff>0.)c=mix(c,texture2D(plate,st-vec2(.008,0.)).rgb,staff);
     float warm=max(c.r,c.g)-c.b;
     float golden=smoothstep(-.025,.045,warm);
     float skyY=90.+.151*p.x;
     float deep=1.-smoothstep(.21,.35,c.b);
     float ink=max(golden,deep)*(1.-smoothstep(.64,.83,c.b));
     if(p.y<skyY)ink=max(ink,1.-smoothstep(.68,.82,c.b));
     float mask=1.-smoothstep(660.,675.,p.x);
     float pine=max(ink,1.-smoothstep(49.,70.,p.x))*mask*(1.-smoothstep(470.,510.,p.y));
     if(p.x>473.&&p.y>421.)pine=0.;
     if(p.y>129.&&p.y<282.){
       float limb=462.+26.*smoothstep(155.,189.,p.y);
       pine*=1.-smoothstep(limb-13.,limb+6.,p.x);

     }
     float key=smoothstep(341.,400.,p.x)*smoothstep(91.,141.,p.y)*(1.-smoothstep(256.,340.,p.y));
     float needle=max(1.-smoothstep(.33,.48,c.b),smoothstep(.036,.123,c.g-c.b)*(1.-smoothstep(.54,.71,c.b)));
     pine*=mix(1.,needle,key);
     if(p.x>512.&&p.y>274.&&p.y<330.)pine=0.;
     if(p.x>565.&&p.y>118.)pine=0.;
     float stone=smoothstep(-1.7,1.3,p.y-brim);
     float brink=864.-.173*max(0.,p.y-870.);
     stone*=1.-smoothstep(brink-3.,brink,p.x);
     float moss=smoothstep(.025,.101,warm)*(1.-smoothstep(459.,516.,p.x))*smoothstep(500.,600.,p.y);
     float alpha=max(max(stone,moss),pine);
     if(p.x<126.&&p.y>=433.)alpha=max(alpha,ink);
     if(alpha<.026)discard;
     gl_FragColor=vec4(c,alpha);
   }`
 }))
 pine.name='老松与岩台'
 pine.renderOrder=35;fore.add(pine)
 const hero=new T.Group();fore.add(hero);hero.name='李白'
 const silk=new T.ShaderMaterial({
   uniforms:{...uniforms,plate:{value:dawn}},
   side:T.DoubleSide,
   vertexShader:`
    varying vec2 st;
    varying vec3 n;
    uniform float sec,gust;
    void main(){
      st=uv;n=normalMatrix*normal;
      vec3 v=position;
      float y=(1.-uv.y)*941.,x=uv.x*1672.;
      float lift=sin(sec*2.47+x*.031)+.47*sin(sec*4.17-y*.057);
      float air=.72+.31*sin(sec*.91)+1.4*gust;
      float stream=(1.-smoothstep(528.,651.,x))*(1.-smoothstep(515.,530.,y));
      float hem=(1.-smoothstep(537.,638.,x))*smoothstep(588.,678.,y);
      float fold=smoothstep(586.,690.,y)*(1.-smoothstep(720.,767.,y))*(1.-smoothstep(677.,707.,x));
      float sleeve=(1.-smoothstep(577.,634.,x))*smoothstep(515.,613.,y)*(1.-smoothstep(616.,665.,y));
      float silk=air*(.72*fold+1.2*hem+.53*sleeve);
      float ribbon=air*stream;
      v.y+=.088*ribbon*lift+.029*silk*sin(sec*2.1+x*.051)+.0042*sin(sec*1.55)*(1.-smoothstep(520.,576.,y));
      v.x+=.019*silk*lift+.019*ribbon*cos(sec*3.+x*.06);
      v.z+=.054*silk*sin(x*.06+sec*2.7)+.112*ribbon*cos(sec*2.37+x*.059);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,
   fragmentShader:`
    varying vec2 st;
    varying vec3 n;
    uniform sampler2D plate;
    void main(){
       vec3 rgb=texture2D(plate,st).rgb;
       vec3 normal=normalize(n);
       float rim=pow(1.-abs(normal.z),3.);
       rgb+=vec3(1.,.78,.52)*rim*.026;
       gl_FragColor=vec4(rgb,1.);
    }`
 })
 function loft(rows,d,r,across=false,pleat=0){
    carve(hero,silk,rows,{axis:across?0:1,depth:d,radius:r,sub:3,segments:r>.1?48:20,
        surface:(x,y,s,u,h)=>pleat*h*(.69*Math.sin(u*21.-2.8*s)+.29*Math.sin(u*34.+5.*s))})
 }
 // A staff planted in the fissure at the edge of the rock.
 loft([[554,734,735],[557,729,735],[559,730,734],[584,729,732],[602,727,731],[640,727,731],[667,728,731],[698,727,730],[724,727,730],[743,725,730],[770,725,728],[789,725,728]],12.98,.024)
 loft([[576,726,728],[583,723,731],[589,723,736],[596,723,734],[599,723,731]],12.91,.037)
 loft([[765,625,646],[773,624,647],[781,624,647],[785,631,644]],12.98,.077)
 loft([[765,663,683],[773,663,688],[779,662,695],[783,662,697],[786,664,682]],12.98,.079)
 // Back of the robe and wind-lifted pleats.
 loft([[556,639,680],[574,640,681],[589,633,686],[614,622,698],[645,611,697],[675,599,695],[703,577,694],[717,561,693],[730,547,691],[736,555,691],[744,566,691],[746,577,691],[751,575,690],[756,578,691],[762,590,690],[767,602,692],[772,621,687],[775,654,674]],12.96,.139,false,.027)
 loft([[519,699,703],[523,694,706],[539,680,698],[559,671,695],[577,664,693],[596,644,687],[611,627,684],[623,610,683],[641,579,682],[660,570,677]],12.99,.087,true,.015)
 loft([[597,628,651],[605,625,655],[616,617,670],[629,612,660],[644,603,645],[655,580,628],[663,571,598]],12.87,.039,true)
 loft([[554,659,662],[563,653,657],[579,650,654],[597,645,650],[616,629,635],[633,603,610],[649,570,589]],12.83,.025,true)
 loft([[580,675,678],[588,666,674],[608,638,650],[630,608,619],[646,581,594],[659,570,581]],12.84,.028,true)
 loft([[482,652,672],[489,648,675],[494,643,682],[506,628,697],[526,619,705],[558,630,699],[565,634,689],[579,634,689]],12.99,.206,false,.019)
 loft([[502,631,634],[516,622,640],[545,609,639],[564,603,637],[581,597,632],[594,586,628],[603,576,626],[614,572,623],[623,577,615],[634,576,607],[643,585,599],[645,590,595]],12.88,.089,false,.021)
 loft([[501,691,693],[508,684,698],[529,684,704],[548,684,713],[562,683,714],[576,682,721],[584,681,725],[592,680,726],[601,678,723],[613,676,718],[626,679,714],[638,684,710],[646,691,704],[647,696,702]],12.86,.092,false,.015)
 // The two silk ties are supported at the knot of the headcloth.
 loft([[526,505,506],[537,499,504],[557,495,500],[581,497,501],[600,494,499],[620,486,491],[641,469,475],[654,457,464]],12.87,.016,true)
 loft([[550,484,486],[564,479,484],[585,478,482],[600,479,483],[619,475,479],[640,467,470],[654,457,462]],12.86,.013,true)
 loft([[431,654,666],[434,649,667],[441,649,670],[446,651,673],[451,647,676],[458,647,678],[467,648,677],[475,651,675],[482,653,673],[488,652,672]],12.91,.13)
 return fore
}
