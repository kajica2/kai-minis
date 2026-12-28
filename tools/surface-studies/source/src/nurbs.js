// Bicubic, rational tensor-product surfaces. Precompute the 16 basis products
// once per vertex. The mutable control lattice is the only animated input.
import {Vector3,Vector4,BufferGeometry,BufferAttribute,Sphere} from 'three'
import {NURBSSurface} from 'three/addons/curves/NURBSSurface.js'
import {findSpan,calcBasisFunctions} from 'three/addons/curves/NURBSUtils.js'
const {sin,cos,PI,exp,sqrt,abs}=Math, TAU=2*PI
export const forms=['Torus','Sphere','Wave','Knot','Bloom']
const configs=[
  [32,16,true,true,176,80],
  [28,17,true,false,144,84],
  [19,16,false,false,132,104],
  [56,12,true,true,252,52],
  [42,15,true,false,192,76]
]
function axis(n,loop,steps){
  const count=loop?n+3:n
  const knots=Array.from({length:count+4},(_,i)=>loop?(i-3)/n:Math.max(0,Math.min(1,(i-3)/(n-3))))
  const coord=Array.from({length:n},(_,i)=>loop?i/n:(knots[i+1]+knots[i+2]+knots[i+3])/3)
  const span=[],basis=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,k=findSpan(3,t,knots)
    span.push((k-3+(loop?n-1:0))%n)
    basis.push(calcBasisFunctions(k,t,3,knots))
  }
  return {n,loop,knots,coord,span,basis,count}
}
export class Patch {
  constructor(id){
    this.id=id
    const [nu,nv,loopU,loopV,U,V]=configs[id]
    const a=this.a=axis(nu,loopU,U),b=this.b=axis(nv,loopV,V)
    this.U=U; this.V=V
    const grid=Array.from({length:nu},()=>Array.from({length:nv},()=>new Vector4()))
    const net=Array.from({length:a.count},(_,i)=>Array.from({length:b.count},(_,j)=>grid[(i+nu-(loopU?1:0))%nu][(j+nv-(loopV?1:0))%nv]))
    const surface=this.surface=new NURBSSurface(3,3,a.knots,b.knots,net)
    // Periodic end spans reference the very same controls as the first span.
    surface.controlPoints=net
    this.points=grid.flat()
    const N=(U+1)*(V+1)
    const ind=this.ind=new Uint16Array(16*N),w=this.w=new Float32Array(16*N)
    const uv=new Float32Array(2*N),idx=new Uint16Array(6*U*V)
    const neighbors=this.adj=new Uint16Array(4*N)
    let m=0,k=0,r=0
    for(let i=0;i<=U;i++)for(let j=0;j<=V;j++,k++){
      uv[2*k]=i/U;uv[2*k+1]=j/V
      for(let p=0;p<4;p++)for(let q=0;q<4;q++,m++){
        ind[m]=((a.span[i]+p)%nu)*nv+(b.span[j]+q)%nv
        w[m]=a.basis[i][p]*b.basis[j][q]
      }
      const l=V+1
      neighbors[4*k]=i>0?k-l:loopU?k+l*(U-1):k
      neighbors[4*k+1]=i<U?k+l:loopU?k-l*(U-1):k
      neighbors[4*k+2]=j>0?k-1:loopV?k+V-1:k
      neighbors[4*k+3]=j<V?k+1:loopV?k-V+1:k
      if(i<U&&j<V){
        idx[r++]=k;idx[r++]=k+l;idx[r++]=k+1
        idx[r++]=k+1;idx[r++]=k+l;idx[r++]=k+l+1
      }
    }
    const g=this.geo=new BufferGeometry()
    g.setIndex(new BufferAttribute(idx,1))
    g.setAttribute('position',new BufferAttribute(new Float32Array(3*N),3))
    g.setAttribute('normal',new BufferAttribute(new Float32Array(3*N),3))
    g.setAttribute('uv',new BufferAttribute(uv,2))
    g.boundingSphere=new Sphere(new Vector3(),6)
    this.ctrl=new Float32Array(4*nu*nv)
    this.vel=new Float32Array(nu*nv*3)
    this.lift=new Float32Array(nu*nv*3)
  }
  evaluate(){
    const {ind,w,ctrl,points,geo,adj}=this
    const pos=geo.attributes.position.array,nor=geo.attributes.normal.array
    for(let i=0,k=0;i<points.length;i++){
      const p=points[i]
      ctrl[k++]=p.x*p.w;ctrl[k++]=p.y*p.w;ctrl[k++]=p.z*p.w;ctrl[k++]=p.w
    }
    for(let i=0,k=0;i<pos.length;i+=3){
      let x=0,y=0,z=0,d=0
      for(let end=k+16;k<end;k++){
        const o=ind[k]*4,s=w[k]
        x+=ctrl[o]*s;y+=ctrl[o+1]*s;z+=ctrl[o+2]*s;d+=ctrl[o+3]*s
      }
      pos[i]=x/d;pos[i+1]=y/d;pos[i+2]=z/d
    }
    for(let i=0,k=0;i<pos.length;i+=3,k+=4){
      const l=adj[k]*3,r=adj[k+1]*3,b=adj[k+2]*3,t=adj[k+3]*3
      const ax=pos[r]-pos[l],ay=pos[r+1]-pos[l+1],az=pos[r+2]-pos[l+2]
      const bx=pos[t]-pos[b],by=pos[t+1]-pos[b+1],bz=pos[t+2]-pos[b+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
      const s=1/(sqrt(x*x+y*y+z*z)||1)
      nor[i]=x*s;nor[i+1]=y*s;nor[i+2]=z*s
    }
    geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true
  }
  update(time,motion,dt,brush,hard=false){
    const {id,a,b,points,vel,lift}=this
    const t=time*.55,A=motion
    const f=new Vector3(),dir=new Vector3(),side=new Vector3(),up=new Vector3()
    function spine(s,p){
      const r=1.45+.59*cos(3*s+.4)
      return p.set(1.13*r*cos(2*s),r*sin(2*s),.79*sin(3*s+.4))
    }
    const axis=brush.normal,steps=Math.ceil(dt*100),step=dt/(steps||1)
    let k=0
    for(const u of a.coord){
      const h=TAU*u,cs=cos(h),sn=sin(h)
      if(id===3){
        spine(h,f);spine(h+.001,dir).sub(spine(h-.001,side)).normalize()
        side.set(cs*cs-sn*sn,2*sn*cs,0)
        up.crossVectors(side,dir).normalize()
        side.crossVectors(dir,up).normalize()
      }
      for(const v of b.coord){
        const j=v*TAU
        let x,y,z,w=1
        if(id===0){
          // A rotating elliptical section with a rounded triangular profile.
          const twist=1.5*h-.65+.29*A*sin(t+.8)
          const C=cos(twist),S=sin(twist)
          const r=1.60+.115*cos(3*h-.3)+A*.11*sin(2*h+t)
          const a1=j-1.5*h
          const wave=1+.075*cos(3*j-3*h+.4)+A*.048*sin(5*h+2*j-t)
          const fat=(1.00+.13*sin(3*h+.9)+A*.075*cos(h*2+t))*wave
          const L=1.045*cos(a1)*fat,M=.59*sin(a1)*fat
          const radius=r+L*C-M*S
          x=radius*cs*1.105
          y=radius*sn*.90
          z=.51*sin(2*h-.6)+A*.20*sin(3*h+t*.8)+L*S+M*C
          w=1+.105*cos(3*h-2*j)+.055*cos(5*h+j)
        }else if(id===1){
          const phi=PI*(v-.5),cp=cos(phi)
          const r=2.06+A*(.123*cos(3*h+2*phi-t)*cp*cp+.067*sin(phi*5+t)+.041*sin(5*h+3*phi+1.4*t)*cp)
          x=r*cp*sin(h-PI);y=r*sin(phi);z=r*cp*cos(h-PI)
          w=1+.09*cos(4*h)*cp
        }else if(id===2){
          const X=u*2-1,Y=v*2-1
          x=X*2.60+.12*sin(3*Y+t)*A
          y=Y*1.92+(.23*sin(4*X-1.1*t)+.095*sin(7*X+t))*A+.17*X
          z=.67*X*Y+(.57*sin(4.3*X+Y-t*1.35)+.23*sin(4*Y-3*X+t*.8))*A
          w=1+.11*cos(PI*X)*sin(PI*Y)
        }else if(id===3){
          const rad=.50+.07*cos(2*j+4*h)+A*.065*sin(5*h+t)
          const o=rad*cos(j),p=rad*sin(j)
          x=f.x+o*side.x+p*up.x;y=f.y+o*side.y+p*up.y;z=f.z+o*side.z+p*up.z
          w=1+.09*sin(3*j+h)
        }else{
          const curl=h+v*.83+sin(t*.6)*A*v*.23
          const petal=cos(h*6+.35*sin(t)*A)
          const r=.29+v*(1.91+.46*petal+.12*sin(3*h+t)*A)
          x=r*cos(curl);y=r*sin(curl)
          z=-.86*cos(PI*v)+(.63*sin(6*h+.5+t*.35*A)+.22*sin(h+t)*A)*v
          w=1+.10*cos(h*6+v*3)
        }
        // Work in object space. Displace the control net along the viewing
        // direction and in its tangent plane so the lens also reads head-on.
        let gx=0,gy=0,gz=0
        if(brush.strength){
          const dx=x-brush.p.x,dy=y-brush.p.y,dz=z-brush.p.z
          const depth=dx*axis.x+dy*axis.y+dz*axis.z
          const ax=dx-depth*axis.x,ay=dy-depth*axis.y,az=dz-depth*axis.z
          const d=ax*ax+ay*ay+az*az+.34*depth*depth
          const bell=brush.strength*exp(-1.95*d)
          const push=bell*(1-1.09*d)
          gx=push*axis.x+bell*(.92*ax+.70*(axis.y*az-axis.z*ay))
          gy=push*axis.y+bell*(.92*ay+.70*(axis.z*ax-axis.x*az))
          gz=push*axis.z+bell*(.92*az+.70*(axis.x*ay-axis.y*ax))
        }
        const v0=k*3
        for(let c=0;c<3;c++){
          const o=v0+c,goal=c===0?gx:c===1?gy:gz
          if(hard)vel[o]=lift[o]=0
          if(!goal&&!lift[o]&&!vel[o])continue
          for(let it=0;it<steps;it++){
            vel[o]+=((goal-lift[o])*304-vel[o]*20)*step
            lift[o]+=vel[o]*step
          }
          if(!goal&&abs(lift[o])+abs(vel[o])<.0001)vel[o]=lift[o]=0
        }
        const weight=w*(1+.085*(axis.x*lift[v0]+axis.y*lift[v0+1]+axis.z*lift[v0+2]))
        points[k].set(x+lift[v0],y+lift[v0+1],z+lift[v0+2],weight)
        k++
      }
    }
    this.evaluate()
  }
}
