// Original, fixed pixel scenery. Rebuild only on resize or display change.
import {gridSize} from './arcade.js'
const {min,max,floor,round,abs,sin,sqrt}=Math
const gradient=(ramp,t)=>{
  const v=max(0,min(.999999,t))*(ramp.length-1),i=floor(v)
  const color=offset=>{
    const a=parseInt(ramp[i].slice(offset,offset+2),16),b=parseInt(ramp[i+1].slice(offset,offset+2),16)
    return round(a+(b-a)*(v-i))
  }
  return 'rgb('+color(0)+','+color(2)+','+color(4)+')'
}
export function skyline(canvas){
  const [w,h]=gridSize(canvas)
  const plane=document.createElement('canvas')
  plane.width=w;plane.height=h
  const c=plane.getContext('2d',{alpha:false}),output=canvas.getContext('2d')
  let seed=1789
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const ri=x=>floor(x*rnd())
  const box=(x,y,W,H,ink)=>{
    c.fillStyle=ink
    c.fillRect(round(x),round(y),round(W),round(H))
  }
  const line=(x,y,X,Y,ink,width=1)=>{
    const n=max(1,abs(X-x),abs(Y-y))
    for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,width,1,ink)
  }
  const narrow=w/h<.96
  const horizon=round(h*(narrow?.65:.62)),water=round(h*.761)
  const sx=round(w*(narrow?.255:.251)),sy=round(h*(narrow?.365:.405))
  const r=round(min(h*.168,w*.179))
  const sky=['070727','15144a','272170','5b3295','b742a0','ff6084','ff9670']
  for(let y=0;y<water;y+=2)box(0,y,w,2,gradient(sky,y/horizon))
  // Sparse two- and four-point stars.
  for(let i=0;i<w*h/660;i++){
    const x=ri(w),y=ri(horizon*.81)
    if(i%14===1){
      box(x-1,y,3,1,'#847ede');box(x,y-2,1,5,'#9e98ff')
    }
    box(x,y,1,1,['#af99ed','#8566d1','#5b58ab','#fff0cd'][ri(4)])
  }
  for(const [x,y,d] of [[.33,.18,25],[.839,.185,38],[.81,.21,15],[.11,.258,13]]){
    for(let j=0;j<d;j++){
      c.globalAlpha=(1-j/d)**2
      box(x*w+j,y*h-j*.345,2,1,'#ffc4d8')
    }
    c.globalAlpha=1
  }
  const glow=c.createRadialGradient(sx,sy,r*.7,sx,sy,r*1.77)
  glow.addColorStop(0,'#ff9250b0');glow.addColorStop(.49,'#ff477a44');glow.addColorStop(1,'#ff4b8f00')
  box(0,0,w,water,glow)
  for(let y=-r;y<r;y++){
    const v=(y+r)/(2*r),s=round(sqrt(r*r-y*y))
    if(v>.46&&(y+r)%7<floor((v-.35)*7))continue
    box(sx-s,sy+y,s*2+1,1,gradient(['fff6a1','ffca55','ff8458','ff5167','ff2279'],v))
  }
  // Thin, irregular strips catch the last light.
  for(let i=0;i<w/17;i++){
    const x=ri(w),y=ri(horizon*.45)+horizon*.36,len=9+ri(60)
    if(abs(x-sx)<r*.88&&y<sy+r*.7)continue
    c.globalAlpha=.18+rnd()*.26
    for(let j=0;j<4;j++)box(x+ri(len*.5),y+ri(4),len*.4+rnd()*len*.55,1+j%2,j===1?'#ffb799':'#ff739d')
    c.globalAlpha=1
  }
  // Mountains are sampled one column at a time to keep staircase edges.
  for(let j=0;j<2;j++){
    let offset=0
    for(let x=0;x<w;x++){
      offset=offset*.86+rnd()*1.6-.8
      const y=horizon-18+j*13+sin(x*.028+j*3)*9+sin(x*.073)*5+offset
      box(x,y,1,water-y+1,j?'#623580':'#a94593')
    }
  }
  // Three planes of lit rooftops and window patterns.
  function tower(x,y,b,layer,mast){
    const lit=layer===2
    const front=['#4a2875','#271963','#100d39'][layer],side=['#733888','#442378','#241956'][layer]
    const window=['#86539b','#9e529f','#ff548e','#fa956f','#5da3fe','#7065de']
    const color=lit?window[2+ri(4)]:window[layer],alt=lit?window[2+ri(4)]:window[ri(3)]
    const pad=round(b*.28)
    const face=x+(x<sx?0:pad),fw=b-pad
    box(x,y,b,water-y,side)
    box(face,y,fw,water-y,front)
    if(ri(3)){
      box(x+.17*b,y-3,b*.72,3,front)
      box(x+.23*b,y-4,b*.34,2,side)
    }
    if(mast){
      const px=round(x+b*.46),len=round(b*.7)+ri(10)
      box(px-1,y-8,3,7,front)
      box(px,y-len,1,len,front)
      box(px,y-len,1,1,'#ffd582')
      if(len>12){box(px-2,y-len*.56,5,1,side);box(px,y-len*.56,1,1,'#ff5387')}
    }
    const type=ri(4)
    const ww=lit&&!type?3:1,gap=lit?ww+2:2
    for(let row=y+3;row<water-1;row+=lit?4:3){
      if(ri(7)===0)continue
      if(type===1&&lit){
        box(face+1,row,fw-2,1,ri(5)?side:color)
      }else for(let col=face+1;col<face+fw-1;col+=gap){
        const on=rnd()
        if(on<.62)continue
        box(col,row,ww,lit&&ri(2)?2:1,on>.91?alt:color)
      }
    }
    if(lit){
      box(x,y,b,1,ri(2)?'#8550c4':'#ed4c9d')
      if(type===2||mast)box(x+1,y+1,1,round((water-y)*.46),color)
      for(let j=0;j<2;j++)box(x+b-3-j*3,y-1,1,1,'#ff9051')
    }
  }
  for(let l=0;l<3;l++){
    for(let x=-4;x<w;){
      const b=4+l*3+ri(8+l*5),edge=abs((x+b/2)/w-.5)*2
      const y=round(horizon-9+l*20-ri(17+l*10)-edge**3*(23+l*7)*rnd())
      tower(x,y,b,l,ri(6)===0)
      x+=b+ri(3)-1
    }
  }
  // Tall asymmetrical landmarks, a lattice radio tower and its observation deck.
  tower(round(.056*w),round(h*.426),20,2,true)
  tower(round(.902*w),round(h*.44),26,2,true)
  tower(round(.95*w),round(h*.37),21,2,true)
  const tx=round(w*.787),ty=round(h*.29),span=round(h*.368)
  const truss='#271041',lamp='#ffb598'
  box(tx,ty,1,span,truss);box(tx,ty,1,1,'#fff9b7')
  for(let i=4;i<span;i+=5)box(tx,ty+i,1,2,lamp)
  for(let j=0;j<9;j++){
    const y=ty+round(span*(.22+.09*j)),end=y+round(span*.09)
    const a=round(1+(j/8)**2*13),b=round(1+((j+1)/8)**2*13)
    for(const s of [-1,1]){
      line(tx+s*a,y,tx+s*b,end,truss,2)
      line(tx-s*a,y,tx+s*b,end,'#652254')
      box(tx+s*a,y,1,1,lamp)
    }
    if(j===1||j===5){
      box(tx-a-4,y-2,a*2+10,6,truss)
      box(tx-a-3,y,a*2+8,1,lamp)
    }
  }
  tower(tx-10,ty+span-4,22,2,false)
  box(0,water-2,w,2,'#090d30')
  for(let i=0;i<w;i++)if(ri(3)===0)box(i,water-1,1+ri(2),1,'#ffb583')
  for(let y=water;y<h;y++)box(0,y,w,1,gradient(['29205a','101336','070824','07071c'],(y-water)/(h-water)))
  for(let i=0;i<w/3;i++){
    const x=ri(w),ink=['#967bff','#658cff','#ff6982','#ff925e','#7b55cd'][ri(5)]
    for(let k=0;k<12;k++){
      const dy=ri(h*.148)
      c.globalAlpha=.61*(1-dy/(h*.148))**2
      box(x+ri(3+dy*.34)-dy*.17,water+dy,1+ri(5),1,ink)
    }
  }
  c.globalAlpha=1
  // Rail, parapet and subtle scanlines are all on the stationary layer.
  const rail=round(h*.87)
  for(let i=8;i<w;i+=42)box(i,rail-1,3,h-rail+1,'#07061e')
  box(0,rail,w,1,'#352560');box(0,rail+1,w,3,'#080720')
  box(0,rail+10,w,2,'#080720');box(0,rail+21,w,h-rail,'#08071d')
  output.imageSmoothingEnabled=false
  output.drawImage(plane,0,0,canvas.width,canvas.height)
}
