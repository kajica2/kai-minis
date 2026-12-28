import {VertexCloud,inks} from './stage.js'
import {portrait} from './character.js'
// Binary colored point set corresponding to the vertex view, in the same
// local coordinates and metric scale as the character GLB. No backdrop.
export function characterPLY(){
  const {points,samples:S}=new VertexCloud(portrait())
  const count=points.length+S.length/7
  const header=new TextEncoder().encode([
    'ply','format binary_little_endian 1.0','comment FORMA Kai Djuric, Y up, units in meters',
    'element vertex '+count,'property float x','property float y','property float z',
    'property uchar red','property uchar green','property uchar blue','end_header',''
  ].join('\n'))
  const bytes=new Uint8Array(header.length+count*15),view=new DataView(bytes.buffer)
  bytes.set(header)
  let offset=header.length
  const palette=[...inks,'#fde4c6'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))
  function write(x,y,z,color){
    view.setFloat32(offset,x*.1,true)
    view.setFloat32(offset+4,y*.1,true)
    view.setFloat32(offset+8,z*.1,true)
    bytes.set(palette[color],offset+12)
    offset+=15
  }
  for(const [x,y,z] of points)write(x,y,z,5)
  for(let i=0;i<S.length;i+=7){
    const a=points[S[i]/3],b=points[S[i+1]/3],c=points[S[i+2]/3]
    const axis=k=>a[k]*S[i+3]+b[k]*S[i+4]+c[k]*S[i+5]
    write(axis(0),axis(1),axis(2),S[i+6])
  }
  return bytes
}
