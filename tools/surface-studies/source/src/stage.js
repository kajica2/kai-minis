import {Matrix4} from 'three'
// All studio elements live on this static screen-space canvas. They do not
// receive a camera matrix, elapsed time or pointer coordinates.
export function studioWall(canvas,image){
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  let seed=255
  const rng=()=>((seed=(seed*1103515245+12345)>>>0)/4294967296)
  const m=Math.min(H,W*1.24),cx=W*.523,cy=H*.405
  const halo=(x,y,rx,ry,center,edge)=>{
    c.save();c.translate(x,y);c.scale(rx,ry)
    const grad=c.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,center);grad.addColorStop(1,edge)
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
  }
  c.fillStyle='#070a11';c.fillRect(0,0,W,H)
  halo(cx,cy,W*.7,H*.76,'#263c60','#090d1600')
  halo(W*.7,H*.53,W*.38,H*.63,'#243c6666','#0a101a00')
  const tri=(p,color,opacity)=>{
    c.save();c.beginPath()
    for(let i=0;i<3;i++)c.lineTo(...p[i])
    c.closePath();c.clip()
    c.fillStyle=color;c.globalAlpha=opacity;c.fill()
    const x=Math.min(...p.map(a=>a[0])),y=Math.min(...p.map(a=>a[1]))
    const w=Math.max(...p.map(a=>a[0]))-x,h=Math.max(...p.map(a=>a[1]))-y
    c.globalAlpha=opacity*.28
    c.drawImage(image,5+rng()*116,5+rng()*65,46,106,x,y,w,h)
    c.restore()
  }
  const colors=['#152440','#070c1e','#1d3867','#564854','#385076','#0b1527','#295081','#101225','#554135']
  // Dark planes cut from the palette of the original sleeve.
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++){
      const x=W*.5+sign*(.20*m+i*W*.057),dx=sign*(.018+rng()*.091)*W
      const y=H*(.15+.63*rng()),r=sign*m*(rng()-.52)*.40
      const a=[x+r,-.15*H],b=[x+r+dx,-.10*H],e=[x+.31*dx,y],f=[x-r,1.06*H],g=[x-r+dx,H*1.14]
      const col=()=>colors[Math.floor(rng()*colors.length)]
      tri([a,b,e],col(),.32);tri([a,e,f],col(),.28);tri([f,g,e],col(),.35)
      tri([b,e,[x+dx,y+.11*m]],col(),.24)
    }
  }
  // A static record-shaped light behind the vocalist.
  const x=cx+.045*m,y=cy-.019*m
  halo(x,y,m*.47,m*.43,'#6384ac78','#182b4300')
  c.fillStyle='#263d5b62';c.beginPath();c.arc(x,y,m*.303,0,Math.PI*2);c.fill()
  c.lineWidth=Math.max(.65,m/1400)
  for(const d of [.303,.308,.318,.328,.336,.342]){
    c.beginPath();c.arc(x,y,m*d,0,Math.PI*2);c.strokeStyle=d===.308?'#e6ae7661':'#a7bcdf30';c.stroke()
  }
  halo(x-m*.23,y-.09*m,m*.314,m*.325,'#bd744442','#32131e00')
  const vignette=c.createRadialGradient(W*.5,cy,.22*m,W*.5,cy,Math.max(W*.65,H*.71))
  vignette.addColorStop(0,'#04060a00');vignette.addColorStop(1,'#02050bf3')
  c.fillStyle=vignette;c.fillRect(0,0,W,H)
  const fade=c.createLinearGradient(0,0,0,H)
  fade.addColorStop(0,'#03060ada');fade.addColorStop(.21,'#05060b00')
  fade.addColorStop(.59,'#05060b00');fade.addColorStop(1,'#04050bfc')
  c.fillStyle=fade;c.fillRect(0,0,W,H)
  const pixels=c.getImageData(0,0,W,H)
  for(let i=0;i<pixels.data.length;i+=4){
    const f=(rng()-.5)*8
    for(let j=0;j<3;j++)pixels.data[i+j]+=f
  }
  c.putImageData(pixels,0,0)
}

