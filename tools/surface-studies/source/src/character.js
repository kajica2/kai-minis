import {refine} from './refine.js'
// Hand-built faceted portrait. The singer faces local +Z. All positions are
// real object-space points. Studio scenery never enters this geometry.
import {Vector3,BufferGeometry,BufferAttribute,Mesh} from 'three'
const {PI,cos,sin}=Math,TAU=2*PI
const V=a=>new Vector3(...a)
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)
const skin=['e5b092','b5776c','e0a88b','f0c5a1','d3997d','a86756','efc49d','c68d7d']
const cheek=['ac685f','d59980','eba486','d9a08c','ad7265','94544e','facdac','c28976']
const shadow=['93483f','7f413f','be735b','88473f','57353d','5d3644','bd7e69']
const dark=['181626','293147','161823','0b0f1a','333041','211e29','0c1828']
const navy=['102347','101727','283860','101421','162338','263145','192645','263657']
const lapel=['465578','344265','222f4e','1d345d','12223d','222d41','354974']
const blue=['142961','244598','223866','142651','253e73','3f66a8','10213c']
const brass=['cc9c68','ffdfae','bc8662','e8ba89','735046','f0cda9']
const red=['c23224','ed4629','902429','a9281c','ca2620','f14c32']
const silver=['bdc6d6','ead4b5','8f9bbf','ffedc8','9398a8','5e6f87']
const ink='0a101c',wine='731a26',cream='ffdfb3',pearl='ecd1b0'
const swatches=[
  [[26,152],[65,129],[74,198]],[[128,144],[171,152],[161,205]],
  [[414,142],[431,179],[465,178]],[[236,73],[250,90],[263,99]],
  [[89,199],[106,83],[123,122]],[[461,35],[478,8],[503,22]],
  [[89,200],[119,166],[118,135]],[[440,208],[456,205],[418,233]]
]
const pick=(p,i)=>Array.isArray(p)?p[Math.abs(i)%p.length]:p
const add=(v,w)=>v.map((e,i)=>e+w[i])
function armBasis(start,end){
  const axis=V(end).sub(V(start)).normalize()
  const a=(Math.abs(axis.y)<.86?new Vector3(0,1,0):new Vector3(1,0,0))
  const b=axis.clone().cross(a).normalize()
  a.crossVectors(b,axis).normalize()
  return [a,b]
}
export function sculpture(){
  const faces=[]
  let seed=321,part='Head'
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const tri=(a,b,c,p,metal=0)=>{
    const n=V(b).sub(V(a)).cross(V(c).sub(V(a)))
    if(n.lengthSq()<1e-12)return
    const mat=pick(p,Math.floor(random()*p.length))
    const swatch=swatches[Math.floor(random()*swatches.length)]
    const tex=swatch.map(([x,y])=>[x/625,1-y/500])
    faces.push({part,points:[a,b,c],tone:rgb(mat),metal,tex,normal:n.normalize().toArray()})
  }
  const quad=(a,b,c,d,p,m=0,q=p)=>{tri(a,b,c,p,m);tri(a,c,d,q,m)}
  function fan(ring,center,p,m=0){
    for(let i=0;i<ring.length;i++)tri(ring[i],ring[(i+1)%ring.length],center,p,m)
  }
  function wrap(ra,rb,p,m=0){
    for(let i=0;i<ra.length;i++){
      let j=(i+1)%ra.length
      const paint=typeof p==='function'?p(i):p
      if(i%2)quad(ra[i],ra[j],rb[j],rb[i],paint,m)
      else quad(ra[j],rb[j],rb[i],ra[i],paint,m)
    }
  }
  function band(A,B,r,s,n,p,m=0,caps=true,phase=0){
    const [a,b]=armBasis(A,B)
    const ring=(o,rad)=>Array.from({length:n},(_,i)=>{
      const u=phase+i*TAU/n,R=typeof rad==='number'?[rad,rad]:rad
      return V(o).addScaledVector(a,cos(u)*R[0]).addScaledVector(b,sin(u)*R[1]).toArray()
    })
    const l=ring(A,r),h=ring(B,s)
    wrap(l,h,p,m)
    if(caps){fan(l,A,p,m);fan(h,B,p,m)}
    return [l,h]
  }
  function hull(rows,p,m=0){
    const center=a=>V(a[0]).set(0,0,0).add(a.reduce((s,b)=>s.add(V(b)),new Vector3())).divideScalar(a.length).toArray()
    const color=i=>typeof p==='function'?p(i):p
    for(let j=0;j<rows.length-1;j++)wrap(rows[j],rows[j+1],color(j),m)
    fan(rows[0],center(rows[0]),color(0),m)
    fan(rows.at(-1),center(rows.at(-1)),color(rows.length-2),m)
  }
  function ellipse(x,y,z,rx,rz,n=12,dy=0,phase=0){
    return Array.from({length:n},(_,i)=>{const f=phase+TAU*i/n;return [x+rx*sin(f),y+dy*cos(f),z+rz*cos(f)]})
  }
  const neck=[ellipse(0,-.88,-.06,.79,.69),ellipse(0,-.08,-.14,.63,.62),ellipse(0,.86,-.07,.75,.80)]
  part='Neck';hull(neck,shadow)
  part='Face'
  // From the centerline to each temple, past the ear and around the occiput.
  // Staggered rows define chin, jaw, cheekbone, brow and cranium.
  const rows=[
    [[0,.025,.86],[.25,.04,.83],[.49,.105,.68],[.67,.21,.41],[.77,.32,.07],[.67,.39,-.40],[.41,.46,-.72],[0,.49,-.81]],
    [[0,.28,1.08],[.35,.28,1.00],[.55,.32,.80],[.79,.44,.48],[.89,.62,.00],[.78,.69,-.52],[.46,.66,-.84],[0,.70,-.94]],
    [[0,.58,1.04],[.36,.59,.99],[.61,.63,.84],[.86,.73,.47],[.94,.95,-.01],[.89,1,-.56],[.52,.99,-.93],[0,1,-1.05]],
    [[0,.97,1.04],[.28,.96,1.01],[.66,1.07,.96],[.97,1.16,.59],[1.02,1.30,.02],[.97,1.32,-.53],[.62,1.37,-.94],[0,1.42,-1.10]],
    [[0,1.39,1.04],[.37,1.36,.96],[.72,1.34,.85],[.94,1.49,.59],[1.05,1.55,.04],[1.01,1.65,-.48],[.63,1.70,-.96],[0,1.72,-1.09]],
    [[0,1.75,1.08],[.34,1.75,1.07],[.72,1.76,.92],[.95,1.78,.56],[1.06,1.82,.10],[1,1.88,-.43],[.64,1.97,-.87],[0,2,-1.02]],
    [[0,2.19,1],[.33,2.22,.98],[.70,2.23,.88],[.92,2.13,.57],[1.02,2.14,.12],[.91,2.17,-.5],[.58,2.21,-.81],[0,2.27,-.88]],
    [[0,2.52,.70],[.28,2.51,.69],[.56,2.45,.61],[.79,2.40,.38],[.87,2.36,.02],[.77,2.43,-.34],[.44,2.51,-.58],[0,2.56,-.65]]
  ]
  for(const sign of [-1,1]){
    const mirror=a=>[sign*a[0],a[1],a[2]]
    const half=rows.map(a=>a.map(mirror))
    for(let j=0;j<half.length-1;j++)for(let i=0;i<7;i++){
      const a=half[j][i],b=half[j][i+1],c=half[j+1][i+1],d=half[j+1][i]
      let p=i>3&&j>1?dark:j===0?shadow:j===1?cheek:j===4?skin:j===2&&i===2?skin:cheek
      if((j===5||j===6)&&i<4)p=skin
      if(j===6||j===5&&i>=3)p=dark
      if(j===3&&i<3)p=shadow
      if((j+i)%2)quad(a,b,c,d,p);else quad(d,a,b,c,p)
    }
    for(let i=0;i<7;i++){
      tri(half[0][i],half[0][i+1],[0,.23,.05],shadow)
      tri(half[7][i],half[7][i+1],[0,2.69,.03],dark)
    }
    // Sculpted alae, nose tip, center ridge and nostrils.
    const [brow,ridge,tip,wing,nostril,base,side,fold]=[
      [0,1.65,1.11],[0,1.24,1.32],[0,.97,1.53],[.236,.925,1.24],
      [.13,.858,1.27],[0,.845,1.15],[.145,1.3,1.03],[.252,.91,.97]].map(mirror)
    tri(brow,ridge,side,skin);tri(ridge,tip,wing,sign>0?'eab092':'f6cc9e')
    tri(ridge,wing,side,sign>0?'b86e55':'d69072');tri(side,wing,fold,cheek)
    tri(wing,nostril,tip,'66343b');tri(tip,nostril,base,'ac6252')
    tri(wing,fold,base,shadow);tri(nostril,base,wing,'482433')
    tri(wing,mirror([.16,.90,1.377]),mirror([.08,.884,1.33]),'361d2e')
    // Form the cupid's bow and two slightly parted lips.
    const [m0,m1,m2,m3,m4,m5,m6,m7,m8,m9]=[
      [0,.74,1.066],[.13,.763,1.055],[.368,.615,1.008],[.17,.667,1.176],
      [0,.66,1.212],[0,.532,1.185],[.21,.548,1.13],[0,.495,1.205],
      [0,.433,1.077],[.245,.485,1.054]].map(mirror)
    tri(m0,m1,m4,'8e2a32');tri(m1,m3,m4,'cf342b');tri(m1,m2,m3,'b3392d')
    quad(m4,m3,m6,m5,'1b101c');tri(m3,m2,m6,'2b141e')
    tri(m5,m6,m7,'fa6542');tri(m6,m2,m9,'9a2a2d');quad(m7,m6,m9,m8,'b83f36',0,'e04733')
    tri(m8,m9,mirror([.13,.395,1.09]),'5a2f32')
    // Helix and concha modelled on both sides.
    const ear=[[.968,1.29,.15],[1.087,1.46,.093],[1.204,1.43,-.097],[1.25,1.29,-.2],[1.225,1.06,-.23],[1.163,.83,-.109],[1.062,.76,.04],[.98,.90,.14]].map(mirror)
    const inner=ear.map(([x,y,z])=>[x*.72+sign*.342,1.112+(y-1.112)*.73,z*.75])
    wrap(ear,inner,skin);fan(inner,mirror([1.088,1.12,.04]),['7e2d30','993b36','541f2d','b64436'])
    fan(ear,mirror([.945,1.10,-.19]),shadow)
    tri(...[[1.16,1.29,.062],[1.16,1.03,.04],[1.2,1.12,-.066]].map(mirror),'e28c6f')
  }
  // Swept, angled silhouette with short faceted sides and a raised front.
  part='Hair'
  const hairline=[[0,2.19,1.04],[.54,2.22,.99],[.91,2.01,.71],[1.02,1.59,.39],[1.094,1.50,-.06],[.921,.94,-.58],[.59,.84,-.96],[0,.81,-1.04],[-.59,.84,-.96],[-.921,.94,-.58],[-1.094,1.50,-.06],[-1.03,1.57,.4],[-.92,1.98,.68],[-.59,2.20,1.01]]
  for(const p of hairline){p[0]*=1.047;p[2]*=1.054}
  const hair2=ellipse(0,2.28,-.03,1.126,1.21,14,.15)
  const hair3=ellipse(-.086,2.62,.085,.87,.93,14,.13)
  hair3[0]=[-.16,2.857,1.24];hair3[1]=[.41,2.78,1.14];hair3[13]=[-.67,2.76,1.03]
  const hair4=ellipse(-.12,2.805,.32,.58,.625,14,.07)
  wrap(hairline,hair2,dark);wrap(hair2,hair3,['141421','151b2b','1b243b','0a101c','26324c','232233'])
  wrap(hair3,hair4,dark);fan(hair4,[-.145,2.915,.436],dark)
  part='Sunglasses'
  for(let sign of [-1,1]){
    const mirror=a=>[sign*a[0],a[1],a[2]]
    const frame=[[.075,1.69,1.215],[.44,1.766,1.206],[.955,1.749,.94],[1.004,1.637,.866],
      [.89,1.264,.884],[.658,1.163,1.052],[.35,1.151,1.177],[.183,1.255,1.215],[.084,1.520,1.245]].map(mirror)
    const lens=frame.map(([x,y,z])=>[x*.83+sign*.089,1.458+(y-1.458)*.80,z+.048])
    const rear=frame.map(p=>add(p,[0,0,-.092]))
    wrap(rear,frame,ink,.29);wrap(frame,lens,['11131c','131623','090c14','263044'],.27)
    const mid=mirror([.525,1.498,1.212])
    const tint=['172338','263959','111a35','080f22','0c1120','0a0d18','121832','1b315e','0f1428']
    lens.forEach((v,i)=>tri(v,lens[(i+1)%9],mid,tint[i],.62))
    fan(rear,mirror([.52,1.48,1.035]),ink)
    const glint=lens.map(([x,y,z])=>[x,y+.004,z+.019])
    tri(glint[1],glint[2],mirror([.478,1.65,1.232]),'547197',.5)
    tri(glint[6],mirror([.463,1.284,1.233]),mirror([.431,1.404,1.24]),'244a98',.3)
    band(mirror([.93,1.66,.89]),mirror([1.103,1.49,-.087]),[.081,.062],[.055,.047],6,ink,.25)
    band(mirror([1.104,1.49,-.088]),mirror([1.074,1.25,-.249]),.056,.033,6,dark,.15)
    band(mirror([1.017,1.67,.866]),mirror([1.031,1.656,.755]),.036,.039,6,brass,.44)
  }
  band([-.178,1.576,1.232],[.178,1.576,1.232],[.062,.056],[.062,.056],8,ink,.24)
  band([-.115,1.621,1.238],[.115,1.621,1.238],.015,.015,6,brass,.39)

  part='Jacket'
  const suit=[
    ellipse(0,-2.67,-.245,1.99,1.032,16,-.09),ellipse(0,-2.19,-.243,2.165,1.08,16,-.07),
    ellipse(0,-1.13,-.214,2.28,1.05,16,.008),ellipse(0,-.68,-.208,2.10,.85,16,-.061),
    ellipse(0,-.345,-.20,1.21,.77,16,-.215),ellipse(0,-.09,-.174,.79,.70,16,-.38)]
  hull(suit,navy)
  part='Shirt and tie'
  const knot=[0,-.664,.908],point=[0,-2.567,.9]
  for(let s of [-1,1]){
    part='Shirt and tie'
    const m=([x,y,z])=>[s*x,y,z]
    tri(knot,m([.761,-.406,.633]),m([.69,-1.30,.924]),blue)
    tri(knot,m([.69,-1.30,.924]),point,blue)
    const back=m([.664,.276,-.387]),right=m([.774,.159,.17]),tip=m([.476,-1.055,.96])
    quad(back,right,m([.966,-.394,.613]),m([.875,-.32,-.55]),lapel)
    quad(right,knot,tip,m([.81,-.47,.855]),['b9b6ac','ebe1c8','8494b1'],0,'a5abc4')
    tri(right,m([.154,-.515,.686]),knot,lapel)
    tri(right,back,m([.774,.186,.01]),silver)
    part='Jacket'
    const A=m([.71,.20,.013]),B=m([1.56,-.59,.598]),C=m([1.17,-.752,.828]),D=m([1.667,-.93,.615]),E=m([.11,-2.715,.914]),F=m([.58,-1.15,.969]),G=m([.895,-.491,.761])
    tri(A,B,G,'314970');tri(G,B,C,'41557b');tri(G,C,F,'243962')
    tri(A,G,F,'19243e');tri(F,C,E,'314167');tri(C,D,E,'162437')
    tri(D,m([1.55,-1.129,.693]),E,'283650')
    band(G,F,.012,.015,5,'99aac2',.14)
    band(F,E,.015,.006,5,'74839b',.19)
    // Angular sleeve gussets and two woven stripes from shoulder to cuff.
    const rings=[
      ellipse(s*1.99,-2.555,-.155,.565,.715,10,-.055),
      ellipse(s*1.976,-1.537,-.208,.63,.80,10),
      ellipse(s*1.823,-.869,-.202,.612,.747,10,.001),
      ellipse(s*1.686,-.562,-.206,.353,.496,10,.019)]
    hull(rings,navy)
    const base=[[1.311,-.33,-.46],[1.93,-.546,-.472],[2.177,-.716,-.412],
      [2.352,-.874,-.24],[2.532,-1.56,-.243],[2.498,-2.53,-.24]]
    const strip=(z0,z1,col,off)=>{
      const path=(a,z,i)=>m([a[0]+(i>2?off:0),a[1]-(i<=2?off:0),a[2]+z])
      for(let i=0;i<base.length-1;i++)quad(path(base[i],z0,i),path(base[i+1],z0,i+1),path(base[i+1],z1,i+1),path(base[i],z1,i),col)
    }
    strip(-.14,.32,navy,.061);strip(-.108,-.039,pearl,.071)
    strip(-.039,.098,red,.079);strip(.098,.158,cream,.073);strip(.158,.243,blue,.066)
  }
  part='Shirt and tie'
  const tie=[[-.203,-.612,.938],[.19,-.612,.938],[.118,-.922,1.008],[-.113,-.922,1.008]]
  fan(tie,[0,-.745,1.091],['193060','39639d','1d3259','122649'])
  const tail=[tie[2],[.155,-1.559,1.002],[0,-2.387,.918],[-.155,-1.559,1.002],tie[3]]
  fan(tail,[0,-1.315,1.05],['0e1938','10275a','1e3a71','263b70','091931'])
  tri([1.057,-1.591,.863],[1.36,-1.328,.819],[1.49,-1.537,.734],red)
  tri([1.269,-1.553,.879],[1.546,-1.377,.767],[1.621,-1.48,.681],wine)
  band([.957,-1.623,.864],[1.737,-1.486,.688],.029,.028,5,lapel)
  // The right arm bends in front of the torso to meet the microphone grip.
  part='Sleeve'
  const elbow=[-1.929,-2.24,.387],wrist=[-1.458,.042,2.71]
  band([-1.923,-1.10,-.19],elbow,.60,.57,9,navy)
  const armA=[-1.928,-2.36,.233],armB=[-1.492,-.228,2.417]
  const [a,b]=armBasis(armA,armB)
  const sleevePoint=(t,f,e=0)=>V(armA).lerp(V(armB),t).addScaledVector(a,cos(f)*(.65-.21*t+e)).addScaledVector(b,sin(f)*(.65-.21*t+e)).toArray()
  band(armA,armB,.65,.44,12,navy)
  for(const [from,to,p] of [[.61,.69,cream],[.69,.95,red],[.95,1.04,cream],[1.04,1.3,blue],[1.30,1.39,pearl]]){
    quad(sleevePoint(0,from,.034),sleevePoint(0,to,.034),sleevePoint(1,to,.034),sleevePoint(1,from,.034),p)
  }
  band(armB,wrist,.393,.34,10,silver,.12)
  band([-1.488,-.125,2.525],[-1.482,-.077,2.58],.392,.38,10,blue)
  // Local coordinate along the angled barrel and around its cross section.
  part='Microphone'
  const mic=(s,y=0,w=0)=>[-.105-.594*s+.804*w,.654+.102*s+y,1.515+.804*s+.594*w]
  const tube=(u,v,r0,r1,n,p,m=.32)=>band(mic(u),mic(v),r0,r1,n,p,m)
  tube(.033,.663,.246,.286,16,['92929c','746c64','a6a497','aca290'],.32)
  tube(.01,.043,.244,.264,16,silver,.68)
  tube(.637,.704,.30,.30,16,brass,.5)
  tube(.699,.807,.277,.259,16,navy,.32)
  tube(.801,2.649,.251,.157,14,['132139','202c45','0b121d','192334'],.39)
  for(const i of [.827,1.242,2.559])tube(i,i+.038,.30-i*.052,.296-i*.052,14,silver,.46)
  tube(2.645,2.718,.164,.115,12,ink,.36)
  tube(2.724,2.827,.105,.092,10,brass,.44)
  // Wrap a steel mesh grille around the capsule.
  const grillePoint=(u,h)=>{
    const R=.266+.065*u
    return mic(u-.099*R*cos(h),R*cos(h),R*sin(h))
  }
  for(let i=0;i<9;i++){
    const u=.082+i*.064
    for(let j=0;j<24;j++){
      const h=TAU*j/24,k=TAU*(j+1)/24
      quad(grillePoint(u,h),grillePoint(u+.022,h),grillePoint(u+.022,k),grillePoint(u,k),i%2?'36343b':'4c4951',.21)
    }
  }
  for(let j=0;j<12;j++){
    const h=TAU*j/12
    band(grillePoint(.04,h),grillePoint(.641,h),.012,.013,4,'d5c4a7',.4)
  }
  tube(.337,.368,.298,.298,20,silver,.47)
  // Four curled fingers wrap over the shaft with an opposing thumb.
  part='Hand'
  const palm=[[-1.404,-.044,2.626],[-1.331,.386,2.927],[-1.33,.796,2.811]]
  hull([ellipse(...palm[0],.302,.287,9),ellipse(...palm[1],.47,.371,9),ellipse(...palm[2],.426,.286,9)],cheek)
  const thumb=[mic(2.01,-.45,.06),mic(1.791,-.311,.218),mic(1.512,-.207,.317),mic(1.343,-.076,.268)]
  for(let i=0;i<3;i++)band(thumb[i],thumb[i+1],.169-i*.015,.164-i*.019,7,i===0?shadow:skin)
  for(let i=0;i<4;i++){
    const s=1.49+i*.249,l=i===3?.858:1
    const r=.132*(i===3?.87:1)
    const points=[mic(s+.08,-.38,-.211),mic(s+.02,-.029,-.294),
      mic(s,.231*l,-.221),mic(s-.044,.302*l,.036),mic(s-.047,.203*l,.246),mic(s-.034,.043,.299)]
    for(let j=0;j<points.length-1;j++)band(points[j],points[j+1],r*(j===0?1.22:1.026),r*(j===4?.83:1.075),6,j===0?shadow:j===2?skin:cheek)
    if(i===2)band(mic(s+.008,.225,-.215),mic(s-.017,.27,-.113),r*1.14,r*1.14,9,brass,.64)
  }
  return refine(faces)
}

