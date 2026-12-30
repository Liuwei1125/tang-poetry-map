const {min,max,atan,tan,PI}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(x,b))
export const mix=(a,b,k)=>a+(b-a)*k
export function ease(v){const x=clamp(v);return x*x*(3-2*x)}
const deg=PI/180
// Integrated smoothstep velocity. Acceleration is zero when leaving a hold,
// at cruising speed and when settling onto the next hold.
export function passage(t,from,to){
 if(t<=from)return 0
 if(t>=to)return 1
 const a=.32,x=(t-from)/(to-from)
 const head=v=>a*v*v*v*(1-.5*v)/(1-a)
 if(x<a)return head(x/a)
 if(x>1-a)return 1-head((1-x)/a)
 return (x-.5*a)/(1-a)
}
// Keep the horizon and focal length fixed. The two approaches end in-place.
export function approach(t,portrait){
 const fire=passage(t,11.4,15.4)
 const arrival=passage(t,21.55,26.45)
 return (.36*fire+.48*arrival)*mix(1,.74,portrait)
}
export function layout(aspect){
 const portrait=ease((1.55-aspect)/1.14)
 const border=clamp(aspect/.47,.7,1)
 const hc=2*atan(tan(deg*18.5)*Math.max(1,1.05/aspect))/deg
 const open=Math.min(79,hc)
 const span=13*aspect*tan(.5*open*deg)
 const boatLeft=-mix(1.73,.11,portrait)
 const bellX=mix(15.7,8.47,portrait)*border
 const bellW=mix(29,16,portrait)*border
 const bridgeX=mix(-18.45,-9.3,portrait)
 const bridgeW=mix(24,15,portrait)
 const mx=mix(-.086,-.053,portrait)
 const my=mix(.173,.242,portrait)
 const skyPitch=mix(.003,.092,portrait)
 const bell=bellX+.083*bellW
 // Keep the original opening composition, including its portrait adaptation.
 return {portrait,span,open,boatLeft,bellX,bellW,bridgeX,bridgeW,mx,my,skyPitch,bell}
}