// A depth-tested overlay. Project the actual mesh, rasterize a reduced-depth
// buffer and hide edges and vertices on the far side of the character.
export const inks=['#ffdbab','#eb9872','#b0deff','#83adff','#ff4a29']
export class VertexCloud {
  constructor(object){
    this.mesh=object
    this.projection=new Matrix4()
    this.points=[];this.positions=[]
    this.edges=[]
    this.faces=[]
    this.sampleCount=0
    this.counts=[]
    this.colors=[]
    const pos=object.geometry.attributes.position.array
    const tones=object.geometry.attributes.tone.array
    const ids=new Map(),edges=new Set()
    const id=(p,sourceIndex)=>{
      const key=p.map(v=>Math.round(v*10000)).join()
      if(!ids.has(key)){ids.set(key,this.points.length);this.points.push(p);this.positions.push(sourceIndex)}
      return ids.get(key)
    }
    for(let i=0;i<pos.length;i+=9){
      const at=o=>[pos[i+o],pos[i+o+1],pos[i+o+2]]
      const p=[at(0),at(3),at(6)],f=p.map((point,j)=>id(point,i+3*j))
      const r=tones[i],b=tones[i+2]
      const color=r>b?(r>tones[i+1]*2.3?4:r>.72?0:1):b>.37?2:3
      this.faces.push(f)
      for(let n=0;n<3;n++){
        const a=f[n],b=f[(n+1)%3],key=Math.min(a,b)*1000000+Math.max(a,b)
        if(!edges.has(key)){edges.add(key);this.edges.push([a,b])}
      }
      // Subdivide the painted faces to supply extra sample vertices for point view.
      const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
      const l=dist(p[0],p[1]),w=dist(p[0],p[2]),h=dist(p[1],p[2]),s=(l+w+h)*.5
      const area=Math.sqrt(Math.max(0,s*(s-l)*(s-w)*(s-h)))
      const count=Math.round(area*2080)
      this.colors.push(color);this.counts.push(count);this.sampleCount+=count
    }
    this.screen=new Float32Array(3*this.points.length)
  }
  // Only allocate the dense cloud if the user opens Vertices or exports PLY.
  get samples(){
    if(this.buffer)return this.buffer
    const samples=this.buffer=new Float32Array(7*this.sampleCount)
    let i=0
    for(let k=0;k<this.faces.length;k++){
      const [a,b,c]=this.faces[k],count=this.counts[k]
      for(let j=0;j<count;j++){
        const v=Math.sqrt((j+.5)/count),u=((j+.5)*.61803398875)%1
        samples[i++]=a*3;samples[i++]=b*3;samples[i++]=c*3
        samples[i++]=1-v;samples[i++]=v*u;samples[i++]=v*(1-u)
        samples[i++]=this.colors[k]
      }
    }
    return samples
  }
}
export class Topology extends VertexCloud {
  constructor(canvas,object){
    super(object)
    this.ctx=canvas.getContext('2d')
  }
  clear(){this.ctx.clearRect(0,0,this.ctx.canvas.width,this.ctx.canvas.height)}
  project(camera,W,H,hits=null){
    if(this.depth?.length!==W*H)this.depth=new Float32Array(W*H)
    const depth=this.depth;depth.fill(0)
    if(hits)hits.fill(0)
    const p=this.screen
    const M=this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.mesh.matrixWorld).elements
    let X,Y,Z
    const pos=this.mesh.geometry.attributes.position.array
    const project=(x,y,z)=>{
      Z=1/(M[3]*x+M[7]*y+M[11]*z+M[15])
      X=.5*W*(1+(M[0]*x+M[4]*y+M[8]*z+M[12])*Z)
      Y=.5*H*(1-(M[1]*x+M[5]*y+M[9]*z+M[13])*Z)
    }
    for(let i=0;i<this.points.length;i++){
      const o=this.positions[i];project(pos[o],pos[o+1],pos[o+2]);p[3*i]=X;p[3*i+1]=Y;p[3*i+2]=Z
    }
    let face=0
    for(const [a,b,d] of this.faces){
      face++
      const ax=p[3*a],ay=p[3*a+1],bx=p[3*b],by=p[3*b+1],cx=p[3*d],cy=p[3*d+1]
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
      if(Math.abs(area)<.00001)continue
      const loX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),hiX=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
      const loY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),hiY=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
      for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
        const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/area
        const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/area
        if(u<-.00001||v<-.00001||u+v>1.00001)continue
        const o=x+y*W
        const z=u*p[3*a+2]+v*p[3*b+2]+(1-u-v)*p[3*d+2]
        if(z>depth[o]){
          depth[o]=z
          if(hits)hits[o]=face
        }
      }
    }
    return depth
  }
  paint(camera,mode){
    this.clear()
    if(!mode)return
    const c=this.ctx,W=c.canvas.width,H=c.canvas.height
    const dw=Math.ceil(W/2),dh=Math.ceil(H/2)
    const depth=this.project(camera,dw,dh),p=this.screen
    let X,Y,Z
    const visible=(x,y,z)=>x>0&&x<dw-1&&y>0&&y<dh-1&&z>=depth[Math.round(x)+Math.round(y)*dw]-z*z*.075
    const k=Math.max(.75,Math.min(H,W)/850)
    if(mode===2){
      const S=this.samples
      let lastInk=-1
      c.globalAlpha=.80
      for(let i=0;i<S.length;i+=7){
        const a=S[i],b=S[i+1],d=S[i+2],wa=S[i+3],wb=S[i+4],wc=S[i+5],color=S[i+6]
        const A=wa/p[a+2],B=wb/p[b+2],D=wc/p[d+2]
        Z=1/(A+B+D)
        X=(A*p[a]+B*p[b]+D*p[d])*Z
        Y=(A*p[a+1]+B*p[b+1]+D*p[d+1])*Z
        if(!visible(X,Y,Z))continue
        const size=k*(color===3?1.04:1.26)
        if(lastInk!==color){c.fillStyle=inks[color];lastInk=color}
        c.fillRect(Math.round(X*2),Math.round(Y*2),size,size)
      }
    }
    c.beginPath()
    for(const [a,b] of this.edges){
      const x0=p[3*a],y0=p[3*a+1],z0=p[3*a+2]
      const dx=p[3*b]-x0,dy=p[3*b+1]-y0,dz=p[3*b+2]-z0
      const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*.42)+1
      let on=false
      for(let i=0;i<=n;i++){
        const x=x0+dx*i/n,y=y0+dy*i/n,z=z0+dz*i/n
        if(!visible(x,y,z)){on=false;continue}
        if(on)c.lineTo(2*x,2*y);else c.moveTo(2*x,2*y)
        on=true
      }
    }
    c.lineWidth=.95*k;c.globalAlpha=mode===1?.58:.08;c.strokeStyle='#93caff';c.stroke()
    c.beginPath()
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2]
      if(!visible(x,y,z))continue
      const r=k*(mode===1?1.19:.87)
      c.moveTo(2*x+r,2*y);c.arc(2*x,2*y,r,0,Math.PI*2)
    }
    c.globalAlpha=.96;c.fillStyle=mode===1?'#ff9766':'#fde4c6';c.fill();c.globalAlpha=1
  }
}