export function portrait(material){
  const faces=sculpture(),geo=new BufferGeometry(),indices=[],attrs={position:[],normal:[],uv:[],tone:[],metal:[],headWeight:[]}
  geo.userData.parts=faces.map(f=>f.part)
  for(const face of faces)for(let i=0;i<3;i++){
    const height=face.points[i][1]
    const head=['Hair','Sunglasses','Face'].includes(face.part)
    const weight=head?1:face.part==='Neck'?Math.max(0,Math.min(1,(height+.28)/.73)):0
    attrs.headWeight.push(weight)
    indices.push(indices.length)
    attrs.position.push(...face.points[i]);attrs.normal.push(...face.normal);attrs.uv.push(...face.tex[i])
    attrs.tone.push(...face.tone);attrs.metal.push(face.metal)
  }
  for(const [name,vals] of Object.entries(attrs))geo.setAttribute(name,new BufferAttribute(new Float32Array(vals),name==='uv'?2:(name==='metal'||name==='headWeight')?1:3))
  geo.setIndex(indices)
  const mesh=new Mesh(geo,material)
  mesh.name='Kai';mesh.userData.form=5
  mesh.frustumCulled=false
  return mesh
}

// Weighted head joint. Hand and microphone have zero weight.
export function turnHead(geometry,base,nod,swivel){
  const pos=geometry.attributes.position.array,weights=geometry.attributes.headWeight.array
  const sn=sin(nod),cn=cos(nod),ss=sin(swivel),cs=cos(swivel)
  for(let i=0;i<pos.length;i+=3){
    const w=weights[i/3]
    if(!w)continue
    const x=base[i],h=base[i+1]-.14,d=base[i+2]-.04,f=d*cn+h*sn
    pos[i]=x+w*(x*(cs-1)+f*ss)
    pos[i+1]=base[i+1]+w*(h*(cn-1)-d*sn)
    pos[i+2]=base[i+2]+w*(f*cs-x*ss-d)
  }
  geometry.attributes.position.needsUpdate=true
  geometry.computeVertexNormals()
}
