import * as T from 'three'
const {sin,cos,PI,abs}=Math
export function flight(scene,d,aspect,flat,rand){
 const kind=d.bird
 if(!kind)return ()=>{}
 const pale=['egret','crane'].includes(kind), long=pale||kind==='goose',insect=['bee','butterfly','dragonfly'].includes(kind)
 const number=insect?kind==='bee'?3:2:kind==='goose'?7:pale?2:3
 const ink=kind==='butterfly'?0xf6be59:kind==='bee'?0xd29f4f:kind==='dragonfly'?0x6a997f:pale?0xfaf7e8:0x252a32
 const animals=[]
 for(let i=0;i<number;i++){
   const parent=new T.Group();scene.add(parent)
   const mat=new T.MeshBasicMaterial({color:ink,side:T.DoubleSide})
   const wing=new T.MeshBasicMaterial({color:kind==='bee'?0xfffbe5:ink,side:T.DoubleSide,transparent:insect,opacity:insect?.84:1})
   const ball=(x,y,z,l,h,w,m=mat)=>{
      const body=new T.Mesh(new T.SphereGeometry(1,10,7),m)
      body.scale.set(l,h,w);body.position.set(x,y,z);parent.add(body);return body
   }
   ball(0,0,0,.36,.094,.1)
   ball(.29+(long?.35:0),.055,0,.109,.079,.07)
   if(long)ball(.4,.036,0,.25,.037,.038).rotation.z=.1
   if(!insect){
     ball(.41+(long?.35:0),.045,0,.103,.024,.029,new T.MeshBasicMaterial({color:pale?0xb38b36:0x261e15}))
     for(const sign of [-1,1])ball(-.34,-.01,.07*sign,.216,.021,.04).rotation.y=sign*.32
   }
   const joints=[]
   for(const side of [-1,1]){
      const joint=new T.Group(),elbow=new T.Group()
      parent.add(joint);joint.add(elbow);joints.push([joint,elbow])
      elbow.position.set(.07,.03,.48*side)
      const section=(group,arr)=>{
        const pos=[],idx=[]
        for(const [j,[x,y,z,length]] of arr.entries()){
          pos.push(x,y,z*side,x-length,y,z*side)
          if(j){const k=2*j;idx.push(k-2,k-1,k,k,k-1,k+1)}
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
        group.add(new T.Mesh(g,wing))
      }
      section(joint,[[.14,0,.03,.29],[.22,.06,.27,insect?.51:.32],[.23,.03,.48,insect?.61:.29]])
      section(elbow,[[.16,0,0,insect?.61:.29],[.06,.03,.23,insect?.46:.26],[-.05,0,.4,insect?.29:.13],[-.23,-.07,.56,.014]])
   }
   animals.push({parent,joints,phase:rand()*6,index:i})
 }
 return (t,clock)=>{
  for(const {parent,joints,phase,index:i} of animals){
    const a=(t-i*.23)/(insect?8.4:11)
    parent.visible=a>0&&a<1
    if(!parent.visible)continue
    const flock=i%2?-1:1
    const u=insect?d.x+.21*sin(a*5+phase)*.6+.018*cos(4*t):d.wind>0?- .08+1.18*a:1.08-1.18*a
    const v=insect?d.y-.05+.09*cos(5*a+phase)+.026*sin(t*4.1+phase):.25+.024*i*flock+.105*cos(5*a+phase*.28)+.009*sin(6*t+phase)
    const z=flat?6.8:insect?2.91+.3*cos(5*a+phase):7.91+1.87*cos(5*a)+.45*i
    parent.position.set((u-.5)*aspect*z,(.5-v)*z,-z)
    parent.rotation.set(.3+.52*sin(a*PI*3+phase),insect?phase+a*5:d.wind>0?.27:PI-.27,.08*sin(t*2.3+phase))
    const flap=clock*(insect?31:long?12:23)+phase
    const amp=long?.55:insect?1.2:.74+.24*sin(t*1.9)
    for(let j=0;j<2;j++){
      const [shoulder,fore]=joints[j],sign=j?1:-1
      shoulder.rotation.x=-sign*(.24+amp*sin(flap))
      fore.rotation.x=-sign*(-.34+amp*.58*sin(flap-1.17))
    }
    parent.scale.setScalar(z*(insect?.009:long?.018:.013)*Math.min(1,14*a,11*(1-a)))
  }
 }
}
