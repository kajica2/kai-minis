// Indexed palette and stepped lighting for the live polygon scene.
// Work on a small, independent pixel grid and magnify it with point sampling.
import {Matrix4} from 'three'
const {min,max,round,floor,abs}=Math
const ramps=[
  '150d2f 361635 6b2341 a7394c d4564c f87856 ffaa6a ffd48a fff6be', // warm flesh
  '04051b 090c28 10143c 171e58 24347c 3255b9 4281ea 61caff caffff', // blue wool
  '06051a 090720 0b0e30 15194a 24256e 423c97 7050ce 938cff c9ddff', // hair
  '10082c 381036 711445 b71943 f32e43 ff5a41 ff964c ffd270 fff4b8', // red
  '100d2b 242048 3c3966 545787 777db3 90b5dd bde5ef fff8e6 ffffff', // chrome
  '0c0621 371435 7d3236 b15437 e58435 ffb73c ffe470 fff5ad fffff0', // gold
  '030418 07051e 0a0a29 101342 212566 263f9e 3462ec 37c9ff cfffff', // frames
  '030421 070826 101039 16164c 1f2870 1847a3 1478f8 3ce0ff ebffff'  // lenses
]
const rgba=hex=>parseInt(hex.slice(0,2),16)|(parseInt(hex.slice(2,4),16)<<8)|(parseInt(hex.slice(4),16)<<16)|0xff000000
const palette=ramps.map(row=>row.split(' ').map(rgba))
const ink=rgba('05041c'),sun=rgba('ff9561'),pink=rgba('ff5390'),ice=rgba('82faff')
const pattern=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]

function pigments(mesh){
  const {parts}=mesh.geometry.userData,{tone,metal}=mesh.geometry.attributes
  const paint=new Uint8Array(parts.length+1),bias=new Float32Array(parts.length+1)
  for(let f=0;f<parts.length;f++){
    const i=9*f,r=tone.array[i],g=tone.array[i+1],b=tone.array[i+2],m=metal.array[3*f],part=parts[f]
    let row,l
    if(part==='Sunglasses'&&r<b){
      row=m>.6?7:6;l=m>.6?1.2+b*7:b>.5?6.6:.50+b*5
    }else if(m>.3&&r>b+.1){row=5;l=2+r*4}
    else if(part==='Microphone'){row=4;l=.3+(g+b)*3.4}
    else if(r>g*2.3&&r>.26){row=3;l=1.1+r*4.2}
    else if(r>b&&r>.24&&['Face','Neck','Hand'].includes(part)){row=0;l=1.1+g*6.45}
    else if(part==='Hair'||part==='Face'){row=2;l=.65+b*7.6}
    else if(r>.49||g>.53){row=4;l=1.2+g*5.4}
    else {row=1;l=.70+6.2*b}
    paint[f+1]=row;bias[f+1]=l
  }
  return {paint,bias}
}
export function gridSize(canvas){
  const aspect=canvas.width/canvas.height
  const h=min(560,max(336,round(235/aspect)),round(1200/aspect))
  return [round(h*aspect),h]
}
export class Arcade {
  constructor(topology){
    this.model=topology
    this.mv=new Matrix4()
    Object.assign(this,pigments(topology.mesh))
    this.light=new Float32Array(this.paint.length)
    this.low=document.createElement('canvas')
    this.ctx=this.low.getContext('2d')
  }
  render(camera){
    const {model:m,ctx,light,paint,bias}=this,c=m.ctx
    const [w,h]=gridSize(c.canvas)
    if(this.low.width!==w||this.low.height!==h||!this.image){
      this.low.width=w;this.low.height=h
      this.image=ctx.createImageData(w,h)
      this.pixels=new Uint32Array(this.image.data.buffer)
      this.hits=new Uint32Array(w*h)
    }
    const {hits,pixels:out}=this
    const z=m.project(camera,w,h,hits)
    const mat=this.mv.multiplyMatrices(camera.matrixWorldInverse,m.mesh.matrixWorld).elements
    const n=m.mesh.geometry.attributes.normal.array
    // The head's local normals follow its joint. Back faces use the opposite normal.
    for(let f=1,i=0;f<paint.length;f++,i+=9){
      const a=n[i],b=n[i+1],d=n[i+2]
      const X=mat[0]*a+mat[4]*b+mat[8]*d,Y=mat[1]*a+mat[5]*b+mat[9]*d,Z=mat[2]*a+mat[6]*b+mat[10]*d
      const key=(-.63*X+.74*Y+.24*Z)*(Z<0?-1:1)
      const edge=1-abs(Z)
      const spec=paint[f]===4||paint[f]===5
      light[f]=bias[f]+key*(spec?2.4:1.85)+edge**3*(paint[f]===2?2.5:1.25)-.38
    }
    const screen=m.screen
    out.fill(0)
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      const f=hits[i]
      if(!f){
        if(hits[i-1]||hits[i+1]||hits[i-w]||hits[i+w])out[i]=ink
        continue
      }
      const row=paint[f],colors=palette[row],v=z[i],step=v*v
      const dither=(pattern[(y&3)*4+(x&3)]-7.5)/16
      let l=light[f]+dither*.83
      // Reflections stay inside the projected lenses and move with the view.
      if(row===7){
        const a=m.faces[f-1][0]*3
        const band=(x+.55*y+mat[2]*61)*344/h
        const glint=((floor(band)%26)+26)%26
        if(glint<3||glint===6)l+=2.5
        if(screen[a+2]>v+.004)l+=.45
      }
      let color=colors[min(8,max(0,round(l)))]
      const left=v-(z[i-1]||0),right=v-(z[i+1]||0),above=v-(z[i-w]||0),below=v-(z[i+w]||0)
      // Colored backlight on the exposed contour, an ink stroke at overlaps.
      if((left>step*.55||above>step*.55)&&below<step*.5){
        color=row===0||row===3||row===5?palette[0][8]:row===4?ice:palette[1][7]
      }else if(right>step*.64&&below<step*.6)color=row===0?sun:pink
      else if(below>step*.35||min(left,right,above,below)<-step*.46)color=ink
      out[i]=color
    }
    // Plot visible mesh vertices as single, palette-matched pin lights.
    for(let k=0;k<screen.length;k+=3){
      const x=round(screen[k]),y=round(screen[k+1]),i=x+w*y
      if(x<0||y<0||x>=w||y>=h||!hits[i]||screen[k+2]<z[i]-z[i]*z[i]*.052)continue
      const f=hits[i],row=paint[f]
      if(row===7||out[i]===ink||out[i]===pink)continue
      const peak=k%15===0?3:1
      out[i]=palette[row][min(8,max(1,round(light[f])+peak))]
    }
    ctx.putImageData(this.image,0,0)
    m.clear()
    c.imageSmoothingEnabled=false
    c.drawImage(this.low,0,0,c.canvas.width,c.canvas.height)
  }
}
