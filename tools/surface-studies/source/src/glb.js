// Self-contained glTF 2 binary with indexed meshes. Faces that share a color
// reference the same position buffer and material. Omitting vertex normals
// requests flat shading per the glTF specification.
import {sculpture} from './character.js'
export function characterGLB(){
  const data={asset:{version:'2.0',generator:'FORMA / Kai Djuric'},scene:0,
    scenes:[{name:'Character Study',nodes:[0]}],nodes:[{name:'Kai',children:[1]},
      {name:'Head',translation:[0,.014,.004],children:[]}],
    materials:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]}
  const chunks=[],paint=new Map()
  let bytes=0
  function store(a,target){
    const u8=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
    const view={buffer:0,byteOffset:bytes,byteLength:u8.length,target}
    const aligned=new Uint8Array((u8.length+3)&~3)
    aligned.set(u8);chunks.push(aligned);bytes+=aligned.length
    return data.bufferViews.push(view)-1
  }
  function material(tone,m){
    const key=tone.join()+':'+Math.round(m*2)
    if(!paint.has(key)){
      const linear=tone.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      const surface={name:'Pigment '+(paint.size+1),doubleSided:true,pbrMetallicRoughness:{
        baseColorFactor:[...linear,1],roughnessFactor:m>.25?.36:.84,metallicFactor:m>.25?.32:.015
      }}
      paint.set(key,data.materials.push(surface)-1)
    }
    return paint.get(key)
  }
  const parts=new Map()
  for(const f of sculpture()){
    if(!parts.has(f.part))parts.set(f.part,[])
    parts.get(f.part).push(f)
  }
  for(const [name,triangles] of parts){
    const index=new Map(),xyz=[],groups=new Map()
    const head=['Face','Hair','Sunglasses'].includes(name)
    const pivot=head?data.nodes[1].translation:[0,0,0]
    for(const face of triangles){
      const id=material(face.tone,face.metal)
      if(!groups.has(id))groups.set(id,[])
      const group=groups.get(id)
      for(const point of face.points){
        const key=point.map(v=>v.toFixed(7)).join(',')
        if(!index.has(key)){
          index.set(key,index.size)
          xyz.push(...point.map((v,k)=>v*.1-pivot[k]))
        }
        group.push(index.get(key))
      }
    }
    const coords=new Float32Array(xyz)
    const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
    coords.forEach((v,i)=>{const k=i%3;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)})
    const position=data.accessors.push({bufferView:store(coords,34962),componentType:5126,
      type:'VEC3',count:coords.length/3,min,max})-1
    const primitives=[]
    for(const [mat,arr] of groups){
      const indices=data.accessors.push({bufferView:store(new Uint16Array(arr),34963),
        componentType:5123,type:'SCALAR',count:arr.length})-1
      primitives.push({attributes:{POSITION:position},indices,material:mat,mode:4})
    }
    const mesh=data.meshes.push({name,primitives})-1
    data.nodes[head?1:0].children.push(data.nodes.push({name,mesh})-1)
  }
  data.buffers[0].byteLength=bytes
  const json=new TextEncoder().encode(JSON.stringify(data)),jsonSize=(json.length+3)&~3
  const result=new Uint8Array(28+jsonSize+bytes),header=new DataView(result.buffer)
  const put=(k,v)=>header.setUint32(k,v,true)
  put(0,0x46546c67);put(4,2);put(8,result.length)
  put(12,jsonSize);put(16,0x4e4f534a);result.fill(32,20,20+jsonSize);result.set(json,20)
  put(20+jsonSize,bytes);put(24+jsonSize,0x004e4942)
  let start=28+jsonSize
  for(const chunk of chunks){result.set(chunk,start);start+=chunk.length}
  return result
}
