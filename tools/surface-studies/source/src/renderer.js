import {WebGLRenderer,ShaderMaterial,DoubleSide,BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,SRGBColorSpace,Matrix3,Matrix4} from 'three'
const {min,max,sqrt,abs,exp,pow}=Math
const clamp=x=>min(255,max(x,0))
const width=1250,height=1000
// Bake the print and its edge binding just once for each form. Both renderers
// use the same sRGB atlas, surface normals and studio lighting equations.
export function atlas(image,form,wire){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const c=canvas.getContext('2d',{willReadFrequently:true})
  const wave=form===2,plain=wave||form===1||form===5
  c.scale(1,-1);c.translate(0,-height)
  c.drawImage(image,0,0,width,height)
  const pixels=c.getImageData(0,0,width,height)
  const data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2],y=.29*r+.55*g+.16*b
    const intensity=plain?1.20:1.38
    data[i]=(r-y)*intensity+1.08*y-6
    data[i+1]=(g-y)*intensity+1.10*y-7
    data[i+2]=(b-y)*(intensity+.08)+1.13*y-5
  }
  c.putImageData(pixels,0,0)
  c.resetTransform()
  // Plate edges, fine foil inlays and fine parallel strands.
  const band=(y,h,col)=>{c.fillStyle=col;c.fillRect(0,y,width,h)}
  if(!plain){
    band(0,43,'#0d1320')
    band(4,6,'#dad1b8')
    band(15,15,'#f2390b')
    band(34,2,'#e7d4ae')
    band(45,2,'#f8d9b4')
    band(965,35,'#0a1429')
    band(967,3,'#ead4b9')
    band(978,17,'#ced6e4')
    for(let j=0;j<6;j++)band(53+7*j,1.5,'#f6e6d37d')
    for(let j=0;j<4;j++)band(425+6*j,1.35,'#ffedd4aa')
    band(456,7,'#101622')
    band(458,2,'#f1d2b0')
    band(467,4,'#ddd4c8')
    band(471,14,'#101932')
    band(474,9,'#fe441e')
    band(485,2,'#ffa180')
  }else if(wave){
    c.lineWidth=9;c.strokeStyle='#dec9ac';c.strokeRect(0,0,width,height)
    c.lineWidth=2;c.strokeStyle='#151b29';c.strokeRect(7,7,width-14,height-14)
  }
  if(!wave){
    c.fillStyle='#080f1e';c.fillRect(0,0,4,height);c.fillRect(width-5,0,5,height)
    c.fillStyle='#d9c4ae';c.fillRect(0,0,2,height)
  }
  if(wire){
    c.fillStyle='#050e21cc';c.fillRect(0,0,width,height)
    c.fillStyle='#aec7e8'
    for(let i=0;i<=24;i++)c.fillRect(i*width/24-1,0,2,height)
    for(let j=0;j<=24;j++)c.fillRect(0,j*height/24-1,width,2)
    c.fillStyle='#ff5935'
    for(let i=0;i<24;i+=4)for(let j=0;j<24;j+=4)c.fillRect(i*width/24-5,j*height/24-5,11,11)
  }
  const rgba=c.getImageData(0,0,width,height).data
  const tex=new DataTexture(new Uint8Array(rgba.buffer),width,height)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
  return tex
}
const mv=new Matrix4(),nMat=new Matrix3()
const vert=`
attribute vec3 gain;
attribute vec3 shine;
attribute vec2 printUV;
varying vec2 inkUV;
varying vec3 inkGain;
varying vec3 highlight;
void main(){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  inkUV=printUV;
  inkGain=gain;
  highlight=shine;
}`
const frag=`
uniform sampler2D ink;
varying vec2 inkUV;
varying vec3 inkGain;
varying vec3 highlight;
void main(){
  gl_FragColor=vec4(texture2D(ink,inkUV).rgb*inkGain+highlight,1.);
}`
function shade(mesh,camera){
  const g=mesh.geometry,attr=g.attributes,N=attr.position.count
  const id=mesh.userData.form
  if(!attr.gain){
    g.setAttribute('gain',new BufferAttribute(new Float32Array(3*N),3))
    g.setAttribute('shine',new BufferAttribute(new Float32Array(3*N),3))
    const pUV=new Float32Array(attr.uv.array)
    if(id===0||id===3||id===4){
      const repeats=id===3?4:id===0?2:3
      for(let i=0;i<pUV.length;i+=2){
        const U=pUV[i],V=pUV[i+1]
        pUV[i]=U*repeats+.29
        if(id===0) pUV[i+1]=V+U-.22
      }
    }
    if(id===1)for(let i=0;i<pUV.length;i+=2)pUV[i]=pUV[i]*2-.5
    g.setAttribute('printUV',new BufferAttribute(pUV,2))
  }
  mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
  nMat.getNormalMatrix(mv)
  const m=mv.elements,e=nMat.elements
  // All models scale uniformly. Cancel inverse scale before specular shading.
  nMat.multiplyScalar(mesh.scale.x)
  const pos=attr.position.array,norm=attr.normal.array,gain=attr.gain.array,shine=attr.shine.array
  const chunk=id===-1
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2]
    const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14]
    const inv=-1/sqrt(X*X+Y*Y+Z*Z)
    const vx=X*inv,vy=Y*inv,vz=Z*inv
    const a=norm[i],b=norm[i+1],c=norm[i+2]
    let nx=e[0]*a+e[3]*b+e[6]*c,ny=e[1]*a+e[4]*b+e[7]*c,nz=e[2]*a+e[5]*b+e[8]*c
    let ndv=vx*nx+vy*ny+vz*nz
    if(ndv<0){nx=-nx;ny=-ny;nz=-nz;ndv=-ndv}
    const rim=(1-ndv)**3,rx=2*ndv*nx-vx,ry=2*ndv*ny-vy,rz=2*ndv*nz-vz
    const key=max(0,-.53*nx+.71*ny+.46*nz)
    const cool=max(0,.88*nx+.14*ny-.34*nz)
    const bounce=max(0,-.8*ny-.45*nx)
    const tone=min(1.18,max(.36,1+.16*(Z-m[14])))
    const ao=(id===0?min(1,.46+.30*sqrt(x*x+y*y)):1)*tone
    // Rectangular soft boxes, a cobalt strip and the edge of a warm reflector.
    const pearl=max(0,-.54*rx+.79*ry+.29*rz)
    const sky=max(0,.95*rx+.30*ry-.08*rz)
    const amber=max(0,-.79*rx-.44*ry-.43*rz)
    const white=(.36*pow(pearl,20)+.50*pow(pearl,110)+.085*pow(pearl,3))*ao
    const blue=(.64*pow(sky,27)+.27*pow(sky,8)+.26*pow(max(0,-.37*rx-ry*.92+.12*rz),22))*ao
    const gold=.63*pow(amber,27)*ao
    let light=(.45+key*.88+cool*.35+bounce*.30)*ao
    if(id===2)light=.54*light+.56
    if(id===1)light=.87*light+.14
    const edge=rim*(.29+.52*max(0,ny)+.2*max(0,-nx))
    if(id===5){
      // Painted facets use small samples of the original print for grain.
      const color=attr.tone.array,steel=attr.metal.array[i/3],mode=mesh.userData.mode
      const contour=(.04+rim*.72)*(.16+.65*cool+.18*key)
      const fill=(.62+.50*key+.20*cool+.11*bounce)*min(1.12,max(.7,1+.053*(Z-m[14])))
      const spec=(white+blue*.63+gold*.4)*(.08+steel)
      for(let j=0;j<3;j++){
        const diffuse=fill*color[i+j]
        const border=contour*(j===2?1:j===1?.61:.42)
        gain[i+j]=mode?0:diffuse*.53
        shine[i+j]=mode===1 ? .026+diffuse*.16+border*.35+j*.023 :
          mode===2 ? .012+diffuse*.17+j*.012 :
          diffuse*.69+border+spec+(j===2?.022*cool:0)
      }
      continue
    }
    const metal=chunk?attr.pigment.array[i/3]:0
    const finish=id===2?.24:id===1?.52:id===4?.60:.8
    let R=(white+blue*.22+gold)*finish+edge*(.69-nx*.32)
    let G=(white*.94+blue*.52+gold*.53)*finish+edge*.81
    let B=(white*.84+blue+gold*.24)*finish+edge*(.94+nx*.19)+.02
    gain[i]=light+.08*bounce;gain[i+1]=light+.06*cool;gain[i+2]=light*1.08+.32*cool
    if(metal){
      const f=light*.88+.15
      gain[i]=gain[i+1]=gain[i+2]=0
      R+=f*(metal===1?.98:metal===2?.79:.12)
      G+=f*(metal===1?.21:metal===2?.65:.24)
      B+=f*(metal===1?.046:metal===2?.5:.56)
    }
    shine[i]=R;shine[i+1]=G;shine[i+2]=B
  }
  attr.gain.needsUpdate=attr.shine.needsUpdate=true
}
export class Studio {
  constructor(canvas){
    this.canvas=canvas
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
    if(context){
      this.gpu=new WebGLRenderer({canvas,context,alpha:true,antialias:true})
      this.gpu.outputColorSpace=SRGBColorSpace
      this.gpu.setClearColor(0,0)
    }else{
      this.cpu=new Raster(canvas)
    }
    this.ink={value:null}
    this.material=new ShaderMaterial({uniforms:{ink:this.ink},side:DoubleSide,vertexShader:vert,fragmentShader:frag})
  }
  setPrint(texture){
    this.ink.value?.dispose()
    this.ink.value=texture
  }
  resize(w,h){
    const scale=min(devicePixelRatio||1,this.gpu?2:1.25,sqrt((this.gpu?4800000:1450000)/(w*h)))
    const W=Math.round(w*scale),H=Math.round(h*scale)
    if(this.gpu)this.gpu.setSize(W,H,false)
    else this.cpu.resize(W,H)
  }
  draw(scene,camera){
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    if(this.cpu)this.cpu.clear()
    for(const mesh of scene.children)if(mesh.visible){
      shade(mesh,camera)
      if(this.cpu)this.cpu.render(mesh,camera,this.ink.value.image.data)
    }
    if(this.gpu)this.gpu.render(scene,camera)
    else this.cpu.show()
  }
}
// Software fallback. Rasterize the same Three.js indexed geometry with
// perspective-correct UVs, bilinear filtering, vertex lighting and a Z buffer.
class Raster {
  constructor(canvas){
    this.ctx=canvas.getContext('2d',{alpha:true})
    this.mvp=new Matrix4()
    this.projected=new Float32Array(0)
  }
  resize(w,h){
    this.ctx.canvas.width=w;this.ctx.canvas.height=h
    this.buffer=this.ctx.createImageData(w,h)
    this.depth=new Float32Array(w*h)
  }
  clear(){this.depth.fill(0);this.buffer.data.fill(0)}
  show(){this.ctx.putImageData(this.buffer,0,0)}
  render(mesh,camera,texture){
    const {width:W,height:H,data:out}=this.buffer,zbuf=this.depth
    const g=mesh.geometry,a=g.attributes,ix=g.index.array
    const m=this.mvp.multiplyMatrices(camera.projectionMatrix,mv).elements
    const pos=a.position.array,uv=a.printUV.array,light=a.gain.array,shine=a.shine.array
    if(this.projected.length<pos.length)this.projected=new Float32Array(pos.length)
    const p=this.projected
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2]
      const inv=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
      p[i]=(.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])*inv)*W-.5
      p[i+1]=(.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])*inv)*H-.5
      p[i+2]=inv
    }
    for(let k=0;k<ix.length;k+=3){
      const i=ix[k],j=ix[k+1],l=ix[k+2],A=i*3,B=j*3,C=l*3
      const ax=p[A],ay=p[A+1],bx=p[B],by=p[B+1],cx=p[C],cy=p[C+1]
      const left=max(0,Math.ceil(min(ax,bx,cx))),right=min(W-1,Math.floor(max(ax,bx,cx)))
      const top=max(0,Math.ceil(min(ay,by,cy))),bottom=min(H-1,Math.floor(max(ay,by,cy)))
      if(left>right||top>bottom)continue
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
      if(abs(area)<1e-7)continue
      const ex=(by-cy)/area,ey=(cx-bx)/area,fx=(cy-ay)/area,fy=(ax-cx)/area
      for(let Y=top;Y<=bottom;Y++){
        let u=(left-cx)*ex+(Y-cy)*ey,v=(left-cx)*fx+(Y-cy)*fy
        for(let X=left;X<=right;X++,u+=ex,v+=fx){
          if(u<-.00001||v<-.00001||u+v>1.00001)continue
          const s=u*p[A+2],t=v*p[B+2],q=(1-u-v)*p[C+2],d=s+t+q
          const index=X+Y*W
          if(d<=zbuf[index])continue
          zbuf[index]=d
          const aa=s/d,bb=t/d,cc=q/d
          let tx=(aa*uv[i*2]+bb*uv[j*2]+cc*uv[l*2])*width-.5
          let ty=(aa*uv[i*2+1]+bb*uv[j*2+1]+cc*uv[l*2+1])*height-.5
          let x=Math.floor(tx),y=Math.floor(ty)
          const dx=tx-x,dy=ty-y
          x=(x+width)%width;y=(y+height)%height
          const p00=(x+y*width)*4,p10=x===width-1?p00+4-4*width:p00+4
          const row=y===height-1?(1-height)*4*width:width*4
          const w0=(1-dx)*(1-dy),w1=dx*(1-dy),w2=(1-dx)*dy,w3=dx*dy
          for(let c=0;c<3;c++){
            const value=texture[p00+c]*w0+texture[p10+c]*w1+texture[p00+row+c]*w2+texture[p10+row+c]*w3
            const g=aa*light[A+c]+bb*light[B+c]+cc*light[C+c]
            const h=aa*shine[A+c]+bb*shine[B+c]+cc*shine[C+c]
            out[index*4+c]=clamp(value*g+255*h)
          }
          out[index*4+3]=255
        }
      }
    }
  }
}
